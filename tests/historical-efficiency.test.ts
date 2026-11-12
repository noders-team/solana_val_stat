import { describe, expect, it } from "vitest";
import { snapshotVoteEfficiencies } from "@/lib/vote-credits";
import type { EpochSnapshot } from "@/lib/types";

function snapshot(creditsPerSol: (i: number) => number, extra: Partial<EpochSnapshot> = {}): EpochSnapshot {
  return {
    epoch: 1083,
    network: "mainnet",
    timestamp: 0,
    totalStake: 0,
    activeValidators: 30,
    entries: Array.from({ length: 30 }, (_, i) => {
      const stake = 10_000 * (i + 1);
      return { votePubkey: `v${i}`, credits: Math.round(creditsPerSol(i) * stake), stake, skipRate: 0, commission: 0 };
    }),
    ...extra,
  };
}

describe("historical vote efficiency from epoch snapshots", () => {
  // 29 validators at 160,000 credits/SOL, v0 at half that rate.
  const rate = (i: number) => (i === 0 ? 80_000 : 160_000);

  it("compares credits per SOL with the snapshot's p90 on legacy stake-weighted snapshots", () => {
    const result = snapshotVoteEfficiencies(snapshot(rate));
    expect(result.get("v0")).toBeCloseTo(50, 6);
    expect(result.get("v29")).toBeCloseTo(100, 6);
  });

  it("returns nothing for per-slot epochs, where TVC applies", () => {
    const perSlot = snapshot(() => 0, { creditMode: undefined });
    perSlot.entries = perSlot.entries.map(e => ({ ...e, credits: 6_900_000 }));
    expect(snapshotVoteEfficiencies(perSlot).size).toBe(0);
    expect(snapshotVoteEfficiencies(snapshot(rate, { creditMode: "per-slot" })).size).toBe(0);
  });

  it("skips snapshots taken before 5% of the epoch and delinquent validators", () => {
    expect(snapshotVoteEfficiencies(snapshot(rate, { creditMode: "stake-weighted", slotIndex: 1_000, slotsInEpoch: 432_000 })).size).toBe(0);
    const late = snapshot(rate, { creditMode: "stake-weighted", slotIndex: 431_000, slotsInEpoch: 432_000 });
    late.entries[5] = { ...late.entries[5], delinquent: true };
    const result = snapshotVoteEfficiencies(late);
    expect(result.has("v5")).toBe(false);
    expect(result.get("v0")).toBeCloseTo(50, 6);
  });
});
