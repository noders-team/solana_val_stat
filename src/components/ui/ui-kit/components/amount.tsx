import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';
import { decimalToBaseUnits, formatNumber, formatTokenAmount, type FormatTokenAmountOptions, type TokenAmountParts } from '../lib/format';

type AmountBaseProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** The denom text after the number, for example "ATOM". */
  denom?: string;
  /** Fraction digits that show. More digits are cut, not rounded. */
  maxDecimals?: number;
  /** Zeros are added to the fraction up to this length. 0 removes the ".0" of a whole number. */
  minDecimals?: number;
  hideDenom?: boolean;
  /** A value in USD. A finite number shows the USD chip. */
  usd?: number;
  /** Shows "+" or "-" before the absolute value and colors the number. */
  sign?: 'plus' | 'minus';
  size?: 'default' | 'large';
};

export type AmountProps = AmountBaseProps &
  (
    | { /** An integer in base units. */ value: string | bigint; /** The token decimals, for example 6 or 18. */ decimals: number }
    | { /** A display number, for example 12.3456 or '0.000123'. */ value: number | string; decimals?: undefined }
  );

const INFO_CHIP = 'inline-flex min-w-5 shrink-0 items-center justify-center rounded-md bg-neutral-200 p-1 caption font-medium text-muted-foreground';

const STYLES = {
  default: { whole: 'body-sm-medium', fraction: 'caption leading-[18px]', denom: 'body-sm-medium' },
  large: { whole: 'headline-3', fraction: 'headline-4', denom: 'headline-4' },
} as const;

const SIGN = {
  plus: { text: '+', color: 'text-status-success' },
  minus: { text: '-', color: 'text-status-error' },
} as const;

function toParts(value: string | bigint | number, decimals: number | undefined, options: FormatTokenAmountOptions): TokenAmountParts | null {
  // A number in base units can lose digits before it comes here, so only a string or a bigint is valid with decimals.
  if (decimals !== undefined) return typeof value === 'number' ? null : formatTokenAmount(value, decimals, options);
  const units = decimalToBaseUnits(typeof value === 'bigint' ? value.toString() : value);
  return units && formatTokenAmount(units.baseUnits, units.decimals, options);
}

/** A token amount: the whole part, a smaller fraction, the denom, and an optional USD chip (the super-app text-price). */
export function Amount({ value, decimals, denom, maxDecimals = 3, minDecimals = 1, hideDenom = false, usd, sign, size = 'default', className, ...props }: AmountProps) {
  const parts = toParts(value, decimals, { maxDecimals, minDecimals });
  const style = STYLES[size];
  const root = cn('inline-flex items-center justify-end gap-2 font-body', className);
  if (!parts) {
    return (
      <span {...props} data-slot="amount" className={root}>
        <span data-slot="amount-number" className="inline-flex items-center">
          <span data-slot="amount-whole" className={cn(style.whole, 'text-foreground')}>—</span>
        </span>
      </span>
    );
  }
  // A shown value of 0 has no sign and no status color.
  const isZero = parts.whole === '0' && !/[1-9]/.test(parts.fraction);
  const signed = sign && !isZero ? SIGN[sign] : undefined;
  const signText = signed ? signed.text : parts.negative ? '-' : '';
  const color = signed?.color;
  return (
    <span {...props} data-slot="amount" className={root}>
      <span data-slot="amount-number" className="inline-flex items-center">
        <span data-slot="amount-whole" className={cn(style.whole, 'text-foreground', color)}>
          {signText}
          {parts.whole}
          {parts.fraction ? '.' : ''}
        </span>
        {parts.fraction && <span data-slot="amount-fraction" className={cn(style.fraction, 'text-subtle-foreground', color)}>{parts.fraction}</span>}
      </span>
      {denom && !hideDenom && <span data-slot="amount-denom" className={cn(style.denom, 'text-foreground')}>{denom}</span>}
      {usd !== undefined && Number.isFinite(usd) && (
        <span data-slot="amount-usd" className={INFO_CHIP}>$ {formatNumber(usd, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
      )}
    </span>
  );
}
