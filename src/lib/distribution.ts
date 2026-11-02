import type { Connection, Transaction } from "@solana/web3.js";
import bs58 from "bs58";
import { Buffer } from "buffer";
import { createClientOnlyFn } from "@tanstack/react-start";
import { DEVNET_GENESIS, DEVNET_RPC, type PhantomProvider } from "./phantom";

// Official Memo v2 program, not a custom CertiChain contract.
export const MEMO_PROGRAM = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
export const MAX_MEMO_FEE = 100_000; // Total fee ceiling disclosed before wallet approval, in lamports.
export type DistributionStatus = "Pending" | "Distributed" | "Cancelled";
export interface Declaration {
  version: 1;
  app: "CertiChain";
  source: "demo";
  distributionId: string;
  status: DistributionStatus;
  timestamp: string;
  payloadHash: string;
}
export interface PreparedMemo {
  declaration: Declaration;
  address: string;
  transaction: Transaction;
  connection: Connection;
  blockhash: string;
  lastValidBlockHeight: number;
  fee: number;
  maxFee: number;
}
export interface PendingMemo { prepared: PreparedMemo; signature: string }
export class PendingConfirmation extends Error {}
export class TerminalTransactionError extends Error {}

export async function createDeclaration(status: DistributionStatus): Promise<Declaration> {
  if (!["Pending", "Distributed", "Cancelled"].includes(status)) throw new Error("Status distribusi tidak valid.");
  const safe = {
    version: 1 as const, app: "CertiChain" as const, source: "demo" as const,
    distributionId: `dist_${crypto.randomUUID()}`, status, timestamp: new Date().toISOString(),
  };
  // Only generated identifiers and non-personal fields enter this commitment.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(safe)));
  const payloadHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return { ...safe, payloadHash };
}

async function verifyDevnet(connection: Connection) {
  if (await connection.getGenesisHash() !== DEVNET_GENESIS) throw new Error("RPC bukan Solana Devnet; transaksi dibatalkan.");
}

export const prepareMemo = createClientOnlyFn(async (address: string, status: DistributionStatus): Promise<PreparedMemo> => {
  // Runtime import: signing/transaction SDK is loaded only after a browser action.
  const { Connection, PublicKey, Transaction, TransactionInstruction } = await import("@solana/web3.js");
  const connection = new Connection(DEVNET_RPC, {
    commitment: "confirmed", disableRetryOnRateLimit: true,
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(12_000) }),
  });
  await verifyDevnet(connection);
  const memoKey = new PublicKey(MEMO_PROGRAM);
  const program = await connection.getAccountInfo(memoKey);
  if (!program?.executable) throw new Error("Program Memo Devnet tidak tersedia atau bukan executable.");
  const declaration = await createDeclaration(status);
  const payer = new PublicKey(address);
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
  const transaction = new Transaction({ feePayer: payer, blockhash, lastValidBlockHeight });
  const instruction = new TransactionInstruction({
    programId: memoKey, keys: [{ pubkey: payer, isSigner: true, isWritable: false }],
    data: Buffer.from(JSON.stringify(declaration), "utf8"),
  });
  transaction.add(instruction);
  const fee = (await connection.getFeeForMessage(transaction.compileMessage(), "confirmed")).value;
  if (fee === null) throw new Error("Biaya transaksi belum tersedia. Siapkan ulang ringkasan.");
  const maxFee = Math.max(fee, MAX_MEMO_FEE);
  if (await connection.getBalance(payer, "confirmed") < maxFee) throw new Error("Saldo SOL Devnet tidak cukup untuk batas biaya transaksi.");
  return { declaration, address, transaction, connection, blockhash, lastValidBlockHeight, fee, maxFee };
});

export async function signMemo(prepared: PreparedMemo, provider: PhantomProvider): Promise<PendingMemo> {
  if (!provider.signTransaction || !provider.isConnected || provider.publicKey?.toString() !== prepared.address) {
    throw new Error("Wallet berubah atau tidak mendukung penandatanganan. Siapkan ulang ringkasan.");
  }
  await verifyDevnet(prepared.connection);
  if (await prepared.connection.getBlockHeight("confirmed") > prepared.lastValidBlockHeight) throw new Error("Ringkasan kedaluwarsa. Siapkan ulang transaksi.");
  // Snapshot before calling Phantom, which may mutate the supplied transaction.
  const expectedMemo = JSON.stringify(prepared.declaration);
  const signed = await provider.signTransaction(prepared.transaction);
  if (!provider.isConnected || provider.publicKey?.toString() !== prepared.address) throw new Error("Wallet berubah sebelum pengiriman. Transaksi dibatalkan.");
  // Phantom can add priority-fee instructions. Accept only those two known
  // Compute Budget encodings; never accept transfers or a changed declaration.
  let memoCount = 0;
  const budgetKinds = new Set<number>();
  let valid = signed.feePayer?.toBase58() === prepared.address && signed.recentBlockhash === prepared.blockhash;
  for (const instruction of signed.instructions) {
    if (instruction.programId.toBase58() === MEMO_PROGRAM) {
      memoCount += 1;
      valid = valid && instruction.data.toString("utf8") === expectedMemo && instruction.keys.length === 1
        && instruction.keys[0]?.pubkey.toBase58() === prepared.address
        // Legacy decoding promotes the fee payer to writable globally. Phantom
        // returns a decoded transaction, even when the original Memo meta was readonly.
        && instruction.keys[0]?.isSigner === true;
    } else if (instruction.programId.toBase58() === "ComputeBudget111111111111111111111111111111") {
      const kind = instruction.data[0];
      if (kind === undefined || budgetKinds.has(kind) || instruction.keys.length !== 0) { valid = false; continue; }
      budgetKinds.add(kind);
      if (kind === 2 && instruction.data.length === 5) {
        const units = instruction.data.readUInt32LE(1);
        valid = valid && units > 0 && units <= 1_400_000;
      } else if (kind !== 3 || instruction.data.length !== 9) { valid = false; }
    } else { valid = false; }
  }
  if (!valid || memoCount !== 1 || !signed.feePayer) throw new Error("Isi transaksi berubah di luar pengaturan biaya Phantom; pengiriman dibatalkan.");
  if (!signed.verifySignatures() || !signed.signature) throw new Error("Signature Phantom tidak valid; pengiriman dibatalkan. Siapkan ulang transaksi.");
  await verifyDevnet(prepared.connection);
  const actualFee = (await prepared.connection.getFeeForMessage(signed.compileMessage(), "confirmed")).value;
  if (actualFee === null) throw new Error("Biaya transaksi belum tersedia. Siapkan ulang ringkasan.");
  if (actualFee > prepared.maxFee) throw new Error("Biaya prioritas Phantom melebihi batas yang disetujui. Turunkan biaya di Phantom dan siapkan ulang transaksi.");
  if (await prepared.connection.getBalance(signed.feePayer, "confirmed") < actualFee) throw new Error("Saldo SOL Devnet tidak cukup untuk biaya transaksi.");
  if (await prepared.connection.getBlockHeight("confirmed") > prepared.lastValidBlockHeight) throw new Error("Ringkasan kedaluwarsa. Siapkan ulang transaksi.");
  prepared.fee = actualFee;
  prepared.transaction = signed;
  return { prepared, signature: bs58.encode(signed.signature) };
}

export async function submitMemo(pending: PendingMemo): Promise<void> {
  await verifyDevnet(pending.prepared.connection);
  const signature = await pending.prepared.connection.sendRawTransaction(pending.prepared.transaction.serialize(), { skipPreflight: false, preflightCommitment: "confirmed", maxRetries: 3 });
  if (signature !== pending.signature) throw new PendingConfirmation("Respons RPC berbeda; periksa konfirmasi tanpa mengirim ulang.");
}

export async function confirmMemo(pending: PendingMemo): Promise<void> {
  const { connection, lastValidBlockHeight } = pending.prepared;
  await verifyDevnet(connection);
  const deadline = Date.now() + 45_000;
  do {
    const status = (await connection.getSignatureStatuses([pending.signature], { searchTransactionHistory: true })).value[0];
    if (status?.err) throw new TerminalTransactionError("Transaksi gagal di Solana Devnet. Tidak ada catatan distribusi yang dikonfirmasi.");
    if (status?.confirmationStatus === "confirmed" || status?.confirmationStatus === "finalized") return;
    if (!status && await connection.getBlockHeight("confirmed") > lastValidBlockHeight) throw new TerminalTransactionError("Transaksi kedaluwarsa tanpa konfirmasi. Siapkan transaksi baru.");
    await new Promise((resolve) => setTimeout(resolve, 1_500));
  } while (Date.now() < deadline);
  throw new PendingConfirmation("Konfirmasi belum tersedia. Periksa lagi; jangan kirim transaksi baru.");
}

export function transactionError(cause: unknown): string {
  if (typeof cause === "object" && cause !== null && "code" in cause && cause.code === 4001) return "Transaksi ditolak di Phantom. Tidak ada transaksi yang dikirim.";
  const message = cause instanceof Error ? cause.message : "";
  if (/insufficient|saldo.*cukup/i.test(message)) return "Saldo SOL Devnet tidak cukup untuk biaya transaksi. Isi SOL Devnet, lalu coba lagi.";
  if (/RPC bukan|Program Memo|Wallet berubah|Signature|Isi transaksi|kedaluwarsa|Transaksi gagal|Status distribusi|Biaya transaksi|Biaya prioritas/.test(message)) return message;
  return "RPC atau penandatanganan gagal. Jika sudah dikirim, periksa konfirmasi sebelum mencoba transaksi baru.";
}