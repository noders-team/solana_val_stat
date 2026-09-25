import { describe, expect, it } from "vitest";
import { historicalEpochMetrics } from "@/lib/epoch-metrics";
import type { EpochValidatorHistoryEntry, TrilliumEpochReward } from "@/lib/types";

const snapshot: EpochValidatorHistoryEntry = {
  epoch: 1040,
  timestamp: 1,
  votePubkey: "vote",
  credits: 100,
  stake: 850,
  skipRate: 1.5,
  commission: 8,
};

describe("historical epoch metrics", () => {
  it("uses finalized Trillium data for completed Mainnet epochs", () => {
    const reward: TrilliumEpochReward = {
      epoch: 1040,
      skip_rate: "0.25",
      commission: 5,
      total_from_stake_pools: 600,
      total_not_from_stake_pools: 400,
    };
    expect(historicalEpochMetrics(snapshot, reward)).toEqual({
      skipRate: { value: 0.25, source: "Trillium" },
      stake: { value: 1000, source: "Trillium" },
      commission: { value: 5, source: "Trillium" },
    });
  });

  it("falls back by field without treating invalid or partial Trillium data as zero", () => {
    const reward: TrilliumEpochReward = {
      skip_rate: "",
      commission: "NaN",
      total_from_stake_pools: 600,
    };
    expect(historicalEpochMetrics(snapshot, reward)).toEqual({
      skipRate: { value: 1.5, source: "SolStat snapshot" },
      stake: { value: 850, source: "SolStat snapshot" },
      commission: { value: 8, source: "SolStat snapshot" },
    });
  });

  it("does not invent historical stake from a current value or ambiguous units", () => {
    const reward = { activated_stake: 850_000_000 } as TrilliumEpochReward;
    expect(historicalEpochMetrics(undefined, reward)).toEqual({
      skipRate: { value: null, source: null },
      stake: { value: null, source: null },
      commission: { value: null, source: null },
    });
  });
});
