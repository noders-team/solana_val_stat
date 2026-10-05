'use client';

import { useEffect, useState, type ComponentProps } from 'react';
import { cn } from '../lib/utils';
import { formatDateTime, formatTimeAgo } from '../lib/format';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

export type TimeAgoProps = Omit<ComponentProps<'time'>, 'children' | 'dateTime'> & {
  /** A Date, a date string, or milliseconds since 1970. */
  date: Date | string | number;
  /** Short units: "5 mins ago". */
  short?: boolean;
  /** Updates the text every 60 s. */
  live?: boolean;
  /** Shows the absolute date in a tooltip. */
  tooltip?: boolean;
};

// The super-app tables show "—" for chain dates of year 0001.
const MAX_AGE_MS = 100 * 365 * 86_400_000;

/** A relative time ("5 minutes ago") with the absolute UTC date in a tooltip and in hidden text. */
export function TimeAgo({ date, short = false, live = false, tooltip = true, className, ...props }: TimeAgoProps) {
  // The interval only causes a new render. The text reads the time of each render.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setTick(tick => tick + 1), 60_000);
    return () => clearInterval(timer);
  }, [live]);

  const now = new Date();
  const time = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(time.getTime()) || now.getTime() - time.getTime() > MAX_AGE_MS) {
    return <span data-slot="time-ago" className={className}>—</span>;
  }
  const absolute = formatDateTime(time, { month: 'short', comma: true });
  const element = (
    <time {...props} data-slot="time-ago" dateTime={time.toISOString()} suppressHydrationWarning className={cn('whitespace-nowrap', className)}>
      {formatTimeAgo(time, now, { short })}
      {tooltip && <span className="sr-only">, {absolute}</span>}
    </time>
  );
  if (!tooltip) return element;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{element}</TooltipTrigger>
      <TooltipContent>{absolute}</TooltipContent>
    </Tooltip>
  );
}
