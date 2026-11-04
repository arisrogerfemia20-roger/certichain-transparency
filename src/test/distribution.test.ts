// @vitest-environment node
import { webcrypto } from "node:crypto";
import { Buffer } from "buffer";
import { ComputeBudgetProgram, Connection, Keypair, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmMemo, createDeclaration, MAX_MEMO_FEE, MEMO_PROGRAM, prepareMemo, signMemo, submitMemo, transactionError } from "@/lib/distribution";
import { DEVNET_GENESIS, DEVNET_RPC, type PhantomProvider } from "@/lib/phantom";
vi.mock("@tanstack/react-start", () => ({ createClientOnlyFn: <T,>(fn: T) => fn }));

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function rpcSetup() {
  vi.stubGlobal("crypto", webcrypto);
  const key = Keypair.generate(); // Ephemeral test key only, never persisted.
  vi.spyOn(Connection.prototype, "getGenesisHash").mockResolvedValue(DEVNET_GENESIS);
  vi.spyOn(Connection.prototype, "getAccountInfo").mockResolvedValue({ executable: true, owner: new PublicKey("BPFLoaderUpgradeab1e11111111111111111111111"), lamports: 1, data: Buffer.alloc(0), rentEpoch: 0 });
  vi.spyOn(Connection.prototype, "getLatestBlockhash").mockResolvedValue({ blockhash: Keypair.generate().publicKey.toBase58(), lastValidBlockHeight: 200 });
  vi.spyOn(Connection.prototype, "getFeeForMessage").mockResolvedValue({ context: { slot: 1 }, value: 5_000 });
  vi.spyOn(Connection.prototype, "getBalance").mockResolvedValue(1_000_000);
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, statusText: "OK", text: async () => JSON.stringify({ jsonrpc: "2.0", id: "test", result: 100 }) })));
  const provider: PhantomProvider = {
    isPhantom: true, isConnected: true, publicKey: key.publicKey,
    connect: vi.fn(), disconnect: vi.fn(), on: vi.fn(), removeListener: vi.fn(),
    signTransaction: vi.fn(async (transaction: Transaction) => { transaction.partialSign(key); return transaction; }),
  };
  return { key, provider };
}

describe("Memo MVP privacy and safety", () => {
  it("commits only an anonymous ID, status, timestamp and safe metadata, never recipient data", async () => {
    vi.stubGlobal("crypto", webcrypto);
    const declaration = await createDeclaration("Distributed");
    expect(Object.keys(declaration).sort()).toEqual(["app", "distributionId", "payloadHash", "source", "status", "timestamp", "version"]);
    expect(declaration.distributionId).toMatch(/^dist_[0-9a-f-]{36}$/);
    expect(declaration.source).toBe("demo");
    expect(declaration.status).toBe("Distributed");
    expect(Number.isNaN(Date.parse(declaration.timestamp))).toBe(false);
    const { payloadHash, ...safe } = declaration;
    const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(safe)));
    expect(payloadHash).toBe(Buffer.from(digest).toString("hex"));
    expect((await createDeclaration("Pending")).distributionId).not.toBe(declaration.distributionId);
  });
  it("constructs exactly one real UTF-8 Memo instruction, no transfer, with a fee payer and blockhash", async () => {
    const { key } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    expect(prepared.connection.rpcEndpoint).toBe(DEVNET_RPC);
    expect(MEMO_PROGRAM).toBe("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
    expect(prepared.transaction.instructions).toHaveLength(1);
    const instruction = prepared.transaction.instructions[0];
    expect(instruction?.programId.toBase58()).toBe(MEMO_PROGRAM);
    expect(JSON.parse(instruction?.data.toString("utf8") ?? "")).toEqual(prepared.declaration);
    expect(instruction?.keys[0]?.isSigner).toBe(true);
    expect(prepared.transaction.feePayer?.toBase58()).toBe(key.publicKey.toBase58());
    expect(prepared.transaction.recentBlockhash).toBe(prepared.blockhash);
    expect(prepared.lastValidBlockHeight).toBe(200);
    expect(prepared.fee).toBe(5_000);
  });
  it("blocks preparation on Mainnet instead of requesting Phantom approval", async () => {
    const { key, provider } = rpcSetup();
    vi.mocked(Connection.prototype.getGenesisHash).mockResolvedValue("mainnet-genesis");
    await expect(prepareMemo(key.publicKey.toBase58(), "Pending")).rejects.toThrow("bukan Solana Devnet");
    expect(provider.signTransaction).not.toHaveBeenCalled();
    expect(Connection.prototype.getLatestBlockhash).not.toHaveBeenCalled();
  });
  it("blocks transactions when the real Memo program is not executable", async () => {
    const { key } = rpcSetup();
    vi.mocked(Connection.prototype.getAccountInfo).mockResolvedValue(null);
    await expect(prepareMemo(key.publicKey.toBase58(), "Pending")).rejects.toThrow("Program Memo Devnet tidak tersedia");
  });
  it("blocks when balance is below the actual network fee", async () => {
    const { key } = rpcSetup();
    vi.mocked(Connection.prototype.getBalance).mockResolvedValue(4_999);
    await expect(prepareMemo(key.publicKey.toBase58(), "Pending")).rejects.toThrow("Saldo SOL Devnet tidak cukup");
  });
  it("requires Phantom signing, submits its valid bytes and waits for confirmed RPC status", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Distributed");
    const pending = await signMemo(prepared, provider);
    expect(provider.signTransaction).toHaveBeenCalledTimes(1);
    expect(Transaction.from(prepared.transaction.serialize()).verifySignatures()).toBe(true);
    vi.spyOn(Connection.prototype, "sendRawTransaction").mockResolvedValue(pending.signature);
    await submitMemo(pending);
    expect(Connection.prototype.sendRawTransaction).toHaveBeenCalledWith(prepared.transaction.serialize(), { skipPreflight: false, preflightCommitment: "confirmed", maxRetries: 3 });
    vi.spyOn(Connection.prototype, "getSignatureStatuses").mockResolvedValue({ context: { slot: 123 }, value: [{ slot: 123, confirmations: 1, err: null, confirmationStatus: "confirmed" }] });
    await expect(confirmMemo(pending)).resolves.toBeUndefined();
    expect(Connection.prototype.getSignatureStatuses).toHaveBeenCalledWith([pending.signature], { searchTransactionHistory: true });
  });
  it("rejects modified transaction content even if signed", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    provider.signTransaction = async (transaction) => {
      const instruction = transaction.instructions[0];
      if (instruction) instruction.data = Buffer.from("tampered");
      transaction.partialSign(key); return transaction;
    };
    await expect(signMemo(prepared, provider)).rejects.toThrow("Isi transaksi berubah");
  });
  it("accepts genuinely signed Phantom priority-fee additions while preserving the exact Memo", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Distributed");
    expect(prepared.maxFee).toBe(MAX_MEMO_FEE);
    provider.signTransaction = async (transaction) => {
      transaction.instructions.unshift(ComputeBudgetProgram.setComputeUnitLimit({ units: 200_000 }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 10_000 }));
      transaction.partialSign(key); return Transaction.from(transaction.serialize());
    };
    vi.mocked(Connection.prototype.getFeeForMessage).mockResolvedValue({ context: { slot: 1 }, value: 7_000 });
    const record = await signMemo(prepared, provider);
    expect(record.prepared.fee).toBe(7_000);
    expect(record.prepared.transaction.verifySignatures()).toBe(true);
    expect(JSON.parse(record.prepared.transaction.instructions[2]?.data.toString("utf8") ?? "")).toEqual(prepared.declaration);
  });
  it("rejects a signed transfer added by the wallet", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    provider.signTransaction = async (transaction) => {
      transaction.add(SystemProgram.transfer({ fromPubkey: key.publicKey, toPubkey: Keypair.generate().publicKey, lamports: 1 }));
      transaction.partialSign(key); return transaction;
    };
    await expect(signMemo(prepared, provider)).rejects.toThrow("Isi transaksi berubah");
  });
  it("rejects an unsigned transaction even with permitted priority-fee instructions", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    provider.signTransaction = async (transaction) => transaction.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 }));
    await expect(signMemo(prepared, provider)).rejects.toThrow("Signature Phantom tidak valid");
  });
  it("blocks a signed transaction above the disclosed total fee ceiling", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    vi.mocked(Connection.prototype.getFeeForMessage).mockResolvedValue({ context: { slot: 1 }, value: MAX_MEMO_FEE + 1 });
    await expect(signMemo(prepared, provider)).rejects.toThrow("melebihi batas yang disetujui");
  });
  it("rejects duplicate compute-budget instructions", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    provider.signTransaction = async (transaction) => {
      transaction.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 2 }));
      transaction.partialSign(key); return transaction;
    };
    await expect(signMemo(prepared, provider)).rejects.toThrow("Isi transaksi berubah");
  });
  it("does not sign after the wallet account changes", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    provider.publicKey = Keypair.generate().publicKey;
    await expect(signMemo(prepared, provider)).rejects.toThrow("Wallet berubah");
    expect(provider.signTransaction).not.toHaveBeenCalled();
  });
  it("handles user rejection without submission", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    provider.signTransaction = vi.fn().mockRejectedValue({ code: 4001 });
    await expect(signMemo(prepared, provider)).rejects.toEqual({ code: 4001 });
    expect(transactionError({ code: 4001 })).toContain("Tidak ada transaksi yang dikirim");
  });
  it("does not report a failed on-chain transaction as confirmed", async () => {
    const { key, provider } = rpcSetup();
    const pending = await signMemo(await prepareMemo(key.publicKey.toBase58(), "Pending"), provider);
    vi.spyOn(Connection.prototype, "getSignatureStatuses").mockResolvedValue({ context: { slot: 123 }, value: [{ slot: 123, confirmations: 1, err: { InstructionError: [0, "InvalidInstructionData"] }, confirmationStatus: "confirmed" }] });
    await expect(confirmMemo(pending)).rejects.toThrow("Transaksi gagal");
  });
  it("retains uncertainty on RPC failure rather than fabricating confirmation", async () => {
    const { key, provider } = rpcSetup();
    const pending = await signMemo(await prepareMemo(key.publicKey.toBase58(), "Pending"), provider);
    vi.spyOn(Connection.prototype, "getSignatureStatuses").mockRejectedValue(new Error("RPC offline"));
    await expect(confirmMemo(pending)).rejects.toThrow("RPC offline");
  });
  it("validates Phantom's exact signed bytes even when its returned object comes from another SDK copy", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Distributed");
    provider.signTransaction = async (transaction) => {
      transaction.partialSign(key);
      const bytes = transaction.serialize();
      // Foreign object: only a serialize() method, instruction data not a Buffer.
      return { serialize: () => bytes, instructions: [{ data: new Uint8Array([1]) }] } as unknown as Transaction;
    };
    const record = await signMemo(prepared, provider);
    expect(record.prepared.transaction.verifySignatures()).toBe(true);
    expect(record.signature).toHaveLength(record.signature.length);
    expect(JSON.parse(record.prepared.transaction.instructions[0]?.data.toString("utf8") ?? "")).toEqual(prepared.declaration);
  });
  it("rejects a transaction signed by a different key than the connected wallet", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    const other = Keypair.generate();
    provider.signTransaction = async (transaction) => {
      const forged = Transaction.from(transaction.serialize({ requireAllSignatures: false, verifySignatures: false }));
      forged.signatures = [{ publicKey: key.publicKey, signature: Buffer.from(other.secretKey.slice(0, 64)) }];
      return forged;
    };
    await expect(signMemo(prepared, provider)).rejects.toThrow("signature tidak cocok");
  });
  it("rejects a non-legacy transaction format with a clear reason", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    provider.signTransaction = async () => ({ serialize: () => new Uint8Array([1, ...new Uint8Array(64), 0x80, 1, 0, 0]) }) as unknown as Transaction;
    await expect(signMemo(prepared, provider)).rejects.toThrow("bukan transaksi legacy");
  });
  it("treats an RPC preflight rejection as not submitted instead of pending", async () => {
    const { key, provider } = rpcSetup();
    const pending = await signMemo(await prepareMemo(key.publicKey.toBase58(), "Pending"), provider);
    vi.spyOn(Connection.prototype, "sendRawTransaction").mockRejectedValue(new Error("Transaction simulation failed: Blockhash not found"));
    await expect(submitMemo(pending)).rejects.toThrow("Blockhash kedaluwarsa");
    vi.mocked(Connection.prototype.sendRawTransaction).mockRejectedValue(new Error("fetch failed"));
    await expect(submitMemo(pending)).rejects.toThrow("fetch failed");
  });
  it("rejects expired blockhashes before signing", async () => {
    const { key, provider } = rpcSetup();
    const prepared = await prepareMemo(key.publicKey.toBase58(), "Pending");
    prepared.connection.getBlockHeight = vi.fn().mockResolvedValue(201);
    await expect(signMemo(prepared, provider)).rejects.toThrow("kedaluwarsa");
    expect(provider.signTransaction).not.toHaveBeenCalled();
  });
});