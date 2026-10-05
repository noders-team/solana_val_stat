'use client';

import type { ComponentProps } from 'react';
import { Progress as ProgressPrimitive } from 'radix-ui';
import { cn } from '../lib/utils';

export type ProgressProps = ComponentProps<typeof ProgressPrimitive.Root>;

/** The super-app visual bar: 8 px high, square track, fill with a 4 px radius. Give it aria-label or aria-labelledby. */
export function Progress({ className, value, max = 100, ...props }: ProgressProps) {
  // Radix logs an error and drops a value outside 0 to max, so the kit clamps it first.
  // A max that is not a positive finite number gives an empty bar, and Radix keeps its default max.
  const validMax = Number.isFinite(max) && max > 0;
  const safeMax = validMax ? max : 100;
  const safe = !validMax || value == null || Number.isNaN(value) ? null : Math.min(Math.max(value, 0), safeMax);
  const percent = safe == null ? 0 : (safe / safeMax) * 100;
  return (
    <ProgressPrimitive.Root data-slot="progress" value={safe} max={safeMax} className={cn('relative h-2 w-full overflow-hidden bg-brand-100', className)} {...props}>
      <ProgressPrimitive.Indicator data-slot="progress-indicator" className="size-full rounded-sm bg-primary" style={{ transform: `translateX(-${100 - percent}%)` }} />
    </ProgressPrimitive.Root>
  );
}
