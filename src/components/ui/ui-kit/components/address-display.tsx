import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';
import { shortenMiddle } from '../lib/format';
import { CopyButton, type CopyButtonProps } from './copy-button';

export type AddressDisplayProps = ComponentProps<'div'> & {
  value: string;
  href?: string;
  truncate?: boolean;
  /** Characters to keep at the start. */
  head?: number;
  /** Characters to keep at the end. */
  tail?: number;
  copyLabel?: string;
  copyText?: CopyButtonProps['copyText'];
};

export function AddressDisplay({ value, href, truncate = true, head = 6, tail = 6, copyLabel = 'Copy address', copyText, className, ...props }: AddressDisplayProps) {
  const display = (truncate ? shortenMiddle(value, head, tail) : value) || '—';
  const valueClass = 'min-w-0 body-sm-medium [overflow-wrap:anywhere]';
  return (
    <div {...props} data-slot="address-display" className={cn('flex min-w-0 flex-wrap items-center gap-2 font-body text-foreground', className)}>
      {href ? (
        <a href={href} title={value} aria-label={value} className={cn(valueClass, 'text-link no-underline underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring')}>
          {display}
        </a>
      ) : value ? (
        <>
          {/* A span with no role ignores aria-label, so screen readers get the full value as text. */}
          <span className="sr-only">{value}</span>
          <span aria-hidden="true" title={value} className={valueClass}>{display}</span>
        </>
      ) : (
        <span className={valueClass}>—</span>
      )}
      <CopyButton value={value} label={copyLabel} copyText={copyText} />
    </div>
  );
}
