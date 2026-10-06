import type { ValidatorData } from "@/lib/types";

// Byte order of the keys, so the result does not depend on the locale.
function byKey(a: ValidatorData, b: ValidatorData): number {
  return a.votePubkey < b.votePubkey ? -1 : a.votePubkey > b.votePubkey ? 1 : 0;
}

/** The n validators with the most activated stake. Equal stake: the vote key from A to Z. */
export function largestValidators(validators: ValidatorData[], n = 10): ValidatorData[] {
  return [...validators].sort((a, b) => b.activatedStake - a.activatedStake || byKey(a, b)).slice(0, n);
}

/** The n validators with the best TVC %: not delinquent and with a TVC value. Equal TVC: more stake first, then the vote key. */
export function topPerformers(validators: ValidatorData[], n = 10): (ValidatorData & { tvcPercent: number })[] {
  return validators
    .filter((v): v is ValidatorData & { tvcPercent: number } => !v.delinquent && v.tvcPercent != null && Number.isFinite(v.tvcPercent))
    .sort((a, b) => b.tvcPercent - a.tvcPercent || b.activatedStake - a.activatedStake || byKey(a, b))
    .slice(0, n);
}
