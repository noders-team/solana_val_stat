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

export function identityBalanceTone(sol: number | null | undefined): MetricTone {
  return isNumber(sol) && sol < 0.5 ? "error" : "neutral";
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
