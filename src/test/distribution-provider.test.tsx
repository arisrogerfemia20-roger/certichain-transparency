import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DistributionProvider, useDistribution } from "@/components/certichain/DistributionProvider";
import { confirmMemo, prepareMemo, signMemo, submitMemo, type PendingMemo, type PreparedMemo } from "@/lib/distribution";

vi.mock("@/components/certichain/WalletProvider", () => ({ useWallet: () => ({ address: "test-wallet", refresh: vi.fn() }) }));
vi.mock("@/lib/phantom", () => ({ getPhantom: () => ({ signTransaction: vi.fn() }) }));
vi.mock("@/lib/distribution", async (original) => ({ ...await original<typeof import("@/lib/distribution")>(), prepareMemo: vi.fn(), signMemo: vi.fn(), submitMemo: vi.fn(), confirmMemo: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

it("retains an uncertain signature and rechecks without resending or showing an unconfirmed receipt", async () => {
  const prepared = { address: "test-wallet", fee: 7_000, maxFee: 100_000, declaration: { version: 1, app: "CertiChain", source: "demo", distributionId: "dist_test", status: "Pending", timestamp: "2026-10-22T00:00:00Z", payloadHash: "test" } } as PreparedMemo;
  const pending: PendingMemo = { prepared, signature: "signed-test-transaction" };
  vi.mocked(prepareMemo).mockResolvedValue(prepared);
  vi.mocked(signMemo).mockResolvedValue(pending);
  vi.mocked(submitMemo).mockRejectedValue(new Error("RPC timeout"));
  vi.mocked(confirmMemo).mockRejectedValueOnce(new Error("RPC timeout")).mockResolvedValueOnce();
  let value: ReturnType<typeof useDistribution> | undefined;
  function Probe() { value = useDistribution(); return null; }
  render(<DistributionProvider><Probe /></DistributionProvider>);
  const state = () => { if (!value) throw new Error("Missing probe"); return value; };
  await act(async () => { await state().prepare("Pending"); });
  expect(state().phase).toBe("ready");
  expect(state().receipts).toHaveLength(0);
  await act(async () => { await state().send(); });
  expect(state().phase).toBe("pending");
  expect(state().receipts).toHaveLength(0);
  await act(async () => { await state().prepare("Distributed"); state().reset(); });
  expect(prepareMemo).toHaveBeenCalledTimes(1);
  expect(state().phase).toBe("pending");
  await act(async () => { await state().recheck(); });
  expect(state().phase).toBe("confirmed");
  expect(state().receipts[0]?.signature).toBe("signed-test-transaction");
  expect(state().receipts[0]?.fee).toBe(7_000);
  expect(signMemo).toHaveBeenCalledTimes(1);
  expect(submitMemo).toHaveBeenCalledTimes(1);
  expect(confirmMemo).toHaveBeenCalledTimes(2);
});