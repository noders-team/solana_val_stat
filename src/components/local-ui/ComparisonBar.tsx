import { cn } from "@/components/ui/ui-kit/lib/utils";

/** A value bar with a median marker and the difference text. A kit gap. */
export default function ComparisonBar({ label, value, median, max, unit = "", className }: {
  label: string;
  value: number;
  median: number;
  max: number;
  unit?: string;
  className?: string;
}) {
  const scale = (n: number) => (max > 0 ? Math.min(100, Math.max(0, (n / max) * 100)) : 0);
  const difference = value - median;
  const text = difference === 0 ? "At the median" : `${Math.abs(difference).toFixed(1)} pp ${difference > 0 ? "above" : "below"} median`;
  return (
    <div data-slot="comparison-bar" className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="body-sm-medium text-foreground">{label}</span>
        <span className="caption text-subtle-foreground">{value.toFixed(1)}{unit} · {text}</span>
      </div>
      <div role="img" aria-label={`${label} ${value.toFixed(1)}${unit}, ${text}`} className="relative h-2 w-full rounded-[2px] bg-neutral-200">
        <span className="absolute inset-y-0 left-0 rounded-[2px] bg-chart-1" style={{ width: `${scale(value)}%` }} />
        <span className="absolute -inset-y-1 w-0.5 bg-foreground" style={{ left: `${scale(median)}%` }} />
      </div>
    </div>
  );
}
