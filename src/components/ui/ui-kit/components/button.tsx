'use client';

import type { ComponentProps, ReactNode } from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { GearIcon } from './icons';
import { cn } from '../lib/utils';

// The super-app button focus: a 2 px foreground-color line on the outer edge. The inset outline keeps the size and the layout,
// and it covers the 1 px border (1 line, no gap). Every variant has it.
const FOCUS = 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground';

export const buttonVariants = cva(
  [
    // no-underline: the kit has no CSS reset, so a link with asChild would get the browser underline.
    'inline-flex max-w-full cursor-pointer items-center justify-center gap-2 border-0 text-center no-underline',
    'transition-[background,color,border-color,box-shadow] motion-reduce:transition-none',
    'disabled:cursor-not-allowed disabled:border-transparent disabled:paint-disabled disabled:text-disabled-foreground',
    'aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary: `paint-button-primary text-button-primary-content hover:paint-button-primary-hover active:paint-button-primary-pressed ${FOCUS}`,
        secondary: `paint-button-secondary border border-button-secondary-border text-button-secondary-content hover:paint-button-secondary-hover active:paint-button-secondary-pressed ${FOCUS}`,
        tertiary: `paint-button-tertiary border border-button-tertiary-border text-button-tertiary-content hover:paint-button-tertiary-hover hover:text-button-tertiary-content-hover active:paint-button-tertiary-pressed ${FOCUS}`,
        text: `bg-transparent text-foreground hover:paint-button-tertiary-hover hover:text-button-tertiary-content-hover active:paint-button-tertiary-pressed ${FOCUS}`,
        accent: `paint-button-accent text-button-accent-content hover:paint-button-accent-hover active:paint-button-accent-pressed ${FOCUS}`,
        filled: `paint-button-filled text-button-filled-content hover:paint-button-filled-hover hover:text-button-filled-content-hover active:paint-button-filled-pressed ${FOCUS}`,
        link: `bg-transparent text-primary underline-offset-4 hover:underline ${FOCUS}`,
      },
      size: {
        large: 'rounded-lg px-10 py-4 button-lg data-start-icon:pl-9 data-end-icon:pr-9 [&_svg]:size-6',
        medium: 'rounded-md px-6 py-3 button-md data-start-icon:pl-5 data-end-icon:pr-5 [&_svg]:size-6',
        normal: 'rounded-md px-5 py-2 button-md data-start-icon:pl-4 data-end-icon:pr-4 [&_svg]:size-5',
        small: 'rounded-md px-4 py-2 button-sm data-start-icon:pl-3 data-end-icon:pr-3 [&_svg]:size-4',
        'icon-medium': 'size-10 rounded-md p-2 [&_svg]:size-6',
        'icon-normal': 'size-8 rounded-md p-1.5 [&_svg]:size-5',
        'icon-small': 'size-6 rounded-md p-1 [&_svg]:size-4',
      },
    },
    defaultVariants: { variant: 'primary', size: 'normal' },
  },
);

export type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Renders the only child (for example a link) with the button classes. Icons and loading do not apply. */
    asChild?: boolean;
    loading?: boolean;
    loadingLabel?: string;
    startIcon?: ReactNode;
    endIcon?: ReactNode;
  };

export function Button({ className, variant, size, asChild = false, loading = false, loadingLabel, disabled, startIcon, endIcon, children, type = 'button', ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) return <Slot.Root data-slot="button" className={classes} {...props}>{children}</Slot.Root>;
  const leading = loading ? <GearIcon className="motion-safe:animate-spin" /> : startIcon;
  const trailing = loading ? null : endIcon;
  const label = loading && loadingLabel ? loadingLabel : children;
  return (
    <button
      {...props}
      data-slot="button"
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-start-icon={leading ? '' : undefined}
      data-end-icon={trailing ? '' : undefined}
    >
      {leading && <span data-slot="button-icon" className="inline-flex" aria-hidden="true">{leading}</span>}
      {label != null && <span className={size?.startsWith('icon-') ? 'inline-flex' : 'min-w-0 [overflow-wrap:anywhere]'}>{label}</span>}
      {trailing && <span data-slot="button-icon" className="inline-flex" aria-hidden="true">{trailing}</span>}
    </button>
  );
}
