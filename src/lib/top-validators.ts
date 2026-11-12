import type { ValidatorData } from "@/lib/types";

// Byte order of the keys, so the result does not depend on the locale.
function byKey(a: ValidatorData, b: ValidatorData): number {
  return a.votePubkey < b.votePubkey ? -1 : a.votePubkey > b.votePubkey ? 1 : 0;
}

// Lower skip rate first; no skip rate last.
function bySkipRate(a: ValidatorData, b: ValidatorData): number {
  if (a.skipRate == null || b.skipRate == null) return a.skipRate == null ? (b.skipRate == null ? 0 : 1) : -1;
  return a.skipRate - b.skipRate;
}

/** The n validators with the most activated stake. Equal stake: the vote key from A to Z. */
export function largestValidators(validators: ValidatorData[], n = 10): ValidatorData[] {
  return [...validators].sort((a, b) => b.activatedStake - a.activatedStake || byKey(a, b)).slice(0, n);
}

/**
 * The n validators with the best TVC % (vote efficiency on stake-weighted clusters, the same field): not delinquent and
 * with a value. The value is relative to the best validator (or capped at the p90 on stake-weighted clusters), so many
 * validators show 100.00%. The order uses the shown precision (2 decimals), then the lower skip rate (no skip
 * rate last), then more stake, then the vote key.
 */
export function topPerformers(validators: ValidatorData[], n = 10): (ValidatorData & { tvcPercent: number })[] {
  const shown = (v: { tvcPercent: number }) => Math.round(v.tvcPercent * 100);
  return validators
    .filter((v): v is ValidatorData & { tvcPercent: number } => !v.delinquent && v.tvcPercent != null && Number.isFinite(v.tvcPercent))
    .sort((a, b) => shown(b) - shown(a) || bySkipRate(a, b) || b.activatedStake - a.activatedStake || byKey(a, b))
    .slice(0, n);
}
