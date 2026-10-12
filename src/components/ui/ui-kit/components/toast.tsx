'use client';

import type { CSSProperties } from 'react';
import { Toaster as Sonner, toast, type ToastClassnames, type ToasterProps } from 'sonner';
import { AlertIcon, CircleCheckIcon, CircleInfoIcon } from './icons';
import { cn } from '../lib/utils';
import { buttonVariants } from './button';
import { Spinner } from './spinner';

export { toast };
export type { ToasterProps };

// The kit look of each Sonner part. A custom class of the same key is added to these classes.
const KIT_CLASSES = {
  toast: cn(
    'pointer-events-auto flex w-(--width) items-center gap-2 rounded-lg bg-popover px-4 py-3 font-body text-popover-foreground shadow-lift',
    'has-[[data-close-button]]:pr-10 data-[front=false]:data-[expanded=false]:*:opacity-0',
    // Sonner sets outline: 0 on the toast outside a CSS layer, so the focus ring needs the important modifier.
    'focus-visible:outline-2! focus-visible:outline-offset-2! focus-visible:outline-ring!',
  ),
  title: 'subtitle-2',
  description: 'body-sm text-muted-foreground',
  // self-start: the icon box (20 px) is as high as the title line (20 px), so the icon stays on the title line when there is a description.
  icon: 'self-start relative flex size-5 shrink-0 items-center justify-center',
  // The Sonner loader box holds the Spinner. As a flex box it is as high as the Spinner, so the Spinner is in the center of the icon box.
  loader: 'flex',
  content: 'flex min-w-0 flex-1 flex-col gap-0.5',
  actionButton: buttonVariants({ variant: 'primary', size: 'small' }),
  cancelButton: buttonVariants({ variant: 'secondary', size: 'small' }),
  closeButton: cn(buttonVariants({ variant: 'text', size: 'icon-small' }), 'absolute top-2 right-2'),
} satisfies ToastClassnames;

function mergeClassNames(custom: ToastClassnames = {}): ToastClassnames {
  const merged: ToastClassnames = { ...custom };
  for (const key of Object.keys(KIT_CLASSES) as (keyof typeof KIT_CLASSES)[]) merged[key] = cn(KIT_CLASSES[key], custom[key]);
  return merged;
}

/**
 * Put 1 Toaster in the root of the application. Sonner runs in unstyled mode:
 * Sonner keeps the stack, the swipe, and the live region, and the kit classes give the look.
 * The theme is always light: the network gives the colors, and the Sonner dark rules are not in a CSS layer.
 */
export function Toaster({ toastOptions, icons, style, ...props }: Omit<ToasterProps, 'theme'>) {
  return (
    <Sonner
      position="bottom-right"
      offset={16}
      mobileOffset={12}
      gap={8}
      style={{ '--width': '360px', ...style } as CSSProperties}
      icons={{
        success: <CircleCheckIcon className="size-5 text-status-success" />,
        error: <AlertIcon className="size-5 text-status-error" />,
        warning: <AlertIcon className="size-5 text-status-warning" />,
        info: <CircleInfoIcon className="size-5 text-status-info" />,
        loading: <Spinner size="small" aria-hidden="true" />,
        ...icons,
      }}
      {...props}
      theme="light"
      toastOptions={{ ...toastOptions, unstyled: true, classNames: mergeClassNames(toastOptions?.classNames) }}
    />
  );
}
