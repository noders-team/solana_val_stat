'use client';

import { useId, useMemo, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { areaPath, estimateTextWidth, linePath, lineSegments, nearestIndex, niceDomain, xLabelIndices, type ChartDomainBound } from '../lib/chart-scale';
import { formatNumber } from '../lib/format';
import { cn } from '../lib/utils';
import { ChartContainer, ChartTooltip, ChartTooltipAnchor, type ChartSize, type ChartTooltipItem } from './chart';
import { Skeleton } from './skeleton';

export type LineChartPoint = { x: number; y: number | null };

export type LineChartSeries = {
  id: string;
  label: string;
  /** Sorted by x. All series have the same x values in the same order. */
  data: LineChartPoint[];
  /** A CSS color. Default: var(--chart-1) for the 1st series, var(--neutral-400) for the others. */
  color?: string;
  /** A gradient area below the line, from 0.3 to 0 opacity of the color. */
  area?: boolean;
};

export type LineChartReferenceLine = { y: number; label?: string };

export type LineChartTooltipContext = { index: number; x: number; items: ChartTooltipItem[] };

export type LineChartProps = Omit<ComponentProps<'div'>, 'children'> & {
  'aria-label': string;
  series: LineChartSeries[];
  /** The super-app spline. Default true. */
  curve?: boolean;
  /**
   * The y domain. Default: the axis includes 0, that is [0, 'auto'] for data of 0 or more,
   * ['auto', 0] for data of 0 or less, and ['auto', 'auto'] for data on the 2 sides of 0.
   * Use ['auto', 'auto'] for a zoomed scale. A fixed end hides the data past it.
   */
  yDomain?: [ChartDomainBound, ChartDomainBound];
  referenceLines?: LineChartReferenceLine[];
  /** Dashed guides at the y ticks. Default true. */
  showYGuides?: boolean;
  /** The x labels. Default formatNumber. */
  formatX?: (x: number) => string;
  /** The y labels. Default formatNumber(y, { compact: true }). */
  formatY?: (y: number) => string;
  /** The values in the tooltip, the live text, and the table. Default formatY. */
  formatValue?: (y: number) => string;
  /** The tooltip title and the first cell of each table row. Default formatX. */
  formatTooltipTitle?: (x: number) => string;
  /** Replaces the content of the tooltip box. The anchor stays. */
  renderTooltip?: (context: LineChartTooltipContext) => ReactNode;
  /** The header of the x column in the hidden table. Default "Point". */
  xAxisLabel?: string;
  loading?: boolean;
  /** Shows when no series has 2 points with a number y. Default "No data". */
  emptyText?: ReactNode;
};

type Active = { index: number; source: 'pointer' | 'keyboard' };

type Scale = { min: number; max: number; ticks: number[]; tickLabels: string[]; left: number; xValues: number[] };

const TOP = 6;
const BOTTOM = 18;
const EMPTY_VALUE = '—';
const AXIS_TEXT = 'fill-subtle-foreground font-body text-[10px] leading-3 select-none';
const FROM_ZERO: [ChartDomainBound, ChartDomainBound] = [0, 'auto'];
const TO_ZERO: [ChartDomainBound, ChartDomainBound] = ['auto', 0];
const AUTO: [ChartDomainBound, ChartDomainBound] = ['auto', 'auto'];
const NO_LINES: LineChartReferenceLine[] = [];

const isValue = (y: number | null | undefined): y is number => typeof y === 'number' && Number.isFinite(y);
const defaultFormatX = (x: number) => formatNumber(x);
const defaultFormatY = (y: number) => formatNumber(y, { compact: true });
const colorOf = (series: LineChartSeries, index: number) => series.color ?? (index === 0 ? 'var(--chart-1)' : 'var(--neutral-400)');

/** The y domain, the tick labels, the left padding, and the x values. They do not depend on the box size. */
function buildScale(
  series: LineChartSeries[],
  yDomain: [ChartDomainBound, ChartDomainBound] | undefined,
  referenceLines: LineChartReferenceLine[],
  formatY: (y: number) => string,
): Scale {
  const values = [...series.flatMap(item => item.data.map(point => point.y)), ...referenceLines.map(line => line.y)].filter(isValue);
  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  // No values gives Infinity for dataMin, so the default is [0, 'auto'].
  const domain = yDomain ?? (dataMin >= 0 ? FROM_ZERO : dataMax <= 0 ? TO_ZERO : AUTO);
  const { min, max, ticks } = niceDomain(dataMin, dataMax, domain);
  const tickLabels = ticks.map(tick => formatY(tick));
  const left = Math.max(0, ...tickLabels.map(text => estimateTextWidth(text))) + 6;
  return { min, max, ticks, tickLabels, left, xValues: (series[0]?.data ?? []).map(point => point.x) };
}

function xPosition(scale: Scale, x: number, width: number) {
  const first = scale.xValues[0] ?? 0;
  const last = scale.xValues[scale.xValues.length - 1] ?? first;
  const plotWidth = Math.max(0, width - scale.left);
  return last === first ? scale.left + plotWidth / 2 : scale.left + ((x - first) / (last - first)) * plotWidth;
}

function yPosition(scale: Scale, y: number, height: number) {
  const bottom = height - BOTTOM;
  return bottom - ((y - scale.min) / (scale.max - scale.min || 1)) * (bottom - TOP);
}

const LABEL_GAP = 4;

/**
 * The x labels that show. The first label starts at its point, the last label ends at its point, and the others
 * are in the middle. A label that overlaps the label before it or the last label does not show.
 */
function xLabels(scale: Scale, width: number, formatX: (x: number) => string) {
  const labels = xLabelIndices(scale.xValues.length, width - scale.left).map((index, order, all) => {
    const text = formatX(scale.xValues[index]);
    const x = xPosition(scale, scale.xValues[index], width);
    const size = estimateTextWidth(text);
    const anchor: 'start' | 'middle' | 'end' = order === 0 ? 'start' : order === all.length - 1 ? 'end' : 'middle';
    const start = anchor === 'start' ? x : anchor === 'end' ? x - size : x - size / 2;
    return { index, text, x, anchor, start, end: start + size };
  });
  if (labels.length < 3) return labels;
  const last = labels[labels.length - 1];
  const shown = [labels[0]];
  for (const label of labels.slice(1, -1)) {
    if (label.start >= shown[shown.length - 1].end + LABEL_GAP && label.end + LABEL_GAP <= last.start) shown.push(label);
  }
  shown.push(last);
  return shown;
}

type PlotProps = {
  size: ChartSize;
  scale: Scale;
  series: LineChartSeries[];
  curve: boolean;
  showYGuides: boolean;
  referenceLines: LineChartReferenceLine[];
  formatX: (x: number) => string;
  id: string;
  activeIndex: number | null;
  tooltip: (index: number) => ReactNode;
};

function LineChartPlot({ size, scale, series, curve, showYGuides, referenceLines, formatX, id, activeIndex, tooltip }: PlotProps) {
  const { width, height } = size;
  const bottom = height - BOTTOM;
  const geometry = useMemo(() => {
    const lines = series.map((item, index) => {
      const points = item.data.map(point => ({ x: xPosition(scale, point.x, width), y: isValue(point.y) ? yPosition(scale, point.y, height) : null }));
      const runs = lineSegments(points);
      const longRuns = runs.filter(run => run.length > 1);
      return {
        id: item.id,
        color: colorOf(item, index),
        area: item.area === true,
        paths: longRuns.map(run => linePath(run, curve)),
        areas: item.area ? longRuns.map(run => areaPath(run, curve, height - BOTTOM)) : [],
        dots: runs.filter(run => run.length === 1).map(run => run[0]),
      };
    });
    return { lines, labels: xLabels(scale, width, formatX) };
  }, [series, scale, width, height, curve, formatX]);
  const activeX = activeIndex === null ? null : xPosition(scale, scale.xValues[activeIndex], width);

  return (
    <>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false" className="block overflow-visible animate-fade-in motion-reduce:animate-none">
        <defs>
          <clipPath id={`${id}-clip`}>
            <rect x={scale.left - 1} y={0} width={Math.max(0, width - scale.left + 1)} height={Math.max(0, bottom + 1)} />
          </clipPath>
          {geometry.lines.map((line, index) =>
            line.area ? (
              <linearGradient key={line.id} id={`${id}-area-${index}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={line.color} stopOpacity={0.3} />
                <stop offset="100%" stopColor={line.color} stopOpacity={0} />
              </linearGradient>
            ) : null,
          )}
        </defs>
        {scale.ticks.map((tick, index) => {
          const y = yPosition(scale, tick, height);
          return (
            <g key={index}>
              {showYGuides && (
                <line data-slot="line-chart-guide" x1={scale.left} x2={width} y1={y} y2={y} stroke="var(--neutral-200)" strokeWidth={1} strokeDasharray="2,2" shapeRendering="crispEdges" />
              )}
              <text data-slot="line-chart-y-label" x={scale.left - 6} y={y + 3} textAnchor="end" className={AXIS_TEXT}>
                {scale.tickLabels[index]}
              </text>
            </g>
          );
        })}
        <g clipPath={`url(#${id}-clip)`}>
          {geometry.lines.map((line, index) => line.areas.map((d, run) => <path key={`${line.id}-area-${run}`} data-slot="line-chart-area" d={d} fill={`url(#${id}-area-${index})`} stroke="none" />))}
          {geometry.lines.map(line =>
            line.paths.map((d, run) => (
              <path key={`${line.id}-line-${run}`} data-slot="line-chart-line" d={d} fill="none" stroke={line.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            )),
          )}
          {geometry.lines.map(line => line.dots.map((dot, run) => <circle key={`${line.id}-point-${run}`} data-slot="line-chart-point" cx={dot.x} cy={dot.y} r={2} fill={line.color} />))}
        </g>
        {referenceLines.filter(line => isValue(line.y) && line.y >= scale.min && line.y <= scale.max).map((line, index) => {
          const y = yPosition(scale, line.y, height);
          // The label is above the line. Near the top of the box there is no room, so it goes below the line.
          const labelY = y - 14 < 0 ? y + 12 : y - 4;
          return (
            <g key={index} data-slot="line-chart-reference">
              <line x1={scale.left} x2={width} y1={y} y2={y} stroke="var(--subtle-foreground)" strokeWidth={1} strokeDasharray="4,4" />
              {line.label && (
                <text x={width} y={labelY} textAnchor="end" className={AXIS_TEXT}>
                  {line.label}
                </text>
              )}
            </g>
          );
        })}
        {geometry.labels.map(label => (
          <text key={label.index} data-slot="line-chart-x-label" x={label.x} y={height - 2} textAnchor={label.anchor} className={AXIS_TEXT}>
            {label.text}
          </text>
        ))}
        {activeIndex !== null && activeX !== null && (
          <g data-slot="line-chart-hover">
            <line x1={activeX} x2={activeX} y1={TOP} y2={bottom} stroke="var(--neutral-400)" strokeWidth={1} strokeDasharray="4,2" />
            {series.map((item, index) => {
              const y = item.data[activeIndex]?.y;
              return isValue(y) ? (
                <circle
                  key={item.id}
                  data-slot="line-chart-dot"
                  cx={activeX}
                  cy={yPosition(scale, y, height)}
                  r={4}
                  fill={colorOf(item, index)}
                  stroke="var(--card)"
                  strokeWidth={1}
                  className="transition-[cx,cy] duration-100 ease-out motion-reduce:transition-none"
                />
              ) : null;
            })}
          </g>
        )}
      </svg>
      {activeIndex !== null && activeX !== null && (
        <ChartTooltipAnchor x={activeX} containerWidth={width}>
          {tooltip(activeIndex)}
        </ChartTooltipAnchor>
      )}
    </>
  );
}

/**
 * The super-app line chart in SVG: 1 or more series with gaps, an optional area, the spline or straight lines,
 * a y domain from 0 or zoomed, reference lines, a hover line with dots, and the chart tooltip.
 * The plot is 1 tab stop: the arrows, Home, End, and Esc move the active point. A live text reads the point
 * after a key, and a hidden table has all values.
 */
export function LineChart({
  'aria-label': ariaLabel,
  series,
  curve = true,
  yDomain,
  referenceLines = NO_LINES,
  showYGuides = true,
  formatX = defaultFormatX,
  formatY = defaultFormatY,
  formatValue,
  formatTooltipTitle,
  renderTooltip,
  xAxisLabel = 'Point',
  loading = false,
  emptyText = 'No data',
  className,
  ...props
}: LineChartProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [active, setActive] = useState<Active | null>(null);
  const [liveText, setLiveText] = useState('');
  const valueText = formatValue ?? formatY;
  const titleText = formatTooltipTitle ?? formatX;
  const scale = useMemo(() => buildScale(series, yDomain, referenceLines, formatY), [series, yDomain, referenceLines, formatY]);
  const count = scale.xValues.length;
  const activeIndex = active !== null && active.index < count ? active.index : null;
  const hasData = series.some(item => item.data.filter(point => isValue(point.y)).length > 1);

  const itemsAt = (index: number): ChartTooltipItem[] =>
    series.map((item, order) => {
      const y = item.data[index]?.y;
      return { id: item.id, label: item.label, value: isValue(y) ? valueText(y) : EMPTY_VALUE, color: colorOf(item, order) };
    });
  const describe = (index: number) =>
    `${titleText(scale.xValues[index])}: ${series
      .map(item => {
        const y = item.data[index]?.y;
        return `${item.label} ${isValue(y) ? valueText(y) : EMPTY_VALUE}`;
      })
      .join(', ')}`;
  const tooltip = (index: number) => {
    const items = itemsAt(index);
    const x = scale.xValues[index];
    return renderTooltip ? renderTooltip({ index, x, items }) : <ChartTooltip title={titleText(x)} items={items} />;
  };

  function moveTo(next: number | null) {
    setActive(next === null ? null : { index: next, source: 'keyboard' });
    setLiveText(next === null ? '' : describe(next));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (count === 0) return;
    const current = activeIndex ?? count - 1;
    switch (event.key) {
      case 'ArrowLeft':
        moveTo(Math.max(0, current - 1));
        break;
      case 'ArrowRight':
        moveTo(Math.min(count - 1, current + 1));
        break;
      case 'Home':
        moveTo(0);
        break;
      case 'End':
        moveTo(count - 1);
        break;
      case 'Escape':
        moveTo(null);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = nearestIndex(
      scale.xValues.map(x => xPosition(scale, x, box.width)),
      event.clientX - box.left,
    );
    if (index >= 0) setActive({ index, source: 'pointer' });
  }

  function handlePointerLeave(event: PointerEvent<HTMLDivElement>) {
    // A touch screen sends pointerleave after each tap. Keep the tapped point: the next tap or a blur changes it.
    if (event.pointerType === 'touch') return;
    setActive(previous => (previous?.source === 'pointer' ? null : previous));
  }

  function handleFocus() {
    if (activeIndex === null && count > 0) setActive({ index: count - 1, source: 'keyboard' });
  }

  function handleBlur() {
    setActive(null);
    setLiveText('');
  }

  return (
    <div {...props} data-slot="line-chart" aria-busy={loading || undefined} className={cn('relative h-[204px] w-full', className)}>
      {loading ? (
        <Skeleton width="100%" height="100%" shape="rect" />
      ) : !hasData ? (
        <div data-slot="line-chart-empty" className="flex size-full items-center justify-center caption text-subtle-foreground">
          {emptyText}
        </div>
      ) : (
        <>
          <div
            data-slot="line-chart-plot"
            role="group"
            aria-roledescription="chart"
            aria-label={ariaLabel}
            tabIndex={0}
            className="size-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
            onPointerMove={handlePointer}
            onPointerDown={handlePointer}
            onPointerLeave={handlePointerLeave}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
          >
            <ChartContainer className="size-full">
              {size => (
                <LineChartPlot
                  size={size}
                  scale={scale}
                  series={series}
                  curve={curve}
                  showYGuides={showYGuides}
                  referenceLines={referenceLines}
                  formatX={formatX}
                  id={id}
                  activeIndex={activeIndex}
                  tooltip={tooltip}
                />
              )}
            </ChartContainer>
          </div>
          <div data-slot="line-chart-live" aria-live="polite" className="sr-only">
            {liveText}
          </div>
          <table data-slot="line-chart-table" className="sr-only">
            <caption>{ariaLabel}</caption>
            <thead>
              <tr>
                <th scope="col">{xAxisLabel}</th>
                {series.map(item => (
                  <th key={item.id} scope="col">
                    {item.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scale.xValues.map((x, index) => (
                <tr key={index}>
                  <th scope="row">{titleText(x)}</th>
                  {series.map(item => {
                    const y = item.data[index]?.y;
                    return <td key={item.id}>{isValue(y) ? valueText(y) : EMPTY_VALUE}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
