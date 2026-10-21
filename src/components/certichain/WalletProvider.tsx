import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { connectionError, getPhantom, readDevnetBalance, type PhantomKey, type PhantomProvider } from "@/lib/phantom";

type BalanceState = "idle" | "loading" | "ready" | "error";
interface WalletState {
  address: string | null;
  connecting: boolean;
  missing: boolean;
  error: string;
  balance: number | null;
  balanceState: BalanceState;
  balanceError: string;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  refresh(): void;
}
const WalletContext = createContext<WalletState | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceState, setBalanceState] = useState<BalanceState>("idle");
  const [balanceError, setBalanceError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const providerRef = useRef<PhantomProvider | undefined>(undefined);
  const cleanupRef = useRef<(() => void) | undefined>(undefined);
  const connectingRef = useRef(false);
  const generation = useRef(0);

  function bind(provider: PhantomProvider) {
    if (providerRef.current === provider) return;
    cleanupRef.current?.();
    providerRef.current = provider;
    const sync = (key?: PhantomKey | null) => {
      generation.current += 1;
      setAddress(key?.toString() ?? provider.publicKey?.toString() ?? null);
      setError("");
    };
    const disconnected = () => { generation.current += 1; setAddress(null); setError(""); };
    const changed = (key?: PhantomKey | null) => {
      generation.current += 1;
      setAddress(key?.toString() ?? null);
      setError("");
    };
    provider.on("connect", sync);
    provider.on("disconnect", disconnected);
    provider.on("accountChanged", changed);
    cleanupRef.current = () => {
      provider.removeListener("connect", sync);
      provider.removeListener("disconnect", disconnected);
      provider.removeListener("accountChanged", changed);
      providerRef.current = undefined;
    };
    if (provider.isConnected && provider.publicKey) sync(provider.publicKey);
  }

  useEffect(() => {
    const provider = getPhantom();
    if (provider) bind(provider);
    return () => { generation.current += 1; cleanupRef.current?.(); };
  }, []);

  useEffect(() => {
    setBalance(null);
    setBalanceError("");
    if (!address) { setBalanceState("idle"); return; }
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 12_000);
    setBalanceState("loading");
    readDevnetBalance(address, controller.signal).then((value) => {
      if (active) { setBalance(value); setBalanceState("ready"); }
    }).catch(() => {
      if (active) {
        setBalanceState("error");
        setBalanceError("Saldo SOL Devnet gagal dimuat. Periksa koneksi atau coba lagi; tidak ada saldo perkiraan.");
      }
    }).finally(() => clearTimeout(timeout));
    return () => { active = false; controller.abort(); clearTimeout(timeout); };
  }, [address, refreshKey]);

  const connect = async () => {
    if (connectingRef.current) return;
    setError(""); setMissing(false);
    const provider = getPhantom();
    if (!provider) {
      setMissing(true);
      setError("Phantom belum tersedia. Pasang ekstensi Phantom, lalu buka kembali halaman ini di browser yang mendukung ekstensi.");
      return;
    }
    bind(provider);
    connectingRef.current = true; setConnecting(true);
    const requestGeneration = generation.current;
    try {
      const result = await provider.connect();
      // A connect event may precede this result; a later disconnect must win.
      if (provider.isConnected && provider.publicKey) setAddress(provider.publicKey.toString());
      else if (generation.current === requestGeneration) setAddress(result.publicKey.toString());
    } catch (cause) { setError(connectionError(cause)); }
    finally { connectingRef.current = false; setConnecting(false); }
  };
  const disconnect = async () => {
    try {
      await providerRef.current?.disconnect();
      generation.current += 1; setAddress(null); setError("");
    } catch { setError("Disconnect gagal. Coba lagi atau putuskan koneksi dari ekstensi Phantom."); }
  };
  return <WalletContext.Provider value={{ address, connecting, missing, error, balance, balanceState, balanceError, connect, disconnect, refresh: () => setRefreshKey((key) => key + 1) }}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const wallet = useContext(WalletContext);
  if (!wallet) throw new Error("useWallet requires WalletProvider");
  return wallet;
}