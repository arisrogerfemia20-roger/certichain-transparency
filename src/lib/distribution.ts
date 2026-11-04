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

const COMPUTE_BUDGET = "ComputeBudget111111111111111111111111111111";
const invalid = (reason: string) => new Error(`Isi transaksi berubah: ${reason} Pengiriman dibatalkan.`);

export async function signMemo(prepared: PreparedMemo, provider: PhantomProvider): Promise<PendingMemo> {
  if (!provider.signTransaction || !provider.isConnected || provider.publicKey?.toString() !== prepared.address) {
    throw new Error("Wallet berubah atau tidak mendukung penandatanganan. Siapkan ulang ringkasan.");
  }
  const { Message, PublicKey, Transaction } = await import("@solana/web3.js");
  await verifyDevnet(prepared.connection);
  if (await prepared.connection.getBlockHeight("confirmed") > prepared.lastValidBlockHeight) throw new Error("Ringkasan kedaluwarsa. Siapkan ulang transaksi.");
  // Snapshot before calling Phantom, which may mutate the supplied transaction.
  const expectedMemo = JSON.stringify(prepared.declaration);
  const returned = await provider.signTransaction(prepared.transaction);
  if (!provider.isConnected || provider.publicKey?.toString() !== prepared.address) throw new Error("Wallet berubah sebelum pengiriman. Transaksi dibatalkan.");
  // Phantom returns an object built by its own bundled SDK. Re-decode its exact
  // signed wire bytes with this app's legacy decoder instead of trusting that
  // object's Buffer/class shape; this never alters the signed message.
  let raw: Uint8Array;
  let signed: Transaction;
  try {
    raw = returned.serialize({ requireAllSignatures: false, verifySignatures: false });
    signed = Transaction.from(raw);
  } catch {
    throw invalid("format dari Phantom bukan transaksi legacy yang dapat dibaca.");
  }
  const messageBytes = signed.serializeMessage();
  const message = Message.from(messageBytes);
  if (message.header.numRequiredSignatures !== 1) throw invalid("jumlah penandatangan bukan 1.");
  if (message.accountKeys[0]?.toBase58() !== prepared.address) throw invalid("fee payer bukan wallet yang terhubung.");
  if (message.recentBlockhash !== prepared.blockhash) throw invalid("blockhash berbeda dari ringkasan.");
  // Phantom can add priority-fee instructions. Accept only those two known
  // Compute Budget encodings; never accept transfers or a changed declaration.
  let memoCount = 0;
  const budgetKinds = new Set<number>();
  for (const instruction of signed.instructions) {
    const program = instruction.programId.toBase58();
    const data = Buffer.from(instruction.data);
    if (program === MEMO_PROGRAM) {
      memoCount += 1;
      if (data.toString("utf8") !== expectedMemo) throw invalid("isi Memo berbeda dari ringkasan.");
      // Legacy decoding promotes the fee payer to writable globally, so only signer status is checked.
      if (instruction.keys.length !== 1 || instruction.keys[0]?.pubkey.toBase58() !== prepared.address || !instruction.keys[0]?.isSigner) throw invalid("akun penandatangan Memo berbeda.");
    } else if (program === COMPUTE_BUDGET) {
      const kind = data[0];
      if (kind === undefined || budgetKinds.has(kind) || instruction.keys.length !== 0) throw invalid("pengaturan Compute Budget ganda atau tidak dikenal.");
      budgetKinds.add(kind);
      if (kind === 2 && data.length === 5) {
        const units = data.readUInt32LE(1);
        if (units <= 0 || units > 1_400_000) throw invalid("batas compute unit di luar rentang.");
      } else if (kind !== 3 || data.length !== 9) { throw invalid("instruksi Compute Budget tidak dikenal."); }
    } else { throw invalid(`instruksi tambahan dari program ${program} tidak diizinkan.`); }
  }
  if (memoCount !== 1) throw invalid("instruksi Memo harus tepat satu.");
  // A transaction signature is ed25519 over the serialized message bytes and
  // must belong to the fee payer; it is not a signMessage text signature.
  const entry = signed.signatures[0];
  if (signed.signatures.length !== 1 || !entry?.signature || !entry.publicKey.equals(new PublicKey(prepared.address))) {
    throw new Error("Signature Phantom tidak valid: transaksi belum ditandatangani oleh wallet ini. Siapkan ulang transaksi.");
  }
  if (!signed.verifySignatures()) throw new Error("Signature Phantom tidak valid: signature tidak cocok dengan isi transaksi. Siapkan ulang transaksi.");
  await verifyDevnet(prepared.connection);
  const actualFee = (await prepared.connection.getFeeForMessage(message, "confirmed")).value;
  if (actualFee === null) throw new Error("Biaya transaksi belum tersedia. Siapkan ulang ringkasan.");
  if (actualFee > prepared.maxFee) throw new Error("Biaya prioritas Phantom melebihi batas yang disetujui. Turunkan biaya di Phantom dan siapkan ulang transaksi.");
  if (await prepared.connection.getBalance(new PublicKey(prepared.address), "confirmed") < actualFee) throw new Error("Saldo SOL Devnet tidak cukup untuk biaya transaksi.");
  if (await prepared.connection.getBlockHeight("confirmed") > prepared.lastValidBlockHeight) throw new Error("Ringkasan kedaluwarsa. Siapkan ulang transaksi.");
  prepared.fee = actualFee;
  prepared.transaction = signed;
  return { prepared, signature: bs58.encode(entry.signature) };
}

export async function submitMemo(pending: PendingMemo): Promise<void> {
  await verifyDevnet(pending.prepared.connection);
  let signature: string;
  try {
    signature = await pending.prepared.connection.sendRawTransaction(pending.prepared.transaction.serialize(), { skipPreflight: false, preflightCommitment: "confirmed", maxRetries: 3 });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "";
    // Preflight rejections are returned before forwarding, so nothing was submitted.
    if (/insufficient|lamports|no record of a prior credit/i.test(message)) throw new TerminalTransactionError("Saldo SOL Devnet tidak cukup untuk biaya transaksi. Tidak ada transaksi yang dikirim.");
    if (/blockhash not found|block height exceeded/i.test(message)) throw new TerminalTransactionError("Blockhash kedaluwarsa ditolak RPC. Tidak ada transaksi yang dikirim; siapkan ulang transaksi.");
    if (/simulation failed|signature verification/i.test(message)) throw new TerminalTransactionError(`Transaksi gagal pada simulasi RPC Devnet; tidak dikirim. Detail: ${message.slice(0, 160)}`);
    throw cause;
  }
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
  if (/RPC bukan|Program Memo|Wallet berubah|Signature|Isi transaksi|kedaluwarsa|Transaksi gagal|Status distribusi|Biaya transaksi|Biaya prioritas|Blockhash/.test(message)) return message;
  return "RPC atau penandatanganan gagal. Jika sudah dikirim, periksa konfirmasi sebelum mencoba transaksi baru.";
}