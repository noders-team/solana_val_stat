'use client';

import { useId, type ComponentProps } from 'react';
import { CheckIcon, CloseIcon } from './icons';
import { cn } from '../lib/utils';
import { formatDateTime, formatNumber, formatPercent, shortenMiddle } from '../lib/format';
import { TimeAgo } from './time-ago';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

const EMPTY = '—';

// The scalloped badge of table-rank-cell.component.html (21 × 22 px).
const BADGE =
  'M8.74219 2.3584C9.59907 1.1439 11.4009 1.1439 12.2578 2.3584C12.9591 3.35208 14.1697 3.8534 15.3682 3.64648C16.8327 3.39376 18.1062 4.66729 17.8535 6.13184C17.6466 7.33035 18.1479 8.54092 19.1416 9.24219C20.3561 10.0991 20.3561 11.9009 19.1416 12.7578C18.1479 13.4591 17.6466 14.6697 17.8535 15.8682C18.1062 17.3327 16.8327 18.6062 15.3682 18.3535C14.1697 18.1466 12.9591 18.6479 12.2578 19.6416C11.4009 20.8561 9.59907 20.8561 8.74219 19.6416C8.04092 18.6479 6.83034 18.1466 5.63184 18.3535C4.16729 18.6062 2.89376 17.3327 3.14648 15.8682C3.3534 14.6697 2.85208 13.4591 1.8584 12.7578C0.643901 11.9009 0.643901 10.0991 1.8584 9.24219C2.85208 8.54092 3.3534 7.33034 3.14648 6.13184C2.89376 4.66729 4.16729 3.39376 5.63184 3.64648C6.83034 3.8534 8.04092 3.35208 8.74219 2.3584Z';

// The medal colors are the same in all networks (the super-app draws them as fixed SVG colors).
// Each fill is a gradient from top to bottom. The stroke fades out at the middle.
const MEDALS: Record<1 | 2 | 3, { fills: [string, string][]; stroke: string }> = {
  1: { fills: [['#F0B031', '#986500'], ['#FFC814', '#FF9D14']], stroke: '#F0B877' },
  2: { fills: [['#CFD0D7', '#9EA1A7']], stroke: '#F2F6FC' },
  3: { fills: [['#DD8A73', '#B85132']], stroke: '#E8B39A' },
};

export type RankCellProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** The rank, from 1. */
  rank: number;
};

/** The rank of a row: a gold, silver, or bronze medal for ranks 1 to 3, else the number. */
export function RankCell({ rank, className, ...props }: RankCellProps) {
  const id = useId();
  // A block flex box, centered in the cell (the super-app layout-column center). An inline box would sit on the text line of the cell, above its center.
  const root = cn('relative flex h-[22px] min-w-[21px] items-center justify-center', className);
  if (!Number.isInteger(rank) || rank < 1) {
    return <span {...props} data-slot="rank-cell" className={root}>{EMPTY}</span>;
  }
  const medal = rank <= 3 ? MEDALS[rank as 1 | 2 | 3] : undefined;
  if (!medal) {
    return <span {...props} data-slot="rank-cell" className={cn(root, 'text-foreground')}>{rank}</span>;
  }
  const last = medal.fills.length - 1;
  return (
    <span {...props} data-slot="rank-cell" className={root}>
      <svg width="21" height="22" viewBox="0 0 21 22" fill="none" aria-hidden="true">
        <defs>
          {medal.fills.map(([from, to], index) => (
            <linearGradient key={index} id={`${id}-fill-${index}`} x1="10.5" y1="-1" x2="10.5" y2="23" gradientUnits="userSpaceOnUse">
              <stop stopColor={from} />
              <stop offset="1" stopColor={to} />
            </linearGradient>
          ))}
          <linearGradient id={`${id}-stroke`} x1="10.5" y1="-1" x2="10.5" y2="12.5" gradientUnits="userSpaceOnUse">
            <stop stopColor={medal.stroke} />
            <stop offset="1" stopColor={medal.stroke} stopOpacity="0" />
          </linearGradient>
        </defs>
        {medal.fills.map((_, index) => (
          <path key={index} d={BADGE} fill={`url(#${id}-fill-${index})`} stroke={index === last ? `url(#${id}-stroke)` : undefined} />
        ))}
        {/* The kit loads no Montserrat, so the number uses the body font. */}
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fill="#FFFFFF" fontSize="10" fontWeight="600">
          {rank}
        </text>
      </svg>
      <span className="sr-only">{rank}</span>
    </span>
  );
}

export type ChangeCellProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** The change. */
  value: number | null | undefined;
  /** The value is a ratio (0.05 is 5 %) and the text ends with "%". */
  percent?: boolean;
};

/** A signed change in the success or error color (the super-app change cell). */
export function ChangeCell({ value, percent = false, className, ...props }: ChangeCellProps) {
  const root = cn('block truncate', className);
  if (value == null || !Number.isFinite(value)) {
    return <span {...props} data-slot="change-cell" className={cn(root, 'text-foreground')}>{EMPTY}</span>;
  }
  const magnitude = Math.abs(value);
  const text = percent ? formatPercent(magnitude, { maximumFractionDigits: 2 }) : formatNumber(magnitude, { maximumFractionDigits: 2 });
  // A value that shows as 0 has no sign and no color: the text is never "+0" or "-0".
  const zero = !/[1-9]/.test(text);
  const sign = zero ? '' : value > 0 ? '+' : '-';
  const color = zero ? 'text-foreground' : value > 0 ? 'text-status-success' : 'text-status-error';
  return (
    <span {...props} data-slot="change-cell" className={cn(root, color)}>
      {sign}
      {text}
    </span>
  );
}

export type TextCellProps = Omit<ComponentProps<'span'>, 'children'> & {
  value: string | number | null | undefined;
  /** Keeps this number of characters at the start and at the end. */
  truncate?: number;
  /** Shows the full text in a tooltip on pointer hover. */
  tooltip?: boolean;
};

/** A text with an ellipsis, an optional middle truncation, and an optional tooltip. */
export function TextCell({ value, truncate, tooltip = false, className, ...props }: TextCellProps) {
  const root = cn('block truncate', className);
  if (value == null || value === '') return <span {...props} data-slot="text-cell" className={root}>{EMPTY}</span>;
  const text = String(value);
  const shown = truncate === undefined ? text : shortenMiddle(text, truncate, truncate);
  const element = (
    <span {...props} data-slot="text-cell" className={root}>
      {shown === text ? (
        text
      ) : (
        <>
          {/* A span with no role ignores aria-label, so screen readers get the full text as hidden text. */}
          <span className="sr-only">{text}</span>
          <span aria-hidden="true">{shown}</span>
        </>
      )}
    </span>
  );
  if (!tooltip) return element;
  return (
    <Tooltip>
      {/* The trigger is a span, so it gets no tab stop. */}
      <TooltipTrigger asChild>{element}</TooltipTrigger>
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  );
}

export type LinkCellProps = Omit<ComponentProps<'a'>, 'children' | 'href'> & {
  href: string;
  /** The text, for example a hash or a formatted height. */
  value: string;
  /** Keeps this number of characters at the start and at the end. */
  truncate?: number;
  /** Shows the full value in a tooltip. */
  tooltip?: boolean;
  /** Shows the execution status circle before the link. */
  status?: 'success' | 'error';
  /** The accessible name of the status circle. Default "Success" or "Failed". */
  statusLabel?: string;
};

const STATUS = {
  success: { color: 'bg-status-success', label: 'Success', Icon: CheckIcon },
  error: { color: 'bg-status-error', label: 'Failed', Icon: CloseIcon },
} as const;

/** A link in the table link style, with an optional status circle (the super-app tx and height cells). */
export function LinkCell({ href, value, truncate, tooltip = false, status, statusLabel, className, ...props }: LinkCellProps) {
  const root = cn('flex min-w-0 items-center gap-4', className);
  if (value === '') return <span data-slot="link-cell" className={root}>{EMPTY}</span>;
  const shown = truncate === undefined ? value : shortenMiddle(value, truncate, truncate);
  const state = status ? STATUS[status] : undefined;
  const link = (
    <a
      {...props}
      href={href}
      aria-label={shown === value ? props['aria-label'] : value}
      className="min-w-0 truncate text-sm leading-6 font-medium text-link no-underline underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {shown}
    </a>
  );
  return (
    <span data-slot="link-cell" className={root}>
      {state && (
        <span role="img" aria-label={statusLabel ?? state.label} className={cn('inline-flex size-4 shrink-0 items-center justify-center overflow-hidden rounded-full text-icon-inverse', state.color)}>
          <state.Icon aria-hidden="true" className="size-3" />
        </span>
      )}
      {tooltip ? (
        <Tooltip>
          <TooltipTrigger asChild>{link}</TooltipTrigger>
          <TooltipContent>{value}</TooltipContent>
        </Tooltip>
      ) : (
        link
      )}
    </span>
  );
}

export type TimeAgoCellProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** A Date, a date string, or milliseconds since 1970. */
  date: Date | string | number;
  /** Updates the relative text every 60 s. */
  live?: boolean;
};

// The TimeAgo rule: the super-app tables show "—" for chain dates of year 0001.
const MAX_AGE_MS = 100 * 365 * 86_400_000;

/** The relative time on line 1 and the UTC date on line 2 (the super-app time ago cell). */
export function TimeAgoCell({ date, live = false, className, ...props }: TimeAgoCellProps) {
  const time = date instanceof Date ? date : new Date(date);
  const valid = !Number.isNaN(time.getTime()) && Date.now() - time.getTime() <= MAX_AGE_MS;
  return (
    <span {...props} data-slot="time-ago-cell" className={cn('flex flex-col items-end', className)}>
      <TimeAgo date={date} live={live} tooltip={false} className="body-sm text-foreground" />
      <span className="caption text-subtle-foreground">{valid ? formatDateTime(time) : EMPTY}</span>
    </span>
  );
}

export type UptimeCellProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** A ratio, for example 0.995. */
  value: number | null | undefined;
};

/** An uptime percent: the text color from 98 %, the warning color from 90 %, else the error color. */
export function UptimeCell({ value, className, ...props }: UptimeCellProps) {
  const root = cn('block truncate', className);
  if (value == null || !Number.isFinite(value)) {
    return <span {...props} data-slot="uptime-cell" className={cn(root, 'text-foreground')}>{EMPTY}</span>;
  }
  // 0 shows in the text color, as in the super-app (no data).
  const color = value < 0 ? 'text-status-error' : value === 0 || value >= 0.98 ? 'text-foreground' : value >= 0.9 ? 'text-status-warning' : 'text-status-error';
  return (
    <span {...props} data-slot="uptime-cell" className={cn(root, color)}>
      {formatPercent(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    </span>
  );
}
