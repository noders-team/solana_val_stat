'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from '../lib/utils';

export type SwitchProps = ComponentProps<typeof SwitchPrimitive.Root> & {
  /** The text next to the switch. A click on it toggles the switch. */
  label?: ReactNode;
  /** Classes of the row. Only with label. */
  containerClassName?: string;
};

// The super-app has no switch. The kit builds it from the checkbox accent and the control colors:
// 18 px high (the Checkbox box), 32 px wide, and a 14 px thumb with a 2 px inset.
const TRACK = cn(
  'peer inline-flex h-[18px] w-8 shrink-0 cursor-pointer items-center rounded-full border-0 bg-control-secondary p-0.5 transition-[background] motion-reduce:transition-none',
  'data-[state=checked]:bg-primary',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  'disabled:cursor-not-allowed disabled:opacity-50',
);

export function Switch({ label, containerClassName, className, id, 'aria-labelledby': labelledBy, ...props }: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  // An id of its own: a FormControl gives the id <item>-form-item, and the FormLabel id is <item>-form-item-label.
  const labelId = useId();
  const hasLabel = label != null && label !== false && label !== '';
  const control = (
    <SwitchPrimitive.Root
      {...props}
      id={switchId}
      // With a label, the name has the text of a FormLabel (aria-labelledby) and the text of the own label.
      aria-labelledby={hasLabel && labelledBy ? `${labelledBy} ${labelId}` : labelledBy}
      data-slot="switch"
      className={cn(TRACK, className)}
    >
      <SwitchPrimitive.Thumb data-slot="switch-thumb" className="pointer-events-none block size-3.5 rounded-full bg-card motion-safe:transition-transform data-[state=checked]:translate-x-3.5" />
    </SwitchPrimitive.Root>
  );
  if (!hasLabel) return control;
  return (
    <div data-slot="switch-row" className={cn('inline-flex min-h-[18px] items-center gap-2.5 font-body', containerClassName)}>
      {control}
      <label
        data-slot="switch-label"
        id={labelId}
        htmlFor={switchId}
        className="cursor-pointer select-none body-sm text-foreground peer-disabled:cursor-not-allowed peer-disabled:text-disabled-foreground"
      >
        {label}
      </label>
    </div>
  );
}
