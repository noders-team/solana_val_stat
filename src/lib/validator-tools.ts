import type { ValidatorData } from "@/lib/types";

export function findValidators(validators: ValidatorData[], query: string): ValidatorData[] {
  const term = query.trim().toLocaleLowerCase();
  if (term.length < 2) return [];

  return validators
    .filter((validator) =>
      [validator.name, validator.nodePubkey, validator.votePubkey].some((value) =>
        value?.toLocaleLowerCase().includes(term),
      ),
    )
    .sort((a, b) => {
      const aExact = a.nodePubkey.toLocaleLowerCase() === term || a.votePubkey.toLocaleLowerCase() === term;
      const bExact = b.nodePubkey.toLocaleLowerCase() === term || b.votePubkey.toLocaleLowerCase() === term;
      return Number(bExact) - Number(aExact) || b.activatedStake - a.activatedStake;
    });
}
