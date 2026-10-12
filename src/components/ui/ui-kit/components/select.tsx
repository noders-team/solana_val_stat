'use client';

import { createContext, useContext, useState, type ComponentProps } from 'react';
import { Select as SelectPrimitive } from 'radix-ui';
import { CheckIcon, ChevronDownIcon } from './icons';
import { cn } from '../lib/utils';
import { buttonVariants } from './button';

const POP_MOTION = 'motion-safe:animate-pop-in motion-safe:data-[state=closed]:animate-pop-out data-[side=top]:[--pop-y:6px] data-[side=bottom]:[--pop-y:-6px] data-[side=left]:[--pop-x:6px] data-[side=right]:[--pop-x:-6px]';

// The kit DropdownMenu item: 40 px rows, 8 px radius, the secondary hover fill.
const ITEM = cn(
  'relative flex min-h-10 cursor-pointer items-center gap-3 rounded-md p-2 body-sm text-foreground outline-none select-none',
  'transition-[background] motion-reduce:transition-none',
  'data-highlighted:paint-button-secondary-hover data-disabled:cursor-not-allowed data-disabled:opacity-50',
);

// The Radix portal of the content stays mounted while the select is closed, so the parts read the open state here.
const SelectOpenContext = createContext(false);

export function Select({ open: openProp, defaultOpen = false, onOpenChange, ...props }: ComponentProps<typeof SelectPrimitive.Root>) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = openProp ?? internalOpen;
  return (
    <SelectOpenContext.Provider value={open}>
      <SelectPrimitive.Root
        {...props}
        open={open}
        onOpenChange={next => {
          if (openProp === undefined) setInternalOpen(next);
          onOpenChange?.(next);
        }}
      />
    </SelectOpenContext.Provider>
  );
}

/** The super-app chain dropdown trigger: a Tertiary Normal button with a chevron. */
export function SelectTrigger({ className, children, onBlur, ...props }: ComponentProps<typeof SelectPrimitive.Trigger>) {
  const open = useContext(SelectOpenContext);
  return (
    <SelectPrimitive.Trigger
      {...props}
      data-slot="select-trigger"
      data-end-icon=""
      // The focus moves into the list while the select is open: that is not a blur of the field.
      onBlur={event => {
        if (!open) onBlur?.(event);
      }}
      className={cn(buttonVariants({ variant: 'tertiary', size: 'normal' }), 'justify-between aria-invalid:border-status-error data-placeholder:text-muted-foreground', className)}
    >
      <span className="min-w-0 truncate">{children}</span>
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon aria-hidden="true" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectValue(props: ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

export type SelectContentProps = ComponentProps<typeof SelectPrimitive.Content> & {
  /** Shows the dark layer behind the list, as in super-app. A click on it closes the list. */
  overlay?: boolean;
};

export function SelectContent({ className, children, overlay = true, position = 'popper', side = 'bottom', align = 'start', sideOffset = 8, collisionPadding = 30, ...props }: SelectContentProps) {
  const open = useContext(SelectOpenContext);
  return (
    <>
      {overlay && open && (
        <SelectPrimitive.Portal>
          <div data-slot="select-overlay" aria-hidden="true" className="pointer-events-auto fixed inset-0 z-50 bg-overlay/30 motion-safe:animate-overlay-in" />
        </SelectPrimitive.Portal>
      )}
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          {...props}
          data-slot="select-content"
          position={position}
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          className={cn(
            'z-50 flex max-h-(--radix-select-content-available-height) min-w-[max(183px,var(--radix-select-trigger-width))] flex-col overflow-hidden rounded-lg border border-neutral-200 bg-popover p-2 font-body text-popover-foreground shadow-card outline-none',
            POP_MOTION,
            className,
          )}
        >
          <SelectPrimitive.Viewport className="flex flex-col gap-1">{children}</SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </>
  );
}

/** The children are the text of the option. The selected option shows a green check at the end. */
export function SelectItem({ className, children, ...props }: ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item {...props} data-slot="select-item" className={cn(ITEM, className)}>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="ml-auto flex">
        <CheckIcon aria-hidden="true" className="size-5 text-status-success" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

export function SelectGroup({ className, ...props }: ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" className={cn('flex flex-col gap-1', className)} {...props} />;
}

export function SelectLabel({ className, ...props }: ComponentProps<typeof SelectPrimitive.Label>) {
  return <SelectPrimitive.Label data-slot="select-label" className={cn('p-2 overline-text text-disabled-foreground', className)} {...props} />;
}

export function SelectSeparator({ className, ...props }: ComponentProps<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator data-slot="select-separator" className={cn('h-px shrink-0 bg-neutral-200', className)} {...props} />;
}
