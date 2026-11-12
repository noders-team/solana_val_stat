import type { AlpenglowValidatorLive } from "./types";

export type AlpenglowLiveField =
  | "totalRev" | "priorityFees" | "tipDeposits" | "revPerBlock"
  | "avgLatency" | "avgSlotMs" | "epochSkipRate" | "blocks" | "votesCast";

const LIVE_FIELDS: AlpenglowLiveField[] = [
  "totalRev", "priorityFees", "tipDeposits", "revPerBlock",
  "avgLatency", "avgSlotMs", "epochSkipRate", "blocks", "votesCast",
];

/**
 * Live per-validator fields the cluster actually reports. A field that is
 * null or zero for every validator is not being collected, so showing a 0 for
 * one validator would read as a measurement.
 */
export function reportedAlpenglowFields(validators: AlpenglowValidatorLive[]): Set<AlpenglowLiveField> {
  return new Set(LIVE_FIELDS.filter((field) => validators.some((v) => {
    const value = v[field];
    return typeof value === "number" && Number.isFinite(value) && value !== 0;
  })));
}

/** Trillium commission fields are displayed only when already in percent units. */
export function formatCommissionPercent(value: number | null | undefined): string {
  if (value == null) return "N/A";
  if (!Number.isFinite(value) || value < 0 || value > 100) return "Units unverified";
  return `${Number.isInteger(value) ? value : value.toFixed(2)}%`;
}
