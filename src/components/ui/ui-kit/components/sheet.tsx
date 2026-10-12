'use client';

import type { ComponentProps } from 'react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import { cva } from 'class-variance-authority';
import { CloseIcon } from './icons';
import { cn } from '../lib/utils';
import { Button } from './button';

// The right side copies the super-app mobile navigation: 280 px wide.
const sheetVariants = cva(
  'fixed z-50 flex flex-col gap-4 overflow-y-auto [overflow-wrap:anywhere] bg-card p-4 font-body text-foreground outline-none md:p-6 motion-safe:data-[state=open]:animate-sheet-in motion-safe:data-[state=closed]:animate-sheet-out',
  {
    variants: {
      side: {
        right: 'inset-y-0 right-0 w-[280px] max-w-full [--sheet-x:100%]',
        left: 'inset-y-0 left-0 w-[280px] max-w-full [--sheet-x:-100%]',
        top: 'inset-x-0 top-0 max-h-[80dvh] rounded-b-lg [--sheet-y:-100%]',
        bottom: 'inset-x-0 bottom-0 max-h-[80dvh] rounded-t-lg [--sheet-y:100%]',
      },
    },
    defaultVariants: { side: 'right' },
  },
);

export type SheetSide = 'right' | 'left' | 'top' | 'bottom';

export function Sheet(props: ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root {...props} />;
}

export function SheetTrigger(props: ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

export function SheetClose(props: ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

/** A pointer down on a toast is not an outside click: the toast stays usable on top of a modal layer. */
const keepOpenOnToast: NonNullable<ComponentProps<typeof SheetPrimitive.Content>['onInteractOutside']> = (event) => {
  if (event.target instanceof Element && event.target.closest('[data-sonner-toaster]')) event.preventDefault();
};

export type SheetContentProps = ComponentProps<typeof SheetPrimitive.Content> & {
  side?: SheetSide;
  showCloseButton?: boolean;
  /** The accessible name of the close button. */
  closeLabel?: string;
};

export function SheetContent({ className, children, side = 'right', showCloseButton = true, closeLabel = 'Close', onInteractOutside, ...props }: SheetContentProps) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-overlay motion-safe:data-[state=open]:animate-overlay-in motion-safe:data-[state=closed]:animate-overlay-out"
      />
      <SheetPrimitive.Content data-slot="sheet-content" data-side={side} className={cn(sheetVariants({ side }), className)}
        onInteractOutside={(event) => {
          onInteractOutside?.(event);
          if (!event.defaultPrevented) keepOpenOnToast(event);
        }}
        {...props}
      >
        {children}
        {showCloseButton && (
          // The close area is the last element in the DOM, so the tab order and the first focus do not change.
          // order-first shows it at the top, sticky keeps it visible when the content scrolls, and -mb-4 cancels the gap-4.
          // A sticky offset starts at the inner edge of the padding, so the area stays 16 px (24 px from 768 px) below the top edge.
          // The button offsets give 8 px from the top and right edges: 16 - 8, and 24 - 16 from 768 px.
          <div data-slot="sheet-close-area" className="sticky top-0 z-10 order-first -mb-4 h-0">
            <SheetPrimitive.Close asChild>
              <Button variant="text" size="icon-medium" aria-label={closeLabel} className="absolute -top-2 -right-2 rounded-full md:-top-4 md:-right-4"><CloseIcon /></Button>
            </SheetPrimitive.Close>
          </div>
        )}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

export function SheetHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="sheet-header" className={cn('flex flex-col gap-1 pr-8', className)} {...props} />;
}

export function SheetFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="sheet-footer" className={cn('mt-auto flex flex-col gap-2', className)} {...props} />;
}

export function SheetTitle({ className, ...props }: ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={cn('m-0 headline-4', className)} {...props} />;
}

export function SheetDescription({ className, ...props }: ComponentProps<typeof SheetPrimitive.Description>) {
  return <SheetPrimitive.Description data-slot="sheet-description" className={cn('m-0 body-sm text-muted-foreground', className)} {...props} />;
}
