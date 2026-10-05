'use client';

import type { ComponentProps } from 'react';
import { Label as LabelPrimitive } from 'radix-ui';
import { cn } from '../lib/utils';
import { formatNumber } from '../lib/format';
import { Badge } from './badge';

export type LabelProps = ComponentProps<typeof LabelPrimitive.Root> & {
  /** Shows the asterisk. It is decoration: the control gets aria-required (FormLabel does this). */
  required?: boolean;
  /** Shows a count Badge when the count is more than 0 (the super-app sx-label). */
  count?: number;
};

/** The super-app sa-input label: 14 px, 600, --Text-primary, and a red asterisk. */
export function Label({ className, required = false, count, children, ...props }: LabelProps) {
  return (
    <LabelPrimitive.Root {...props} data-slot="label" className={cn('inline-flex items-center gap-2.5 font-body text-sm leading-5 font-semibold text-foreground', className)}>
      <span>
        {children}
        {required && <span data-slot="label-required" aria-hidden="true" className="ml-0.5 text-status-error">*</span>}
      </span>
      {count !== undefined && count > 0 && <Badge tone="neutral" size="small">{formatNumber(count)}</Badge>}
    </LabelPrimitive.Root>
  );
}
