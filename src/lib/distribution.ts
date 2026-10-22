import type { Connection, Transaction } from "@solana/web3.js";
import bs58 from "bs58";
import { DEVNET_GENESIS, DEVNET_RPC, type PhantomProvider } from "./phantom";

// Official Memo v2 program, not a custom CertiChain contract.
export const MEMO_PROGRAM = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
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
}
export interface PendingMemo { prepared: PreparedMemo; signature: string }
export class PendingConfirmation extends Error {}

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

export async function prepareMemo(address: string, status: DistributionStatus): Promise<PreparedMemo> {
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
    data: transaction.serializeMessage().subarray(0, 0),
  });
  // Instruction data must be a Buffer, supplied by web3's own instruction buffer.
  instruction.data = instruction.data.constructor.from(new TextEncoder().encode(JSON.stringify(declaration))) as typeof instruction.data;
  transaction.add(instruction);
  const fee = (await connection.getFeeForMessage(transaction.compileMessage(), "confirmed")).value;
  if (fee === null) throw new Error("Biaya transaksi belum tersedia. Siapkan ulang ringkasan.");
  if (await connection.getBalance(payer, "confirmed") < fee) throw new Error("Saldo SOL Devnet tidak cukup untuk biaya transaksi.");
  return { declaration, address, transaction, connection, blockhash, lastValidBlockHeight, fee };
}

export async function signMemo(prepared: PreparedMemo, provider: PhantomProvider): Promise<PendingMemo> {
  if (!provider.signTransaction || !provider.isConnected || provider.publicKey?.toString() !== prepared.address) {
    throw new Error("Wallet berubah atau tidak mendukung penandatanganan. Siapkan ulang ringkasan.");
  }
  await verifyDevnet(prepared.connection);
  if (await prepared.connection.getBlockHeight("confirmed") > prepared.lastValidBlockHeight) throw new Error("Ringkasan kedaluwarsa. Siapkan ulang transaksi.");
  const message = prepared.transaction.serializeMessage();
  const signed = await provider.signTransaction(prepared.transaction);
  if (!provider.isConnected || provider.publicKey?.toString() !== prepared.address) throw new Error("Wallet berubah sebelum pengiriman. Transaksi dibatalkan.");
  if (!signed.serializeMessage().equals(message) || !signed.verifySignatures() || !signed.signature) throw new Error("Signature atau isi transaksi tidak valid; pengiriman dibatalkan.");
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
    if (status?.err) throw new Error("Transaksi gagal di Solana Devnet. Tidak ada catatan distribusi yang dikonfirmasi.");
    if (status?.confirmationStatus === "confirmed" || status?.confirmationStatus === "finalized") return;
    if (!status && await connection.getBlockHeight("confirmed") > lastValidBlockHeight) throw new Error("Transaksi kedaluwarsa tanpa konfirmasi. Siapkan transaksi baru.");
    await new Promise((resolve) => setTimeout(resolve, 1_500));
  } while (Date.now() < deadline);
  throw new PendingConfirmation("Konfirmasi belum tersedia. Periksa lagi; jangan kirim transaksi baru.");
}

export function transactionError(cause: unknown): string {
  if (typeof cause === "object" && cause !== null && "code" in cause && cause.code === 4001) return "Transaksi ditolak di Phantom. Tidak ada transaksi yang dikirim.";
  const message = cause instanceof Error ? cause.message : "";
  if (/insufficient|saldo.*cukup/i.test(message)) return "Saldo SOL Devnet tidak cukup untuk biaya transaksi. Isi SOL Devnet, lalu coba lagi.";
  if (/RPC bukan|Program Memo|Wallet berubah|Signature atau|kedaluwarsa|Transaksi gagal|Status distribusi|Biaya transaksi/.test(message)) return message;
  return "RPC atau penandatanganan gagal. Jika sudah dikirim, periksa konfirmasi sebelum mencoba transaksi baru.";
}