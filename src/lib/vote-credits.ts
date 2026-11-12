/** A u64::MAX epoch separates the legacy and stake-weighted credit streams. */
export function parseEpochCredits(entries: [number, number, number][], currentEpoch: number) {
  const separator = entries.findLastIndex(([epoch]) => !Number.isSafeInteger(epoch));
  const history = entries.slice(separator + 1)
    .filter(([epoch, total, previous]) => Number.isSafeInteger(epoch) && epoch <= currentEpoch && total >= previous)
    .map(([epoch, total, previous]) => [epoch, total - previous] as [number, number]);
  const byEpoch = new Map(history);
  return {
    history: [...byEpoch].sort((a, b) => a[0] - b[0]) as [number, number][],
    current: byEpoch.get(currentEpoch) ?? 0,
    last: byEpoch.get(currentEpoch - 1) ?? 0,
    previous: byEpoch.get(currentEpoch - 2) ?? 0,
    hasSeparator: separator >= 0,
  };
}

type CreditSample = { activatedStake: number; currentEpochCredits: number; delinquent: boolean };

function median(sorted: number[]): number {
  return sorted[Math.floor(sorted.length / 2)];
}

/** Detect reward-like, stake-proportional credits without relying on a stale network flag. */
export function stakeWeightedCredits(samples: CreditSample[], slotIndex: number, hasSeparator: boolean): boolean {
  if (hasSeparator) return true;
  const active = samples.filter(v => !v.delinquent && v.activatedStake > 0 && v.currentEpochCredits > 0);
  if (active.length < 20 || slotIndex < 1) return false;
  const credits = active.map(v => v.currentEpochCredits).sort((a, b) => a - b);
  if (median(credits) / (slotIndex + 1) < 1000) return false;
  const xs = active.map(v => Math.log(v.activatedStake));
  const ys = active.map(v => Math.log(v.currentEpochCredits));
  const xMean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const yMean = ys.reduce((a, b) => a + b, 0) / ys.length;
  const covariance = xs.reduce((sum, x, i) => sum + (x - xMean) * (ys[i] - yMean), 0);
  const xVariance = xs.reduce((sum, x) => sum + (x - xMean) ** 2, 0);
  const yVariance = ys.reduce((sum, y) => sum + (y - yMean) ** 2, 0);
  return xVariance > 0 && yVariance > 0 && covariance / Math.sqrt(xVariance * yVariance) > 0.75;
}

/** Use a high percentile so a stake change or one malformed account cannot set the reference. */
export function weightedCreditReference(samples: CreditSample[]): number {
  const ratios = samples
    .filter(v => !v.delinquent && v.activatedStake >= 1000 && v.currentEpochCredits > 0)
    .map(v => v.currentEpochCredits / v.activatedStake)
    .sort((a, b) => a - b);
  return ratios.length >= 10 ? ratios[Math.floor((ratios.length - 1) * 0.9)] : 0;
}

/**
 * Estimated annual inflation yield for a delegator, in percent.
 * Inflation is a share of total supply but is paid only to staked SOL, so the
 * network rate is scaled by supply / stake, then by the validator's vote
 * performance (TVC on per-slot clusters, stake-normalized vote efficiency on
 * stake-weighted ones) and commission. Excludes MEV and block rewards.
 */
export function estimatedInflationApy(
  inflationRatePercent: number | null,
  totalSupply: number | null,
  totalStake: number,
  performancePercent: number | null,
  commission: number,
): number | null {
  if (inflationRatePercent === null || totalSupply === null || performancePercent === null) return null;
  if (!(totalStake > 0) || !(totalSupply >= totalStake) || !(performancePercent > 0)) return null;
  return inflationRatePercent * (totalSupply / totalStake) * (Math.min(performancePercent, 100) / 100) * (1 - commission / 100);
}
