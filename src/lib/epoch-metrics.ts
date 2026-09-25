import type { EpochValidatorHistoryEntry, TrilliumEpochReward } from "./types";

type Source = "Trillium" | "SolStat snapshot" | null;

export interface HistoricalMetric {
  value: number | null;
  source: Source;
}

export interface HistoricalEpochMetrics {
  skipRate: HistoricalMetric;
  stake: HistoricalMetric;
  commission: HistoricalMetric;
}

function finiteNumber(value: number | string | null | undefined): number | null {
  if (typeof value === "string" && value.trim() === "") return null;
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) ? number : null;
}

function percent(value: number | string | null | undefined): number | null {
  const number = finiteNumber(value);
  return number !== null && number >= 0 && number <= 100 ? number : null;
}

function stake(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function choose(primary: number | null, fallback: number | null): HistoricalMetric {
  if (primary !== null) return { value: primary, source: "Trillium" };
  if (fallback !== null) return { value: fallback, source: "SolStat snapshot" };
  return { value: null, source: null };
}

export function historicalEpochMetrics(
  snapshot?: EpochValidatorHistoryEntry,
  reward?: TrilliumEpochReward,
): HistoricalEpochMetrics {
  // These two Trillium fields are explicitly denominated in SOL. Its
  // activated_stake field has conflicting unit documentation, so do not guess.
  const pooled = stake(reward?.total_from_stake_pools);
  const direct = stake(reward?.total_not_from_stake_pools);
  const trilliumStake = pooled !== null && direct !== null ? pooled + direct : null;

  return {
    skipRate: choose(percent(reward?.skip_rate), percent(snapshot?.skipRate)),
    stake: choose(trilliumStake, stake(snapshot?.stake)),
    commission: choose(percent(reward?.commission), percent(snapshot?.commission)),
  };
}
