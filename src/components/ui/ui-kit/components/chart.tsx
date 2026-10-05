'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { cn } from '../lib/utils';

export type ChartSize = { width: number; height: number };

export type ChartContainerProps = Omit<ComponentProps<'div'>, 'children' | 'ref'> & {
  /** Renders the chart for the measured size. It is not called before the box has a width and a height. */
  children: (size: ChartSize) => ReactNode;
};

/**
 * The chart box. It measures its content box with a ResizeObserver and renders the chart for that size.
 * Before the first measure it renders the empty box, so the server HTML and the first client render are the same.
 * Set the height with className.
 */
export function ChartContainer({ className, children, ...props }: ChartContainerProps) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<ChartSize | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize(previous => (previous && previous.width === width && previous.height === height ? previous : { width, height }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div {...props} ref={box} data-slot="chart-container" className={cn('relative w-full', className)}>
      {size && size.width > 0 && size.height > 0 ? children(size) : null}
    </div>
  );
}

export type ChartTooltipItem = { id: string; label: ReactNode; value: ReactNode; color: string };

export type ChartTooltipProps = ComponentProps<'div'> & {
  title?: ReactNode;
  items: ChartTooltipItem[];
};

/** The super-app chart tooltip: a dark box with a title and 1 row for each series (color square, label, value). */
export function ChartTooltip({ title, items, className, ...props }: ChartTooltipProps) {
  return (
    <div
      {...props}
      data-slot="chart-tooltip"
      className={cn('flex min-w-[200px] flex-col gap-2 rounded-sm bg-tooltip p-2 caption text-primary-foreground shadow-[0_0_12px_rgba(0,0,0,0.2)]', className)}
    >
      {title != null && <div data-slot="chart-tooltip-title">{title}</div>}
      {items.map(item => (
        <div key={item.id} data-slot="chart-tooltip-item" className="flex items-center justify-between gap-4">
          <span className="flex min-w-0 items-center gap-2">
            <span data-slot="chart-tooltip-swatch" aria-hidden="true" className="size-3 shrink-0 rounded-[1px]" style={{ backgroundColor: item.color }} />
            <span className="truncate text-subtle-foreground">{item.label}</span>
          </span>
          <span className="shrink-0">{item.value}</span>
        </div>
      ))}
    </div>
  );
}

export type ChartTooltipAnchorProps = Omit<ComponentProps<'div'>, 'ref'> & {
  /** The x position of the active point, in px from the left of the chart box. */
  x: number;
  /** The width of the chart box. In the right half the tooltip goes to the left of x. */
  containerWidth: number;
};

/**
 * Puts the tooltip 16 px next to the active point, in the vertical middle of the chart box: to the right of the
 * point in the left half, and to the left in the right half. If that side has not enough room, the tooltip moves
 * so that it stays inside the chart box (a narrow phone screen).
 * It is aria-hidden: give the same data to screen readers in another way (LineChart has a live text and a table).
 */
export function ChartTooltipAnchor({ x, containerWidth, className, style, ...props }: ChartTooltipAnchorProps) {
  const anchor = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // Measure after each render and before the paint: the content of the tooltip can change its width.
  useLayoutEffect(() => {
    if (anchor.current) setWidth(anchor.current.offsetWidth);
  });
  const leftSide = x > containerWidth / 2;
  const preferred = leftSide ? x - 16 - width : x + 16;
  const left = Math.min(Math.max(0, preferred), Math.max(0, containerWidth - width));
  return (
    <div
      {...props}
      ref={anchor}
      data-slot="chart-tooltip-anchor"
      data-side={leftSide ? 'left' : 'right'}
      aria-hidden="true"
      className={cn('pointer-events-none absolute top-1/2 z-10', className)}
      style={{ left, transform: 'translateY(-50%)', ...style }}
    />
  );
}
