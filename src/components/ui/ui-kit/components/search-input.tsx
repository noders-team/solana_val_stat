'use client';

import { useCallback, useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type Ref } from 'react';
import { CloseIcon, SearchIcon } from './icons';
import { cn } from '../lib/utils';
import { Button } from './button';

export type SearchInputProps = Omit<ComponentProps<'input'>, 'type' | 'value' | 'defaultValue' | 'onChange'> & {
  /** Use onValueChange. A spread of the react-hook-form field is a type error, because the field has an onChange. */
  onChange?: never;
  value?: string;
  defaultValue?: string;
  /** Called at once on each change: typing, paste, cut, IME input, and undo. */
  onValueChange?: (value: string) => void;
  /** Called with the search value after debounceMs, at once on Enter, and with '' after a clear. */
  onSearch?: (value: string) => void;
  /** The wait after the last change. 0 calls onSearch at once. The tables use 500. */
  debounceMs?: number;
  variant?: 'default' | 'simple' | 'grey';
  /** The name of the clear button. */
  clearLabel?: string;
};

// The super-app sa-input-search: 40 px high, 1 px --Background-border, padding 0 16 0 8.
const ROOT = cn(
  'flex h-10 w-full min-w-0 items-center overflow-hidden border border-border bg-card pr-4 pl-2 font-body text-foreground transition-[border-color,background] motion-reduce:transition-none',
  '[&:not(:has(input:disabled))]:hover:border-link',
  'has-[input:focus-visible]:border-ring has-[input:focus-visible]:shadow-[0_0_12px_0_color-mix(in_oklab,var(--ring)_10%,transparent)]',
  'has-[input:disabled]:cursor-not-allowed has-[input:disabled]:bg-secondary',
  'has-[input[aria-invalid=true]]:border-status-error',
);

const VARIANTS = {
  default: 'rounded-lg',
  simple: 'rounded-md',
  grey: 'rounded-[12px] bg-neutral-200 backdrop-blur-[2px]',
} as const;

const FIELD = cn(
  'h-full min-w-0 flex-1 border-0 bg-transparent py-0 pr-4 pl-2 font-body text-sm text-foreground outline-none appearance-none',
  'placeholder:body-sm placeholder:text-foreground/50 disabled:cursor-not-allowed disabled:opacity-50',
  '[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none',
);

/** Sets a ref of any kind: the ref of the application and the ref of the part get the same element. */
function setRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) ref.current = node;
}

export function SearchInput({
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onSearch,
  debounceMs = 100,
  variant = 'default',
  clearLabel = 'Clear search',
  placeholder = 'Search',
  className,
  disabled,
  readOnly,
  onKeyDown,
  ref,
  ...props
}: SearchInputProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = valueProp ?? internalValue;
  // A disabled or read-only field keeps its value: no clear button, and Esc does nothing.
  const canClear = value !== '' && !disabled && !readOnly;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The latest onSearch: a new function in each render of the parent does not restart the wait.
  const searchRef = useRef(onSearch);
  searchRef.current = onSearch;

  useEffect(() => () => clearTimeout(timer.current), []);

  // The last text that the user typed. A controlled value that is different (a reset by the parent) cancels the wait for the old text.
  const typed = useRef(valueProp);
  useEffect(() => {
    if (valueProp !== typed.current) clearTimeout(timer.current);
    typed.current = valueProp;
  }, [valueProp]);

  const setInputRef = useCallback((node: HTMLInputElement | null) => {
    inputRef.current = node;
    setRef(ref, node);
  }, [ref]);

  const search = (next: string) => {
    clearTimeout(timer.current);
    searchRef.current?.(next);
  };

  const change = (next: string) => {
    if (valueProp === undefined) setInternalValue(next);
    onValueChange?.(next);
    typed.current = next;
    clearTimeout(timer.current);
    if (debounceMs <= 0) search(next);
    else timer.current = setTimeout(() => searchRef.current?.(next), debounceMs);
  };

  const clear = () => {
    if (valueProp === undefined) setInternalValue('');
    onValueChange?.('');
    search('');
    // The button disappears, so the focus goes to the input (also after a keyboard click).
    inputRef.current?.focus();
  };

  // The latest clear: the Esc listener below reads it, so the effect does not run again in each render.
  const escRef = useRef<() => void>(() => {});
  escRef.current = () => {
    if (canClear) clear();
  };

  // Esc clears the text and keeps a parent dialog, sheet, or popover open. Radix listens on the document in the capture phase
  // and closes the layer unless defaultPrevented is already true, so this listener is on the window in the capture phase.
  useEffect(() => {
    const input = inputRef.current;
    const win = input?.ownerDocument.defaultView;
    if (!input || !win) return;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.target !== input || event.defaultPrevented || event.isComposing) return;
      if (input.disabled || input.readOnly || input.value === '') return;
      event.preventDefault();
      escRef.current();
    };
    win.addEventListener('keydown', onEscape, { capture: true });
    return () => win.removeEventListener('keydown', onEscape, { capture: true });
  }, []);

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') search(event.currentTarget.value);
  };

  return (
    <div data-slot="search-input" data-variant={variant} className={cn(ROOT, VARIANTS[variant], className)}>
      <SearchIcon aria-hidden="true" className="size-6 shrink-0 text-foreground opacity-50" />
      <input
        {...props}
        ref={setInputRef}
        data-slot="search-input-field"
        type="search"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        onChange={event => change(event.target.value)}
        onKeyDown={keyDown}
        className={FIELD}
      />
      {canClear && (
        <Button
          variant="text"
          size="icon-normal"
          aria-label={clearLabel}
          // A pointer click keeps the focus in the input.
          onMouseDown={event => event.preventDefault()}
          onClick={clear}
          // The ring is drawn without an offset, so the overflow of the root box does not cut it.
          className="p-1 focus-visible:outline-offset-0 [&_svg]:size-6 [&_svg]:opacity-50"
        >
          <CloseIcon aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
