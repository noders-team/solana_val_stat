'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { CheckIcon, MinusIcon } from './icons';
import { cn } from '../lib/utils';

type CheckedState = boolean | 'indeterminate';

export type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root> & {
  /** The text next to the box. A click on it toggles the box. */
  label?: ReactNode;
  /** Classes of the row. Only with label. */
  containerClassName?: string;
};

/**
 * The super-app checkbox box: 18 px, 3 px radius, 2 px --Background-border, --Accent when checked,
 * and the 3 px --Accent focus ring. Combobox uses it for the box of a multiple option.
 * The hover border and fill apply only to an unchecked box: `enabled:hover:` is more specific than
 * `data-[state=checked]:`, so a checked box would get a white fill under its white check.
 */
export const checkboxBoxClassName = cn(
  'peer inline-flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[3px] border-2 border-border bg-transparent p-0 text-card transition-[background,border-color,box-shadow] motion-reduce:transition-none',
  'enabled:hover:shadow-[0_0_2px_0_color-mix(in_oklab,var(--foreground)_10%,transparent)] enabled:hover:data-[state=unchecked]:border enabled:hover:data-[state=unchecked]:bg-card',
  'data-[state=checked]:border-transparent data-[state=checked]:bg-primary data-[state=indeterminate]:border-transparent data-[state=indeterminate]:bg-primary',
  'focus-visible:outline-3 focus-visible:outline-primary',
  'aria-invalid:border-status-error',
  'disabled:cursor-not-allowed',
);

export function Checkbox({ checked: checkedProp, defaultChecked = false, onCheckedChange, label, containerClassName, className, id, 'aria-labelledby': labelledBy, ...props }: CheckboxProps) {
  const generatedId = useId();
  const boxId = id ?? generatedId;
  // An id of its own: a FormControl gives the id <item>-form-item, and the FormLabel id is <item>-form-item-label.
  const labelId = useId();
  const [internalChecked, setInternalChecked] = useState<CheckedState>(defaultChecked);
  const checked = checkedProp ?? internalChecked;
  const hasLabel = label != null && label !== false && label !== '';
  const box = (
    <CheckboxPrimitive.Root
      {...props}
      id={boxId}
      // With a label, the name has the text of a FormLabel (aria-labelledby) and the text of the own label.
      aria-labelledby={hasLabel && labelledBy ? `${labelledBy} ${labelId}` : labelledBy}
      checked={checked}
      onCheckedChange={next => {
        if (checkedProp === undefined) setInternalChecked(next);
        onCheckedChange?.(next);
      }}
      data-slot="checkbox"
      className={cn(checkboxBoxClassName, className)}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center motion-safe:animate-zoom-in data-disabled:opacity-50">
        {checked === 'indeterminate' ? <MinusIcon aria-hidden="true" className="size-3.5" /> : <CheckIcon aria-hidden="true" className="size-3.5" />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
  if (!hasLabel) return box;
  return (
    <div data-slot="checkbox-row" className={cn('inline-flex min-h-[18px] items-center gap-2.5 font-body', containerClassName)}>
      {box}
      <label
        data-slot="checkbox-label"
        id={labelId}
        htmlFor={boxId}
        className="cursor-pointer select-none body-sm text-foreground peer-disabled:cursor-not-allowed peer-disabled:text-disabled-foreground"
      >
        {label}
      </label>
    </div>
  );
}
