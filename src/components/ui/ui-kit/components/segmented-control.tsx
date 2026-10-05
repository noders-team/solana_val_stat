'use client';

import { createContext, useContext, useState, type ComponentProps, type Ref } from 'react';
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui';
import { cn } from '../lib/utils';
import { formatNumber } from '../lib/format';
import { Badge } from './badge';
import { Skeleton } from './skeleton';

type SegmentedSize = 'default' | 'small';

const SegmentedContext = createContext<{ size: SegmentedSize; loading: boolean }>({ size: 'default', loading: false });

type SegmentedControlBaseProps = Omit<ToggleGroupPrimitive.ToggleGroupSingleProps, 'type' | 'value' | 'defaultValue' | 'onValueChange'> & {
  ref?: Ref<HTMLDivElement>;
  /** Called with the new value, never with ''. A click on the selected item calls nothing. */
  onValueChange?: (value: string) => void;
  /** default: the toggle buttons and the table filter. small: the tiny cards. */
  size?: SegmentedSize;
  /** Shows a Skeleton over the track. The items keep their size and are not focusable. */
  loading?: boolean;
};

/** 1 item is always selected: give `value` (controlled) or `defaultValue` (uncontrolled). */
export type SegmentedControlProps = SegmentedControlBaseProps & ({ value: string; defaultValue?: undefined } | { value?: undefined; defaultValue: string });

// The super-app sa-toggle-buttons track: padding 2, gap 4, --Components-controls_primary, a horizontal scroll with no scrollbar.
const TRACK = 'relative inline-flex max-w-full items-center gap-1 overflow-x-auto bg-control p-0.5 font-body [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

// The ring is inside the item, so the scroll box of the track does not cut it.
const FOCUS = 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';

const ITEM = {
  default: cn(
    'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border-0 border-b border-transparent bg-control px-4 py-2 body-sm-medium whitespace-nowrap text-foreground transition-[background,border-color] motion-reduce:transition-none',
    'enabled:hover:border-neutral-300 enabled:hover:bg-card data-[state=on]:border-neutral-300 data-[state=on]:bg-card disabled:cursor-not-allowed disabled:opacity-50',
    FOCUS,
  ),
  small: cn(
    'inline-flex h-6 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-sm border-0 border-b border-transparent bg-transparent px-2 caption font-semibold whitespace-nowrap text-subtle-foreground transition-[background,border-color,color] motion-reduce:transition-none',
    'data-[state=on]:border-neutral-300 data-[state=on]:bg-card data-[state=on]:text-foreground disabled:cursor-not-allowed disabled:border-dotted disabled:opacity-40',
    FOCUS,
  ),
} as const;

export function SegmentedControl({ value: valueProp, defaultValue, onValueChange, size = 'default', disabled = false, loading = false, className, children, onBlur, ...props }: SegmentedControlProps) {
  const [internalValue, setInternalValue] = useState(defaultValue ?? '');
  const value = valueProp ?? internalValue;
  return (
    <SegmentedContext.Provider value={{ size, loading }}>
      <ToggleGroupPrimitive.Root
        {...props}
        // The roving focus moves the focus between the items, so only a leave from the group is a blur of the field.
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onBlur?.(event);
        }}
        type="single"
        orientation="horizontal"
        value={value}
        onValueChange={next => {
          // Radix gives '' for a click on the selected item: the kit keeps the item selected.
          if (next === '' || next === value) return;
          if (valueProp === undefined) setInternalValue(next);
          onValueChange?.(next);
        }}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        data-slot="segmented-control"
        data-size={size}
        className={cn(TRACK, size === 'small' ? 'rounded-sm' : 'rounded-md', className)}
      >
        {children}
        {loading && <Skeleton shape="rect" height="100%" className="absolute inset-0 rounded-[inherit]" />}
      </ToggleGroupPrimitive.Root>
    </SegmentedContext.Provider>
  );
}

export type SegmentedControlItemProps = ComponentProps<typeof ToggleGroupPrimitive.Item> & {
  /** A count after the label. 0 disables the item (the table filter rule). */
  count?: number;
};

export function SegmentedControlItem({ count, disabled, className, children, ...props }: SegmentedControlItemProps) {
  const { size, loading } = useContext(SegmentedContext);
  return (
    <ToggleGroupPrimitive.Item {...props} disabled={disabled || count === 0} data-slot="segmented-control-item" className={cn(ITEM[size], loading && 'invisible', className)}>
      {children}
      {count !== undefined && <Badge tone="neutral" size="small">{formatNumber(count)}</Badge>}
    </ToggleGroupPrimitive.Item>
  );
}
