import { cn } from "@/components/ui/ui-kit/lib/utils";

export type BarListItem = { label: string; value: number; sub?: string; tone?: "chart" | "muted" };

/** A ranked list of horizontal bars. A kit gap: the kit has no bar list. */
export default function BarList({ items, max, formatValue = value => value.toLocaleString("en-US"), className }: {
  items: BarListItem[];
  max: number;
  formatValue?: (value: number) => string;
  className?: string;
}) {
  return (
    <ol data-slot="bar-list" className={cn("m-0 flex list-none flex-col gap-2 p-0", className)}>
      {items.map((item, index) => {
        const width = max > 0 ? Math.min(100, Math.max(1, (item.value / max) * 100)) : 0;
        return (
          <li key={`${item.label}-${index}`} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3 caption">
              <span className="flex min-w-0 items-center gap-2">
                <span className="w-6 shrink-0 text-right font-mono text-subtle-foreground">#{index + 1}</span>
                <span className="truncate text-foreground">{item.label}</span>
              </span>
              <span className="shrink-0 font-mono text-subtle-foreground">{item.sub ?? formatValue(item.value)}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-neutral-200" aria-hidden="true">
              <div className={cn("h-full rounded-[2px]", item.tone === "muted" ? "bg-neutral-500" : "bg-chart-1")} style={{ width: `${Number(width.toFixed(2))}%` }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
