import type { MetricTone } from "@/lib/metric-tones";

const FILL: Record<MetricTone, string> = {
  success: "bg-status-success",
  warning: "bg-status-warning",
  error: "bg-status-error",
  neutral: "bg-neutral-500",
};

/** The fill class of a bar in the tone of a metric. */
export function toneFillClass(tone: MetricTone): string {
  return FILL[tone];
}
