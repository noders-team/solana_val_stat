/**
 * Scale functions for the kit charts: the nice y domain and its ticks, the x
 * label indexes, the line and area paths with gaps, and the nearest point.
 * The math comes from the super-app line and bar charts. No React, no imports.
 */

export type ChartDomainBound = number | 'auto';
export type ChartDomain = { min: number; max: number; ticks: number[] };
export type ChartPoint = { x: number; y: number };

/** Removes the floating point noise, for example 0.6000000000000001. */
const round12 = (value: number) => Number(value.toFixed(12));
/** 2 decimals are enough for an SVG path in px. */
const px = (value: number) => Number(value.toFixed(2));

/** The smallest value of {1, 2, 2.5, 5, 10} × 10^k that is equal to or more than raw. */
export function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const factor = 10 ** Math.floor(Math.log10(raw));
  const mantissa = raw / factor;
  const nice = mantissa <= 1 ? 1 : mantissa <= 2 ? 2 : mantissa <= 2.5 ? 2.5 : mantissa <= 5 ? 5 : 10;
  return round12(nice * factor);
}

/**
 * The y domain with round ticks. fixed gives a number or 'auto' for each end.
 * The default [0, 'auto'] starts at 0. ['auto', 'auto'] gives a zoomed scale.
 */
export function niceDomain(
  dataMin: number,
  dataMax: number,
  fixed: readonly [ChartDomainBound, ChartDomainBound] = [0, 'auto'],
  tickCount = 5,
): ChartDomain {
  const intervals = Math.max(1, tickCount - 1);
  const [fixedMin, fixedMax] = fixed;
  if (typeof fixedMin === 'number' && typeof fixedMax === 'number') {
    const ticks = Array.from({ length: intervals + 1 }, (_, i) => round12(fixedMin + ((fixedMax - fixedMin) * i) / intervals));
    return { min: fixedMin, max: fixedMax, ticks };
  }
  const finite = Number.isFinite(dataMin) && Number.isFinite(dataMax);
  let low = typeof fixedMin === 'number' ? fixedMin : finite ? dataMin : 0;
  let high = typeof fixedMax === 'number' ? fixedMax : finite ? dataMax : 0;
  if (high <= low) {
    // Flat data, or data at or above a fixed max: move the end that is auto.
    if (typeof fixedMax === 'number') low = high - (Math.abs(high) * 0.1 || 1);
    else high = low + (Math.abs(low) * 0.1 || 1);
  }
  let step = niceStep((high - low) / intervals);
  let min = low;
  let max = high;
  for (let attempt = 0; attempt < 10; attempt++) {
    if (typeof fixedMin === 'number') {
      min = fixedMin;
      max = round12(min + intervals * step);
    } else if (typeof fixedMax === 'number') {
      max = fixedMax;
      min = round12(max - intervals * step);
    } else {
      min = round12(Math.floor(low / step + 1e-9) * step);
      max = round12(min + intervals * step);
    }
    if (min <= low && max >= high) break;
    step = niceStep(step * 1.000001);
  }
  // The ticks come from min and max, so they always start at min and end at max.
  return { min, max, ticks: Array.from({ length: intervals + 1 }, (_, i) => round12(min + ((max - min) * i) / intervals)) };
}

/**
 * The indexes that get an x label: about 1 label for each labelWidth px, spaced
 * evenly, with the first and the last index (the super-app rule).
 */
export function xLabelIndices(count: number, plotWidth: number, labelWidth = 60): number[] {
  if (count <= 0) return [];
  if (count === 1) return [0];
  const wanted = Math.floor(Math.max(0, plotWidth) / labelWidth) + 1;
  const total = Math.max(2, Math.min(wanted, count));
  const step = (count - 1) / (total - 1);
  return Array.from({ length: total }, (_, i) => Math.round(i * step));
}

/** The runs of points with a finite y. A null or a value that is not finite ends a run. */
export function lineSegments<T extends { x: number; y: number | null }>(points: T[]): Array<Array<T & { y: number }>> {
  const segments: Array<Array<T & { y: number }>> = [];
  let current: Array<T & { y: number }> = [];
  for (const point of points) {
    if (point.y !== null && Number.isFinite(point.y)) {
      current.push(point as T & { y: number });
    } else if (current.length) {
      segments.push(current);
      current = [];
    }
  }
  if (current.length) segments.push(current);
  return segments;
}

/** The SVG path of 1 run: straight lines, or the super-app spline (Catmull-Rom to Bézier, tension 1/6). */
export function linePath(points: ChartPoint[], curve: boolean): string {
  if (points.length < 2) return '';
  const parts = [`M${px(points[0].x)},${px(points[0].y)}`];
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (!curve) {
      parts.push(`L${px(p2.x)},${px(p2.y)}`);
      continue;
    }
    const p0 = points[i > 0 ? i - 1 : i];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    parts.push(`C${px(c1x)},${px(c1y)} ${px(c2x)},${px(c2y)} ${px(p2.x)},${px(p2.y)}`);
  }
  return parts.join(' ');
}

/** linePath, closed at baseY: the area below the line. */
export function areaPath(points: ChartPoint[], curve: boolean, baseY: number): string {
  const line = linePath(points, curve);
  if (!line) return '';
  const first = points[0];
  const last = points[points.length - 1];
  return `${line} L${px(last.x)},${px(baseY)} L${px(first.x)},${px(baseY)} Z`;
}

/** The index of the nearest value in a sorted list (binary search). A tie gives the lower index. An empty list gives -1. */
export function nearestIndex(positions: number[], target: number): number {
  if (!positions.length) return -1;
  let low = 0;
  let high = positions.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (positions[middle] < target) low = middle + 1;
    else high = middle;
  }
  if (low > 0 && target - positions[low - 1] <= positions[low] - target) return low - 1;
  return low;
}

/** An estimate of the width of a label, so the layout needs no second render. 0.62 em is more than the digit width of the kit fonts. */
export function estimateTextWidth(text: string, fontSize = 10): number {
  return Math.ceil(text.length * fontSize * 0.62);
}
