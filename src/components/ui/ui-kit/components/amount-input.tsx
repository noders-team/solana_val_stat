'use client';

import { useId, useState, type ChangeEvent } from 'react';
import { cn } from '../lib/utils';
import { decimalToBaseUnits, formatTokenAmount } from '../lib/format';
import { Amount } from './amount';
import { Button } from './button';
import { Input, type InputProps } from './input';

export type AmountInputProps = Omit<InputProps, 'type' | 'value' | 'defaultValue' | 'onChange' | 'inputMode' | 'endAddon' | 'max'> & {
  /** Use onValueChange. A spread of the react-hook-form field is a type error, because the field has an onChange. */
  onChange?: never;
  /** The token decimals, an integer from 0 to 1000. The input accepts no more fraction digits. When decimals changes, the application must parse the value again or reset it. */
  decimals: number;
  /** The decimal string, for example '12.5'. Never a number. */
  value?: string;
  defaultValue?: string;
  /** Called after each accepted change and after "Max". baseUnits is null for an empty value. */
  onValueChange?: (value: string, baseUnits: bigint | null) => void;
  /** The text end add-on, for example "ATOM". */
  denom?: string;
  /** The maximum: a bigint in base units, or a display string such as '12.5'. It shows the balance line. */
  max?: bigint | string;
  maxLabel?: string;
  availableLabel?: string;
  /** Classes of the root. */
  containerClassName?: string;
};

/** The formatTokenAmount rule: an integer from 0 to 1000. */
const isDecimals = (decimals: number) => Number.isInteger(decimals) && decimals >= 0 && decimals <= 1000;

/**
 * Changes a decimal string to base units with BigInt. The extra fraction digits are cut, not rounded.
 * It gives null for a text that is not a plain decimal number ('', '.', '1,5', '-1', '1e3') and for decimals that are not valid.
 */
export function amountToBaseUnits(value: string, decimals: number): bigint | null {
  if (!isDecimals(decimals) || typeof value !== 'string') return null;
  let text = value.trim();
  if (!/^\d*\.?\d*$/.test(text) || !/\d/.test(text)) return null;
  if (text.endsWith('.')) text = text.slice(0, -1);
  if (text.startsWith('.')) text = `0${text}`;
  const units = decimalToBaseUnits(text);
  if (!units) return null;
  return units.decimals <= decimals ? units.baseUnits * 10n ** BigInt(decimals - units.decimals) : units.baseUnits / 10n ** BigInt(units.decimals - decimals);
}

/** True when the fraction has more digits than decimals: the text and its base units would differ. */
const hasTooManyDigits = (text: string, decimals: number) => (text.split('.')[1] ?? '').length > decimals;

/** The maximum in base units, or null when it is not valid. */
function maxUnitsOf(max: bigint | string | undefined, decimals: number) {
  if (max === undefined) return null;
  if (typeof max === 'bigint') return max >= 0n && isDecimals(decimals) ? max : null;
  return amountToBaseUnits(max, decimals);
}

/** The plain decimal text of base units: no "," separators, and no "." when the fraction is empty. */
function plainText(units: bigint, decimals: number) {
  const parts = formatTokenAmount(units, decimals, { maxDecimals: decimals, minDecimals: 0 });
  if (!parts) return '';
  const whole = parts.whole.replace(/,/g, '');
  return parts.fraction ? `${whole}.${parts.fraction}` : whole;
}

export function AmountInput({
  decimals,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  denom,
  max,
  maxLabel = 'Max',
  availableLabel = 'Available:',
  containerClassName,
  disabled,
  readOnly,
  'aria-describedby': describedBy,
  ...props
}: AmountInputProps) {
  const availableId = useId();
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = valueProp ?? internalValue;
  const maxUnits = maxUnitsOf(max, decimals);
  const showBalance = max !== undefined;

  const commit = (text: string, baseUnits: bigint | null) => {
    if (valueProp === undefined) setInternalValue(text);
    onValueChange?.(text, baseUnits);
  };

  // A change that breaks a rule is not accepted: the text and the caret stay where they were.
  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const raw = input.value;
    const caretNow = input.selectionStart ?? raw.length;
    const keep = (text: string, caret: number) => {
      if (input.value !== text) input.value = text;
      input.setSelectionRange(caret, caret);
    };
    const refuse = () => keep(value, Math.max(0, Math.min(value.length, caretNow - (raw.length - value.length))));
    if (!isDecimals(decimals)) return refuse();
    const native = event.nativeEvent as Partial<InputEvent>;
    let text = raw;
    // Phone keyboards in some locales show only ",". A comma in a paste is a thousands separator, so it stays and fails.
    if (native.inputType === 'insertText' && native.data === ',') text = text.replace(',', '.');
    const leading = text.length - text.trimStart().length;
    text = text.trim();
    // A deletion is always accepted when the text is a decimal number, so the user can remove extra fraction digits.
    const deletion = Boolean(native.inputType?.startsWith('delete')) || text.length < value.length;
    if (!/^\d*\.?\d*$/.test(text)) return refuse();
    if (!deletion && (decimals === 0 ? text.includes('.') : (text.split('.')[1] ?? '').length > decimals)) return refuse();
    let caret = Math.max(0, caretNow - leading);
    if (text.startsWith('.')) {
      text = `0${text}`;
      caret += 1;
    }
    keep(text, Math.min(caret, text.length));
    commit(text, hasTooManyDigits(text, decimals) ? null : amountToBaseUnits(text, decimals));
  };

  const setMax = () => {
    if (maxUnits === null) return;
    commit(plainText(maxUnits, decimals), maxUnits);
  };

  const descriptions = [describedBy, showBalance && availableId].filter(Boolean).join(' ') || undefined;

  return (
    <div data-slot="amount-input" className={cn('flex min-w-0 flex-col gap-1 font-body', containerClassName)}>
      <Input
        {...props}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={change}
        disabled={disabled}
        readOnly={readOnly}
        endAddon={denom}
        aria-describedby={descriptions}
      />
      {showBalance && (
        <div data-slot="amount-input-balance" className="flex min-h-8 items-center justify-between gap-2">
          <span data-slot="amount-input-available" id={availableId} className="inline-flex min-w-0 flex-wrap items-center gap-1 caption text-muted-foreground">
            {availableLabel}{' '}
            <Amount value={maxUnits ?? ''} decimals={decimals} denom={denom} />
          </span>
          <Button
            variant="text"
            size="small"
            // A read-only field keeps its value.
            disabled={disabled || readOnly || maxUnits === null}
            // A pointer click keeps the focus in the input, so the field is not touched before the value changes.
            onMouseDown={event => event.preventDefault()}
            onClick={setMax}
          >
            {maxLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
