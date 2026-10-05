'use client';

import type { ComponentProps } from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { cn } from '../lib/utils';

const POP_MOTION = 'motion-safe:animate-pop-in motion-safe:data-[state=closed]:animate-pop-out data-[side=top]:[--pop-y:6px] data-[side=bottom]:[--pop-y:-6px] data-[side=left]:[--pop-x:6px] data-[side=right]:[--pop-x:-6px]';

export function Popover(props: ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root {...props} />;
}

export function PopoverTrigger(props: ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

export function PopoverAnchor(props: ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

export type PopoverContentProps = ComponentProps<typeof PopoverPrimitive.Content> & {
  /** Shows the 12 x 6 px arrow. */
  arrow?: boolean;
  /** Shows the dark layer behind the popover, as in super-app. A click on it closes the popover. */
  overlay?: boolean;
};

export function PopoverContent({ className, arrow = true, overlay = true, side = 'bottom', align = 'center', sideOffset, collisionPadding = 30, children, ...props }: PopoverContentProps) {
  return (
    <>
      {overlay && (
        // A second portal of the same popover. Radix mounts it only while the popover is open.
        <PopoverPrimitive.Portal>
          <div data-slot="popover-overlay" aria-hidden="true" className="pointer-events-auto fixed inset-0 z-50 bg-overlay/30 motion-safe:animate-overlay-in" />
        </PopoverPrimitive.Portal>
      )}
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          data-slot="popover-content"
          side={side}
          align={align}
          sideOffset={sideOffset ?? (arrow ? 14 : 8)}
          collisionPadding={collisionPadding}
          className={cn(
            'z-50 flex [overflow-wrap:anywhere] max-w-[calc(100vw-60px)] min-w-(--radix-popover-trigger-width) flex-col items-start gap-4 rounded-lg bg-popover p-6 font-body text-popover-foreground shadow-card outline-none',
            POP_MOTION,
            className,
          )}
          {...props}
        >
          {children}
          {arrow && <PopoverPrimitive.Arrow width={12} height={6} className="fill-popover" />}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </>
  );
}
