/** Trillium commission fields are displayed only when already in percent units. */
export function formatCommissionPercent(value: number | null | undefined): string {
  if (value == null) return "N/A";
  if (!Number.isFinite(value) || value < 0 || value > 100) return "Units unverified";
  return `${Number.isInteger(value) ? value : value.toFixed(2)}%`;
}
