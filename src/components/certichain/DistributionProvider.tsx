import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { confirmMemo, prepareMemo, signMemo, submitMemo, TerminalTransactionError, transactionError, type DistributionStatus, type PendingMemo, type PreparedMemo } from "@/lib/distribution";
import { getPhantom } from "@/lib/phantom";
import { useWallet } from "./WalletProvider";

interface Receipt { signature: string; declaration: PreparedMemo["declaration"]; confirmedAt: string; fee: number }
type Phase = "idle" | "preparing" | "ready" | "signing" | "sending" | "confirming" | "pending" | "confirmed" | "error";
interface DistributionState {
  phase: Phase; prepared: PreparedMemo | null; receipts: Receipt[]; error: string;
  prepare(status: DistributionStatus): Promise<void>;
  send(): Promise<void>;
  recheck(): Promise<void>;
  reset(): void;
}
const Context = createContext<DistributionState | null>(null);

export function DistributionProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const [phase, setPhase] = useState<Phase>("idle");
  const [prepared, setPrepared] = useState<PreparedMemo | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const pending = useRef<PendingMemo | null>(null);
  const current = useRef<PreparedMemo | null>(null);
  const latestAddress = useRef(wallet.address);
  latestAddress.current = wallet.address;

  const finish = async (record: PendingMemo) => {
    setPhase("confirming");
    try {
      await confirmMemo(record);
      setReceipts((previous) => [{ signature: record.signature, declaration: record.prepared.declaration, confirmedAt: new Date().toISOString(), fee: record.prepared.fee }, ...previous]);
      pending.current = null;
      setError(""); setPhase("confirmed"); wallet.refresh();
    } catch (cause) {
      setError(transactionError(cause));
      if (cause instanceof TerminalTransactionError) { pending.current = null; setPhase("error"); }
      else { setPhase("pending"); }
    }
  };
  const prepare = async (status: DistributionStatus) => {
    if (busy.current || pending.current || !wallet.address) return;
    busy.current = true; setError(""); setPrepared(null); current.current = null; setPhase("preparing");
    const address = wallet.address;
    try {
      const provider = getPhantom();
      if (!provider?.signTransaction) throw new Error("Wallet berubah atau tidak mendukung penandatanganan transaksi.");
      const result = await prepareMemo(address, status);
      if (latestAddress.current !== address) throw new Error("Wallet berubah. Siapkan ulang ringkasan.");
      current.current = result; setPrepared(result); setPhase("ready");
    } catch (cause) { setError(transactionError(cause)); setPhase("error"); }
    finally { busy.current = false; }
  };
  const send = async () => {
    const result = current.current;
    if (busy.current || pending.current || !result || phase !== "ready") return;
    busy.current = true; setError(""); setPhase("signing");
    try {
      const provider = getPhantom();
      if (!provider || latestAddress.current !== result.address) throw new Error("Wallet berubah. Siapkan ulang ringkasan.");
      const record = await signMemo(result, provider);
      pending.current = record;
      setPhase("sending");
      // Retain signature before network I/O: an RPC timeout may still mean submission succeeded.
      try { await submitMemo(record); }
      catch (cause) {
        // Preflight rejection means the RPC did not forward it; anything else is uncertain.
        if (cause instanceof TerminalTransactionError) { pending.current = null; throw cause; }
        setError("Pengiriman belum dapat dipastikan; sedang memeriksa konfirmasi RPC.");
      }
      await finish(record);
    } catch (cause) { setError(transactionError(cause)); setPhase(pending.current ? "pending" : "error"); }
    finally { busy.current = false; }
  };
  const recheck = async () => {
    if (busy.current || !pending.current) return;
    busy.current = true;
    try { await finish(pending.current); } finally { busy.current = false; }
  };
  const reset = () => {
    if (busy.current || pending.current) return;
    current.current = null; setPrepared(null); setError(""); setPhase("idle");
  };
  return <Context.Provider value={{ phase, prepared, receipts, error, prepare, send, recheck, reset }}>{children}</Context.Provider>;
}

export function useDistribution() {
  const context = useContext(Context);
  if (!context) throw new Error("useDistribution requires DistributionProvider");
  return context;
}