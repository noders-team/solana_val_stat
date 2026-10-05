'use client';

import type { ComponentProps } from 'react';
import { Tooltip as TooltipPrimitive } from 'radix-ui';
import { cn } from '../lib/utils';

const POP_MOTION = 'motion-safe:animate-pop-in motion-safe:data-[state=closed]:animate-pop-out data-[side=top]:[--pop-y:6px] data-[side=bottom]:[--pop-y:-6px] data-[side=left]:[--pop-x:6px] data-[side=right]:[--pop-x:-6px]';

export function TooltipProvider({ delayDuration = 0, ...props }: ComponentProps<typeof TooltipPrimitive.Provider>) {
  return <TooltipPrimitive.Provider delayDuration={delayDuration} {...props} />;
}

/** It has its own provider with no delay, as in super-app. */
export function Tooltip(props: ComponentProps<typeof TooltipPrimitive.Root>) {
  return (
    <TooltipProvider>
      <TooltipPrimitive.Root {...props} />
    </TooltipProvider>
  );
}

export function TooltipTrigger(props: ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

export type TooltipContentProps = ComponentProps<typeof TooltipPrimitive.Content>;

export function TooltipContent({ className, side = 'top', sideOffset = 6, collisionPadding = 30, children, ...props }: TooltipContentProps) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        side={side}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn('z-50 max-w-[304px] rounded-md bg-tooltip px-3 py-2 text-center caption text-tooltip-foreground shadow-card [overflow-wrap:anywhere]', POP_MOTION, className)}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow width={12} height={6} className="fill-tooltip" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}
