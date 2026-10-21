import { afterEach, describe, expect, it, vi } from "vitest";
import { connectionError, DEVNET_GENESIS, DEVNET_RPC, getPhantom, readDevnetBalance } from "@/lib/phantom";

afterEach(() => { vi.unstubAllGlobals(); });

describe("Devnet safety", () => {
  it("uses only the Devnet RPC by default and converts real lamports", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ result: DEVNET_GENESIS }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: { value: 1_250_000_000 } }) });
    vi.stubGlobal("fetch", fetcher);
    expect(await readDevnetBalance("test-address", new AbortController().signal)).toBe(1.25);
    expect(fetcher.mock.calls.every(([url]) => url === "https://api.devnet.solana.com")).toBe(true);
    expect(DEVNET_RPC).toBe("https://api.devnet.solana.com");
  });
  it("refuses balances from a non-Devnet cluster", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: "mainnet-genesis" }) });
    vi.stubGlobal("fetch", fetcher);
    await expect(readDevnetBalance("test-address", new AbortController().signal)).rejects.toThrow("bukan Solana Devnet");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("does not substitute a fake balance when RPC fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    await expect(readDevnetBalance("test-address", new AbortController().signal)).rejects.toThrow();
  });
  it("requires the Phantom Solana provider, not another injected wallet", () => {
    vi.stubGlobal("window", { phantom: { solana: { isPhantom: false } }, solana: { isPhantom: true } });
    expect(getPhantom()).toBeUndefined();
  });
  it("recognizes user rejection without treating it as success", () => {
    expect(connectionError({ code: 4001 })).toMatch(/ditolak/);
  });
});