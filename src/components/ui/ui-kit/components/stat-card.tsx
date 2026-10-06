import type { ReactNode } from 'react';
import { cn } from '../lib/utils';
import { formatPercent } from '../lib/format';
import { Card, type CardProps } from './card';
import { Skeleton } from './skeleton';

export type StatCardProps = Omit<CardProps, 'interactive'> & {
  label?: ReactNode;
  /** An icon above the label, for example a kit icon: the super-app widget icon, 26 px in --icon-muted. */
  icon?: ReactNode;
  /** The value. Format a number first, for example with formatNumber. */
  value?: ReactNode;
  /** Text after the value. */
  unit?: ReactNode;
  /** A ratio: 0.05 is +5 %. */
  change?: number;
  /** Text below the value. */
  footer?: ReactNode;
  /** A slot at the end, for example a sparkline. */
  chart?: ReactNode;
  loading?: boolean;
};

function Change({ change }: { change: number }) {
  const percent = formatPercent(Math.abs(change), { maximumFractionDigits: 2 });
  // A change that rounds to "0%" shows no arrow, the same as 0.
  if (!/[1-9]/.test(percent)) return <span data-slot="stat-card-change" className="caption font-medium text-muted-foreground">{percent}</span>;
  const up = change > 0;
  return (
    <span data-slot="stat-card-change" className={cn('caption font-medium', up ? 'text-status-success' : 'text-status-error')}>
      <span aria-hidden="true">{up ? '↑' : '↓'}</span>
      <span className="sr-only">{up ? '+' : '-'}</span>
      {percent}
    </span>
  );
}

/** The super-app stat card: an icon, a label, a value with a unit and a change, a footer, and a chart slot. */
export function StatCard({ icon, label, value, unit, change, footer, chart, loading = false, className, ...props }: StatCardProps) {
  const hasChange = change !== undefined && Number.isFinite(change);
  const hasDetails = icon != null || loading || label != null || value != null || unit != null || hasChange || footer != null;
  return (
    <Card
      {...props}
      data-slot="stat-card"
      aria-busy={loading || undefined}
      className={cn('flex-[1_0_0] flex-row items-center justify-between gap-6 rounded-lg border-b border-neutral-200 bg-card p-3 md:p-4 min-[100rem]:p-6', className)}
    >
      {hasDetails && (
        <div data-slot="stat-card-details" className="flex h-full w-full flex-[0_1_auto] flex-col justify-between gap-1">
          {/* The sa-dashboard-widget icon: 26 px. The details gap is 4 px, so mb-1 gives the 8 px gap of the source. */}
          {icon != null && (
            <span data-slot="stat-card-icon" aria-hidden="true" className="mb-1 flex size-[26px] shrink-0 items-center justify-center text-icon-muted [&>svg]:size-[26px]">
              {icon}
            </span>
          )}
          {label != null && <div data-slot="stat-card-label" className="overline-text text-disabled-foreground">{label}</div>}
          {loading ? (
            <>
              <Skeleton width="60%" height={28} />
              <Skeleton width="30%" height={16} />
            </>
          ) : (
            <>
              {(value != null || unit != null || hasChange) && (
                <div data-slot="stat-card-value" className="flex items-center gap-1">
                  {value != null && <span className="headline-4 text-foreground">{value}</span>}
                  {unit != null && <span className="headline-5 text-foreground">{unit}</span>}
                  {hasChange && <Change change={change} />}
                </div>
              )}
              {footer != null && <div data-slot="stat-card-footer" className="caption text-subtle-foreground">{footer}</div>}
            </>
          )}
        </div>
      )}
      {chart != null && (
        <div data-slot="stat-card-chart" className="flex h-full max-h-[42px] max-w-[120px] flex-[1_1_auto] flex-col items-center justify-center">{chart}</div>
      )}
    </Card>
  );
}
