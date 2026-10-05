import type { ComponentProps, ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/utils';

const badgeVariants = cva('inline-flex max-w-full items-center gap-1 border font-body font-medium [overflow-wrap:anywhere] [&_svg]:shrink-0', {
  variants: {
    tone: {
      neutral: 'border-neutral-300 bg-neutral-200 text-muted-foreground',
      success: 'border-status-success-border bg-status-success-fill text-status-success',
      error: 'border-status-error-border bg-status-error-fill text-status-error',
      warning: 'border-status-warning-border bg-status-warning-fill text-status-warning',
      info: 'border-status-info-border bg-status-info-fill text-status-info',
      voting: 'border-status-voting-border bg-status-voting-fill text-status-voting',
      abstain: 'border-status-abstain-border bg-status-abstain-fill text-status-abstain',
      no: 'border-status-no-border bg-status-no-fill text-status-no',
      veto: 'border-status-veto-border bg-status-veto-fill text-status-veto',
    },
    size: {
      small: 'rounded-md px-1.5 py-0.5 text-[10px] leading-3 [&_svg]:size-3',
      default: 'rounded-md px-2 py-1 text-xs leading-4 [&_svg]:size-4',
      large: 'rounded-md px-2 py-1 text-xs leading-4 md:rounded-full md:px-3 md:py-2 md:text-sm md:leading-5 [&_svg]:size-4',
    },
  },
  defaultVariants: { tone: 'neutral', size: 'default' },
});

export type BadgeProps = ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { icon?: ReactNode };

export function Badge({ tone, size, icon, children, className, ...props }: BadgeProps) {
  return (
    <span {...props} data-slot="badge" className={cn(badgeVariants({ tone, size }), className)}>
      {icon && <span data-slot="badge-icon" className="inline-flex" aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}
