import type { ValidatorData } from "./types";

export type CommissionFilter = "all" | "0" | "0-5" | "5-10" | "10+";
export type StakeSizeFilter = "all" | "whale" | "mid" | "small" | "micro";
export type SuperminorityFilter = "all" | "in" | "out";

export type ValidatorFilterState = {
  search: string;
  showDelinquent: boolean;
  commission: CommissionFilter;
  stakeSize: StakeSizeFilter;
  /** "all", a software version, or "unknown" for no version. */
  version: string;
  /** "all" or a country code of the data center key. */
  country: string;
  superminority: SuperminorityFilter;
};

export const DEFAULT_FILTERS: ValidatorFilterState = {
  search: "",
  showDelinquent: true,
  commission: "all",
  stakeSize: "all",
  version: "all",
  country: "all",
  superminority: "all",
};

export const COMMISSION_OPTIONS: { value: CommissionFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "0", label: "0%" },
  { value: "0-5", label: "0-5%" },
  { value: "5-10", label: "5-10%" },
  { value: "10+", label: "10%+" },
];

export const STAKE_SIZE_OPTIONS: { value: StakeSizeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "whale", label: "Whale (1M+)" },
  { value: "mid", label: "Mid (100K-1M)" },
  { value: "small", label: "Small (10K-100K)" },
  { value: "micro", label: "Micro (<10K)" },
];

export const SUPERMINORITY_OPTIONS: { value: SuperminorityFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in", label: "In superminority" },
  { value: "out", label: "Outside superminority" },
];

export type FilterOption = { value: string; label: string; count: number };

/** The country code of a data center key ("24940-DE-Falkenstein" → "DE"). */
export function countryOf(dataCenterKey: string | null): string | null {
  if (!dataCenterKey) return null;
  return dataCenterKey.split("-")[1] || null;
}

/** The location of a data center key ("24940-DE-Falkenstein" → "DE-Falkenstein"), or the key with fewer than 3 parts. */
export function locationOf(dataCenterKey: string | null): string | null {
  if (!dataCenterKey) return null;
  const parts = dataCenterKey.split("-");
  return parts.length >= 3 ? parts.slice(1).join("-") : dataCenterKey;
}

function countedOptions(values: string[], limit: number, label: (value: string, count: number) => string): FilterOption[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value, count]) => ({ value, count, label: label(value, count) }));
}

export function versionOptions(validators: ValidatorData[], limit = 8): FilterOption[] {
  return countedOptions(
    validators.map(v => v.softwareVersion || "unknown"),
    limit,
    (value, count) => (value === "unknown" ? `Unknown (${count})` : `v${value} (${count})`),
  );
}

export function countryOptions(validators: ValidatorData[], limit = 12): FilterOption[] {
  return countedOptions(
    validators.flatMap(v => countryOf(v.dataCenterKey) ?? []),
    limit,
    (value, count) => `${value} (${count})`,
  );
}

function matchesCommission(commission: number, filter: CommissionFilter): boolean {
  switch (filter) {
    case "0": return commission === 0;
    case "0-5": return commission > 0 && commission <= 5;
    case "5-10": return commission > 5 && commission <= 10;
    case "10+": return commission > 10;
    default: return true;
  }
}

function matchesStakeSize(stake: number, filter: StakeSizeFilter): boolean {
  switch (filter) {
    case "whale": return stake >= 1_000_000;
    case "mid": return stake >= 100_000 && stake < 1_000_000;
    case "small": return stake >= 10_000 && stake < 100_000;
    case "micro": return stake < 10_000;
    default: return true;
  }
}

/** The validators that match the filters and the search, in the input order. */
export function filterValidators(validators: ValidatorData[], state: ValidatorFilterState): ValidatorData[] {
  const query = state.search.trim().toLowerCase();
  return validators.filter(v => {
    if (!state.showDelinquent && v.delinquent) return false;
    if (!matchesCommission(v.commission, state.commission)) return false;
    if (!matchesStakeSize(v.activatedStake, state.stakeSize)) return false;
    if (state.version !== "all" && (v.softwareVersion || "unknown") !== state.version) return false;
    if (state.country !== "all" && countryOf(v.dataCenterKey) !== state.country) return false;
    if (state.superminority === "in" && !v.inSuperminority) return false;
    if (state.superminority === "out" && v.inSuperminority) return false;
    if (!query) return true;
    return (
      v.votePubkey.toLowerCase().includes(query) ||
      v.nodePubkey.toLowerCase().includes(query) ||
      (v.name?.toLowerCase().includes(query) ?? false) ||
      (v.dataCenterKey?.toLowerCase().includes(query) ?? false)
    );
  });
}

/** The number of filter groups that are not "all" (the search and the delinquent toggle do not count). */
export function activeFilterCount(state: ValidatorFilterState): number {
  return [state.commission, state.stakeSize, state.version, state.country, state.superminority].filter(value => value !== "all").length;
}
