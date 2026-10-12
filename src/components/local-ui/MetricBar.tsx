import { cn } from "@/components/ui/ui-kit/lib/utils";
import type { MetricTone } from "@/lib/metric-tones";
import { toneFillClass } from "./tones";

/** A small bar with a value text, for example the skip rate in a table cell. A kit gap: kit Progress has no tone. */
export default function MetricBar({ value, max = 100, tone, label, width = 64, className }: {
  value: number | null;
  max?: number;
  tone: MetricTone;
  label?: string;
  width?: number;
  className?: string;
}) {
  if (value === null || !Number.isFinite(value)) return <span className={cn("caption text-subtle-foreground", className)}>N/A</span>;
  const text = label ?? `${value.toFixed(1)}%`;
  const fill = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <span data-slot="metric-bar" className={cn("inline-flex items-center gap-2", className)}>
      <span role="img" aria-label={text} className="h-1.5 overflow-hidden rounded-[2px] bg-neutral-200" style={{ width }}>
        <span className={cn("block h-full rounded-[2px]", toneFillClass(tone))} style={{ width: `${Number(fill.toFixed(2))}%` }} />
      </span>
      <span aria-hidden="true" className="caption font-mono text-foreground">{text}</span>
    </span>
  );
}
