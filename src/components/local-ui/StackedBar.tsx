import { cn } from "@/components/ui/ui-kit/lib/utils";
import { DetailItem, DetailList } from "@/components/ui/ui-kit/components/detail-list";

/** `detail` is an optional text before the percent in the legend, for example the amount. */
export type StackedBarSegment = { id: string; label: string; value: number; color: string; detail?: string };

/** 1 bar with a segment for each share, and a legend. A kit gap: the kit has no stacked bar. The values are percents of the bar. */
export default function StackedBar({ segments, formatValue = value => value.toFixed(1), className }: {
  segments: StackedBarSegment[];
  formatValue?: (value: number) => string;
  className?: string;
}) {
  return (
    <div data-slot="stacked-bar" className={cn("flex flex-col gap-3", className)}>
      <div className="flex h-2 w-full overflow-hidden rounded-[2px] bg-neutral-200" aria-hidden="true">
        {segments.map(segment => (
          <span key={segment.id} className="block h-full" style={{ width: `${segment.value}%`, backgroundColor: segment.color }} />
        ))}
      </div>
      <DetailList orientation="horizontal">
        {segments.map(segment => (
          <DetailItem
            key={segment.id}
            label={
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[1px]" style={{ backgroundColor: segment.color }} />
                {segment.label}
              </span>
            }
          >
            {/* The kit value is body-sm-medium. The detail has the same size with the regular weight. */}
            {segment.detail != null && <span className="mr-3 body-sm text-subtle-foreground">{segment.detail}</span>}
            {formatValue(segment.value)}%
          </DetailItem>
        ))}
      </DetailList>
    </div>
  );
}
