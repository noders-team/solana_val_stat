'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '../lib/utils';

export type InputProps = ComponentProps<'input'> & {
  /** Content before the input: an icon, a text, or a button. A string or a number is a text add-on. */
  startAddon?: ReactNode;
  /** Content after the input, for example the denom "ATOM" or a button. */
  endAddon?: ReactNode;
  /** Classes of the field box. Only with an add-on. */
  groupClassName?: string;
};

// The super-app sa-input look: --Background-paper, 1 px --Background-border, 56 px high, 16 px radius.
// The hover shadow is 0 0 2px rgb(0 0 0 / 10%) in super-app. The kit has no fixed black, so it uses --foreground.
const INPUT = cn(
  'block min-h-14 w-full min-w-0 rounded-lg border border-border bg-card px-4 py-3 font-body body-base text-foreground transition-[border-color,box-shadow] motion-reduce:transition-none',
  'placeholder:body-sm placeholder:text-foreground/50',
  'enabled:hover:shadow-[0_0_2px_0_color-mix(in_oklab,var(--foreground)_10%,transparent)]',
  'focus-visible:border-ring focus-visible:outline-none focus-visible:shadow-[0_0_12px_0_color-mix(in_oklab,var(--ring)_10%,transparent)]',
  'aria-invalid:border-status-error',
  'disabled:cursor-not-allowed disabled:opacity-50',
);

// The field box has the look of the input. The ring shows only when the input has the focus:
// a focused add-on button shows its own Button ring, so the field never has 2 rings.
const GROUP = cn(
  'flex min-h-14 w-full min-w-0 items-stretch overflow-hidden rounded-lg border border-border bg-card font-body text-foreground transition-[border-color,box-shadow] motion-reduce:transition-none',
  '[&:not(:has([data-slot=input]:disabled))]:hover:shadow-[0_0_2px_0_color-mix(in_oklab,var(--foreground)_10%,transparent)]',
  'focus-within:border-ring',
  'has-[[data-slot=input]:focus-visible]:shadow-[0_0_12px_0_color-mix(in_oklab,var(--ring)_10%,transparent)]',
  'has-[[data-slot=input][aria-invalid=true]]:border-status-error',
  'has-[[data-slot=input]:disabled]:cursor-not-allowed has-[[data-slot=input]:disabled]:opacity-50',
);

const GROUP_INPUT = 'min-w-0 flex-1 border-0 bg-transparent px-4 py-0 font-body body-base text-foreground outline-none placeholder:body-sm placeholder:text-foreground/50 disabled:cursor-not-allowed';

const ADDON = {
  text: {
    start: 'flex shrink-0 items-center border-r border-border bg-secondary px-2.5 body-base text-muted-foreground',
    end: 'flex shrink-0 items-center border-l border-border bg-secondary px-2.5 body-base text-muted-foreground',
  },
  element: {
    start: 'flex shrink-0 items-center gap-2 pl-2.5 text-icon-muted [&>svg]:size-5 [&>svg]:shrink-0',
    end: 'flex shrink-0 items-center gap-2 pr-2.5 text-icon-muted [&>svg]:size-5 [&>svg]:shrink-0',
  },
} as const;

/** `null`, `undefined`, booleans, and `''` give no add-on. `0` is a text add-on. */
const isPresent = (node: ReactNode) => node != null && typeof node !== 'boolean' && node !== '';
const isText = (node: ReactNode) => typeof node === 'string' || typeof node === 'number';

function Addon({ node, side, id }: { node: ReactNode; side: 'start' | 'end'; id: string }) {
  const kind = isText(node) ? 'text' : 'element';
  return (
    <div data-slot="input-addon" data-kind={kind} data-side={side} id={kind === 'text' ? id : undefined} className={ADDON[kind][side]}>
      {node}
    </div>
  );
}

export function Input({ className, type = 'text', startAddon, endAddon, groupClassName, 'aria-describedby': describedBy, ...props }: InputProps) {
  const id = useId();
  const hasStart = isPresent(startAddon);
  const hasEnd = isPresent(endAddon);
  if (!hasStart && !hasEnd) {
    return <input {...props} aria-describedby={describedBy} data-slot="input" type={type} className={cn(INPUT, className)} />;
  }
  const startId = `${id}-start`;
  const endId = `${id}-end`;
  // A text add-on (for example the denom) is a part of the description, after the ids that the input gets.
  const descriptions = [describedBy, hasStart && isText(startAddon) && startId, hasEnd && isText(endAddon) && endId].filter(Boolean).join(' ') || undefined;
  return (
    <div data-slot="input-group" className={cn(GROUP, groupClassName)}>
      {hasStart && <Addon node={startAddon} side="start" id={startId} />}
      <input
        {...props}
        aria-describedby={descriptions}
        data-slot="input"
        type={type}
        className={cn(GROUP_INPUT, hasStart && !isText(startAddon) && 'pl-2', hasEnd && !isText(endAddon) && 'pr-2', className)}
      />
      {hasEnd && <Addon node={endAddon} side="end" id={endId} />}
    </div>
  );
}

export type FormFieldProps = InputProps & { label: ReactNode; description?: string; error?: string; containerClassName?: string };

export function FormField({ id, label, description, error, containerClassName, required, 'aria-describedby': describedBy, 'aria-invalid': invalid, ...props }: FormFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;
  const descriptions = [describedBy, description && descriptionId, error && errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div data-slot="field" className={cn('grid min-w-0 gap-2 font-body text-foreground', containerClassName)}>
      <label data-slot="field-label" className="subtitle-2" htmlFor={inputId}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <Input {...props} id={inputId} required={required} aria-invalid={error ? true : invalid} aria-describedby={descriptions} />
      {description && <p data-slot="field-description" className="m-0 caption text-muted-foreground" id={descriptionId}>{description}</p>}
      {error && <p data-slot="field-error" className="m-0 caption text-status-error" id={errorId} role="alert">{error}</p>}
    </div>
  );
}
