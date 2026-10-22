import { z } from "zod";
import type { Transaction } from "@solana/web3.js";

export const DEVNET_RPC = "https://api.devnet.solana.com";
export const DEVNET_GENESIS = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
export type PhantomKey = { toString(): string };
export interface PhantomProvider {
  isPhantom: boolean;
  isConnected: boolean;
  publicKey: PhantomKey | null;
  connect(): Promise<{ publicKey: PhantomKey }>;
  disconnect(): Promise<void>;
  signTransaction?(transaction: Transaction): Promise<Transaction>;
  on(event: "connect" | "disconnect" | "accountChanged", listener: (key?: PhantomKey | null) => void): void;
  removeListener(event: "connect" | "disconnect" | "accountChanged", listener: (key?: PhantomKey | null) => void): void;
}

export function getPhantom(): PhantomProvider | undefined {
  if (typeof window === "undefined") return undefined;
  const provider = (window as Window & { phantom?: { solana?: PhantomProvider } }).phantom?.solana;
  return provider?.isPhantom ? provider : undefined;
}

export function shortAddress(address: string) {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export function connectionError(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error && error.code === 4001) {
    return "Koneksi ditolak di Phantom. Anda dapat mencoba lagi.";
  }
  return "Koneksi Phantom gagal. Buka ekstensi, lalu coba lagi.";
}

async function rpc(method: string, params: unknown[], signal: AbortSignal): Promise<unknown> {
  const response = await fetch(DEVNET_RPC, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal,
  });
  if (!response.ok) throw new Error("RPC Devnet tidak tersedia.");
  const payload = z.object({ result: z.unknown().optional(), error: z.unknown().optional() }).parse(await response.json());
  if (payload.error || payload.result === undefined) throw new Error("RPC Devnet gagal merespons.");
  return payload.result;
}

// This verifies the RPC cluster, not the network selected inside Phantom.
export async function readDevnetBalance(address: string, signal: AbortSignal): Promise<number> {
  if (await rpc("getGenesisHash", [], signal) !== DEVNET_GENESIS) {
    throw new Error("Jaringan RPC bukan Solana Devnet. Pembacaan dibatalkan.");
  }
  const balance = z.object({ value: z.number().int().nonnegative().safe() }).parse(
    await rpc("getBalance", [address, { commitment: "confirmed" }], signal),
  );
  return balance.value / 1_000_000_000;
}