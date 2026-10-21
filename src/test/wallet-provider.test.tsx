import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WalletProvider, useWallet } from "@/components/certichain/WalletProvider";
import { DEVNET_GENESIS, type PhantomKey, type PhantomProvider } from "@/lib/phantom";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); delete (window as Window & { phantom?: unknown }).phantom; });

function setup() {
  const events = new Map<string, Set<(key?: PhantomKey | null) => void>>();
  const key = (value: string) => ({ toString: () => value });
  const emit = (event: string, value?: PhantomKey | null) => events.get(event)?.forEach((listener) => listener(value));
  const provider: PhantomProvider = {
    isPhantom: true, isConnected: false, publicKey: null,
    connect: vi.fn(async () => {
      provider.isConnected = true; provider.publicKey = key("account-A");
      emit("connect", provider.publicKey);
      return { publicKey: provider.publicKey };
    }),
    disconnect: vi.fn(async () => { provider.isConnected = false; provider.publicKey = null; emit("disconnect"); }),
    on: (event, listener) => { const group = events.get(event) ?? new Set(); group.add(listener); events.set(event, group); },
    removeListener: (event, listener) => { events.get(event)?.delete(listener); },
  };
  Object.defineProperty(window, "phantom", { value: { solana: provider }, configurable: true });
  vi.stubGlobal("fetch", vi.fn(async (_url, options) => ({ ok: true, json: async () => ({ result: JSON.parse(options.body).method === "getGenesisHash" ? DEVNET_GENESIS : { value: 2_000_000_000 } }) })));
  let current: ReturnType<typeof useWallet> | undefined;
  function Probe() { current = useWallet(); return null; }
  const view = render(<WalletProvider><Probe /></WalletProvider>);
  const wallet = () => { if (!current) throw new Error("Probe missing"); return current; };
  return { provider, emit, key, wallet, view, events };
}

it("requires a user action before asking Phantom for approval", async () => {
  const { provider, wallet } = setup();
  expect(provider.connect).not.toHaveBeenCalled();
  await act(async () => { await wallet().connect(); });
  expect(provider.connect).toHaveBeenCalledTimes(1);
  expect(wallet().address).toBe("account-A");
});

it("synchronizes account changes and clears account and balance on extension disconnect", async () => {
  const { wallet, emit, key } = setup();
  await act(async () => { await wallet().connect(); });
  await waitFor(() => expect(wallet().balance).toBe(2));
  act(() => emit("accountChanged", key("account-B")));
  expect(wallet().address).toBe("account-B");
  act(() => emit("accountChanged", null));
  expect(wallet().address).toBeNull();
  expect(wallet().balance).toBeNull();
  await act(async () => { await wallet().connect(); });
  act(() => emit("disconnect"));
  expect(wallet().address).toBeNull();
  expect(wallet().balance).toBeNull();
});

it("does not persist wallet information to local or session storage", async () => {
  const store = vi.spyOn(Storage.prototype, "setItem");
  const { wallet } = setup();
  await act(async () => { await wallet().connect(); });
  await waitFor(() => expect(wallet().balance).toBe(2));
  await act(async () => { await wallet().disconnect(); });
  expect(store).not.toHaveBeenCalled();
});

it("removes extension event listeners when the shared provider unmounts", () => {
  const { view, events } = setup();
  expect(events.get("accountChanged")?.size).toBe(1);
  view.unmount();
  expect(events.get("accountChanged")?.size).toBe(0);
  expect(events.get("connect")?.size).toBe(0);
  expect(events.get("disconnect")?.size).toBe(0);
});