'use client';

import type { ComponentProps } from 'react';
import { DropdownMenu as DropdownMenuPrimitive } from 'radix-ui';
import { CheckIcon } from './icons';
import { cn } from '../lib/utils';

const POP_MOTION = 'motion-safe:animate-pop-in motion-safe:data-[state=closed]:animate-pop-out data-[side=top]:[--pop-y:6px] data-[side=bottom]:[--pop-y:-6px] data-[side=left]:[--pop-x:6px] data-[side=right]:[--pop-x:-6px]';

// Copies the super-app user profile menu: 40 px rows, 8 px radius, 24 px icons.
const ITEM = cn(
  'relative flex min-h-10 cursor-pointer items-center gap-3 rounded-md p-2 body-sm text-foreground no-underline outline-none select-none',
  'transition-[background] motion-reduce:transition-none',
  'data-highlighted:paint-button-secondary-hover data-disabled:cursor-not-allowed data-disabled:opacity-50',
  '[&>svg]:size-6 [&>svg]:shrink-0 [&>svg]:text-icon-muted',
);

export function DropdownMenu(props: ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  return <DropdownMenuPrimitive.Root {...props} />;
}

export function DropdownMenuTrigger(props: ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  return <DropdownMenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}

export type DropdownMenuContentProps = ComponentProps<typeof DropdownMenuPrimitive.Content> & {
  /** Shows the dark layer behind the menu, as in super-app. */
  overlay?: boolean;
};

export function DropdownMenuContent({ className, overlay = true, side = 'bottom', align = 'end', sideOffset = 8, collisionPadding = 30, ...props }: DropdownMenuContentProps) {
  return (
    <>
      {overlay && (
        // A second portal of the same menu. Radix mounts it only while the menu is open.
        <DropdownMenuPrimitive.Portal>
          <div data-slot="dropdown-menu-overlay" aria-hidden="true" className="pointer-events-auto fixed inset-0 z-50 bg-overlay/30 motion-safe:animate-overlay-in" />
        </DropdownMenuPrimitive.Portal>
      )}
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          data-slot="dropdown-menu-content"
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          className={cn(
            'z-50 flex max-h-(--radix-dropdown-menu-content-available-height) min-w-[max(183px,var(--radix-dropdown-menu-trigger-width))] flex-col gap-1 overflow-y-auto rounded-lg border border-neutral-200 bg-popover p-2 font-body text-popover-foreground shadow-card outline-none',
            POP_MOTION,
            className,
          )}
          {...props}
        />
      </DropdownMenuPrimitive.Portal>
    </>
  );
}

/** The super-app popup triangle: 12 × 6 px in the menu fill. Put it in DropdownMenuContent. Radix points it to the trigger and adds its height to sideOffset. */
export function DropdownMenuArrow({ className, width = 12, height = 6, ...props }: ComponentProps<typeof DropdownMenuPrimitive.Arrow>) {
  return <DropdownMenuPrimitive.Arrow data-slot="dropdown-menu-arrow" width={width} height={height} className={cn('fill-popover', className)} {...props} />;
}

export function DropdownMenuGroup({ className, ...props }: ComponentProps<typeof DropdownMenuPrimitive.Group>) {
  return <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" className={cn('flex flex-col gap-1', className)} {...props} />;
}

export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof DropdownMenuPrimitive.Item>) {
  return <DropdownMenuPrimitive.Item data-slot="dropdown-menu-item" className={cn(ITEM, className)} {...props} />;
}

export function DropdownMenuCheckboxItem({ className, children, ...props }: ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>) {
  return (
    <DropdownMenuPrimitive.CheckboxItem data-slot="dropdown-menu-checkbox-item" className={cn(ITEM, className)} {...props}>
      {children}
      <DropdownMenuPrimitive.ItemIndicator className="ml-auto flex">
        <CheckIcon className="size-5 text-status-success" />
      </DropdownMenuPrimitive.ItemIndicator>
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

export function DropdownMenuRadioGroup({ className, ...props }: ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return <DropdownMenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" className={cn('flex flex-col gap-1', className)} {...props} />;
}

export function DropdownMenuRadioItem({ className, children, ...props }: ComponentProps<typeof DropdownMenuPrimitive.RadioItem>) {
  return (
    <DropdownMenuPrimitive.RadioItem data-slot="dropdown-menu-radio-item" className={cn(ITEM, className)} {...props}>
      {children}
      <DropdownMenuPrimitive.ItemIndicator className="ml-auto flex">
        <CheckIcon className="size-5 text-status-success" />
      </DropdownMenuPrimitive.ItemIndicator>
    </DropdownMenuPrimitive.RadioItem>
  );
}

export function DropdownMenuLabel({ className, ...props }: ComponentProps<typeof DropdownMenuPrimitive.Label>) {
  return <DropdownMenuPrimitive.Label data-slot="dropdown-menu-label" className={cn('p-2 overline-text text-disabled-foreground', className)} {...props} />;
}

export function DropdownMenuSeparator({ className, ...props }: ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return <DropdownMenuPrimitive.Separator data-slot="dropdown-menu-separator" className={cn('h-px shrink-0 bg-neutral-200', className)} {...props} />;
}
