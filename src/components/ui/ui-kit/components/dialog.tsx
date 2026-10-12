'use client';

import type { ComponentProps } from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { CloseIcon } from './icons';
import { cn } from '../lib/utils';
import { Button } from './button';

export function Dialog(props: ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root {...props} />;
}

export function DialogTrigger(props: ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

export function DialogPortal(props: ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal {...props} />;
}

export function DialogClose(props: ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

export function DialogOverlay({ className, ...props }: ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn('fixed inset-0 z-50 bg-overlay/30 motion-safe:data-[state=open]:animate-overlay-in motion-safe:data-[state=closed]:animate-overlay-out', className)}
      {...props}
    />
  );
}

/** A pointer down on a toast is not an outside click: the toast stays usable on top of a modal layer. */
const keepOpenOnToast: NonNullable<ComponentProps<typeof DialogPrimitive.Content>['onInteractOutside']> = (event) => {
  if (event.target instanceof Element && event.target.closest('[data-sonner-toaster]')) event.preventDefault();
};

export type DialogContentProps = ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
  /** The accessible name of the close button. */
  closeLabel?: string;
};

/** Full screen below 640 px. From 640 px: 560 px wide, 64 px from the top, as in super-app. */
export function DialogContent({ className, children, showCloseButton = true, closeLabel = 'Close', onInteractOutside, ...props }: DialogContentProps) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          'fixed inset-0 z-50 flex flex-col gap-8 overflow-y-auto [overflow-wrap:anywhere] bg-card px-4 py-5 font-body text-foreground outline-none md:px-8 md:py-10',
          'sm:inset-auto sm:top-16 sm:left-1/2 sm:max-h-[80dvh] sm:w-[560px] sm:max-w-[calc(100%-32px)] sm:-translate-x-1/2 sm:rounded-lg',
          'motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out',
          className,
        )}
        onInteractOutside={(event) => {
          onInteractOutside?.(event);
          if (!event.defaultPrevented) keepOpenOnToast(event);
        }}
        {...props}
      >
        {children}
        {showCloseButton && (
          // The close area is the last element in the DOM, so the tab order and the first focus do not change.
          // order-first shows it at the top, sticky keeps it visible when the content scrolls, and -mb-8 cancels the gap-8.
          // A sticky offset starts at the inner edge of the padding, so the area stays 20 px (40 px from 768 px) below the top edge.
          // The button offsets give 8 px from the top and right edges: 20 - 12 and 16 - 8, and 40 - 32 and 32 - 24 from 768 px.
          <div data-slot="dialog-close-area" className="sticky top-0 z-10 order-first -mb-8 h-0">
            <DialogPrimitive.Close asChild>
              <Button variant="text" size="icon-medium" aria-label={closeLabel} className="absolute -top-3 -right-2 md:-top-8 md:-right-6"><CloseIcon /></Button>
            </DialogPrimitive.Close>
          </div>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

export function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="dialog-header" className={cn('flex flex-col gap-4 pr-8', className)} {...props} />;
}

export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="dialog-footer" className={cn('flex flex-col gap-2 max-sm:*:w-full sm:flex-row sm:justify-center', className)} {...props} />;
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn('m-0 headline-2 [overflow-wrap:anywhere]', className)} {...props} />;
}

export function DialogDescription({ className, ...props }: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description data-slot="dialog-description" className={cn('m-0 body-base text-muted-foreground', className)} {...props} />;
}
