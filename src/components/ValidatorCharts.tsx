"use client";

import { useMemo } from "react";
import { ChartTooltip } from "@/components/ui/ui-kit/components/chart";
import { LineChart, type LineChartReferenceLine, type LineChartSeries, type LineChartTooltipContext } from "@/components/ui/ui-kit/components/line-chart";
import type { ChartDomainBound } from "@/components/ui/ui-kit/lib/chart-scale";
import { batchPerformance, type Batch } from "@/lib/tvc-batches";

const UTC_TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const time = (timestamp: number) => UTC_TIME.format(timestamp);
const percent = (value: number) => `${value.toFixed(2)}%`;
const exact = (value: number) => value.toLocaleString("en-US");

// A percent with a maximum of 100. The bottom of the axis follows the data (a zoomed scale).
const Y_DOMAIN: [ChartDomainBound, ChartDomainBound] = ["auto", 100];
const REFERENCE_LINES: LineChartReferenceLine[] = [{ y: 100, label: "100%" }];

/** The TVC of each 5-minute interval, compared with the highest credit gain of the network in the same interval. */
export function TvcBatchChart({ batches }: { batches: Batch[] }) {
  const points = useMemo(() => batchPerformance(batches), [batches]);
  const series = useMemo<LineChartSeries[]>(
    () => [{ id: "tvc", label: "TVC", data: points.map(point => ({ x: point.timestamp, y: point.percent })) }],
    [points],
  );
  if (!points.length) return null;

  const renderTooltip = ({ index, x, items }: LineChartTooltipContext) => {
    const point = points[index];
    if (!point || point.percent === null) {
      return <ChartTooltip className="max-w-64" title={`${time(x)} · Counter reset or missing interval reference`} items={items} />;
    }
    // The 2 rows are not series, so their color square is empty.
    return (
      <ChartTooltip
        title={time(x)}
        items={[
          ...items,
          { id: "earned", label: "Earned", value: exact(point.earned), color: "transparent" },
          { id: "best", label: "Network best", value: exact(point.reference), color: "transparent" },
        ]}
      />
    );
  };

  return (
    <div className="flex w-full flex-col gap-2">
      <LineChart
        aria-label="Interval TVC compared with the network best"
        series={series}
        yDomain={Y_DOMAIN}
        curve={false}
        referenceLines={REFERENCE_LINES}
        formatX={time}
        formatTooltipTitle={time}
        formatY={percent}
        formatValue={percent}
        xAxisLabel="Time (UTC)"
        renderTooltip={renderTooltip}
      />
      <p className="m-0 caption text-subtle-foreground">Compared with the highest credit gain over the same interval · Dashed line: 100% · Missing intervals break the line</p>
    </div>
  );
}
