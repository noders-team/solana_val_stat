import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/utils';

const spinnerVariants = cva('inline-flex shrink-0', {
  variants: {
    size: { small: 'size-5', medium: 'size-[30px]', large: 'size-10' },
    tone: { accent: 'text-primary', muted: 'text-icon-muted opacity-60' },
  },
  defaultVariants: { size: 'large', tone: 'accent' },
});

export type SpinnerProps = ComponentProps<'span'> & VariantProps<typeof spinnerVariants> & { label?: string };

/** The motion is the only sign of work, so with reduced motion the spinner turns slower and does not stop. */
export function Spinner({ className, size, tone, label = 'Loading', ...props }: SpinnerProps) {
  return (
    <span role="status" data-slot="spinner" className={cn(spinnerVariants({ size, tone }), className)} {...props}>
      <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className="size-full animate-spinner motion-reduce:animate-spinner-slow">
        <circle cx="20" cy="20" r="18" strokeWidth="4" className="stroke-card" />
        <path d="M20 2a18 18 0 0 1 18 18" strokeWidth="4" strokeLinecap="round" stroke="currentColor" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
