/** The tone of a metric value. "neutral" is the normal text color. */
export type MetricTone = "success" | "warning" | "error" | "neutral";

const isNumber = (value: number | null | undefined): value is number => typeof value === "number" && Number.isFinite(value);

export function tvcTone(pct: number | null | undefined): MetricTone {
  if (!isNumber(pct)) return "neutral";
  return pct >= 95 ? "success" : pct >= 80 ? "warning" : "error";
}

export function apyTone(pct: number | null | undefined): MetricTone {
  if (!isNumber(pct)) return "neutral";
  return pct >= 6 ? "success" : pct >= 4 ? "neutral" : "warning";
}

export function commissionTone(pct: number | null | undefined): MetricTone {
  return isNumber(pct) && pct > 10 ? "warning" : "neutral";
}

export function skipRateTone(pct: number | null | undefined): MetricTone {
  if (!isNumber(pct)) return "neutral";
  return pct > 30 ? "error" : pct > 10 ? "warning" : "success";
}

export function voteLagTone(slots: number | null | undefined): MetricTone {
  if (!isNumber(slots)) return "neutral";
  return slots > 150 ? "warning" : slots > 50 ? "neutral" : "success";
}

export function epochTrendTone(pct: number | null | undefined): MetricTone {
  if (!isNumber(pct)) return "neutral";
  return pct < -5 ? "error" : pct > 0 ? "success" : "neutral";
}

/** Alpenglow Validator Admission Ticket, deducted from the vote account at the start of every epoch. */
export const VAT_PER_EPOCH_SOL = 0.8;

/** Red when the vote account covers fewer than two epochs of VAT. */
export function voteAccountBalanceTone(sol: number | null | undefined): MetricTone {
  return isNumber(sol) && sol < VAT_PER_EPOCH_SOL * 2 ? "error" : "neutral";
}

export function performanceScoreTone(score: number | null | undefined): MetricTone {
  if (!isNumber(score)) return "neutral";
  return score >= 80 ? "success" : score >= 50 ? "warning" : "error";
}

const TEXT_CLASS: Record<MetricTone, string> = {
  success: "text-status-success",
  warning: "text-status-warning",
  error: "text-status-error",
  neutral: "text-foreground",
};

export function toneTextClass(tone: MetricTone): string {
  return TEXT_CLASS[tone];
}

/** A review date ("YYYY-MM-DD", UTC) older than `days` days. An invalid date is not stale. */
export function isReviewStale(date: string, now: number = Date.now(), days = 90): boolean {
  const reviewed = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(reviewed)) return false;
  return (now - reviewed) / 86_400_000 > days;
}
