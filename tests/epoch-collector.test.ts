import { afterEach, describe, expect, it, vi } from "vitest";

const { fetchValidatorsData } = vi.hoisted(() => ({ fetchValidatorsData: vi.fn() }));
vi.mock("@/lib/solana", () => ({ fetchValidatorsData }));

import { startEpochCollector } from "@/lib/epoch-collector";

afterEach(() => {
  vi.useRealTimers();
  fetchValidatorsData.mockReset();
});

describe("epoch collector", () => {
  it("refreshes every network without an open dashboard", async () => {
    vi.useFakeTimers();
    fetchValidatorsData.mockResolvedValue({ isStale: false });
    startEpochCollector();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(fetchValidatorsData.mock.calls.map(([network]) => network)).toEqual(["mainnet", "testnet", "alpenglow"]);
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(fetchValidatorsData).toHaveBeenCalledTimes(6);
  });
});
