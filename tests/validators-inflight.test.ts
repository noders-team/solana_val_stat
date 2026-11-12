import { afterEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => ({ calls: 0, release: () => {} }));
vi.mock("@/lib/rpc-fallback", () => ({
  rpcConnection: () => ({}),
  rpcFailureReason: () => "HTTP 503",
  // Every RPC refresh fails once it is released, so the data comes from the SQLite fallback below.
  withRpcFallback: () => {
    rpc.calls += 1;
    return new Promise((_, reject) => { rpc.release = () => reject(new Error("503 Service Unavailable")); });
  },
}));
vi.mock("@/lib/db", () => ({
  loadNetworkStats: () => ({ stats: { creditMode: "stake-weighted" }, epochInfo: { epoch: 1 }, timestamp: 1 }),
  loadBatchSnapshots: () => [],
  loadValidatorSnapshots: () => [],
  loadIdentities: () => new Map(),
  saveIdentities: () => {},
  cleanOldBatches: () => {},
  saveBatchSnapshot: () => {},
  saveEpochSnapshot: () => {},
  saveNetworkStats: () => {},
  saveValidatorSnapshots: () => {},
}));

describe("fetchValidatorsData", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shares one refresh among concurrent callers and starts a new one after it settles", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));
    const { fetchValidatorsData } = await import("@/lib/solana");

    const callers = [fetchValidatorsData("mainnet"), fetchValidatorsData("mainnet"), fetchValidatorsData("mainnet")];
    await vi.waitFor(() => expect(rpc.calls).toBe(1));
    rpc.release();
    const results = await Promise.all(callers);
    expect(rpc.calls).toBe(1);
    expect(results[1]).toBe(results[0]);
    expect(results[2]).toBe(results[0]);
    expect(results[0].isStale).toBe(true);

    // The SQLite fallback does not fill the 60s cache, so the next call refreshes again: the in-flight entry is cleared.
    const next = fetchValidatorsData("mainnet");
    await vi.waitFor(() => expect(rpc.calls).toBe(2));
    rpc.release();
    await next;
  });
});
