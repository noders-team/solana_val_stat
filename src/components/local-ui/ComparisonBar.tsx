import { cn } from "@/components/ui/ui-kit/lib/utils";

/** A value bar with a median marker and the difference text. A kit gap. */
export default function ComparisonBar({ label, value, median, max, unit = "", digits = 1, text, className }: {
  label: string;
  value: number;
  median: number;
  max: number;
  unit?: string;
  /** The decimals of the value and of the default difference text. */
  digits?: number;
  /** Replaces the default difference text ("x pp above median"). */
  text?: string;
  className?: string;
}) {
  const scale = (n: number) => (max > 0 ? Math.min(100, Math.max(0, (n / max) * 100)) : 0);
  const difference = value - median;
  const detail = text ?? (difference === 0 ? "At the median" : `${Math.abs(difference).toFixed(digits)} pp ${difference > 0 ? "above" : "below"} median`);
  const shown = `${value.toFixed(digits)}${unit}`;
  return (
    <div data-slot="comparison-bar" className={cn("flex flex-col gap-2", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="body-sm-medium text-foreground">{label}</span>
        <span className="caption text-subtle-foreground">{shown} · {detail}</span>
      </div>
      <div role="img" aria-label={`${label} ${shown}, ${detail}`} className="relative h-2 w-full rounded-[2px] bg-neutral-200">
        <span className="absolute inset-y-0 left-0 rounded-[2px] bg-chart-1" style={{ width: `${scale(value)}%` }} />
        <span className="absolute -inset-y-1 w-0.5 bg-foreground" style={{ left: `${scale(median)}%` }} />
      </div>
    </div>
  );
}
