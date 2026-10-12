/**
 * Format functions for the data parts. They use fixed locales (en-US for
 * numbers, en-GB for dates) and UTC, so the text does not change with the
 * locale or the time zone of the user. No React, no imports.
 */

export type FormatNumberOptions = {
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  /** Short form with a letter: 1.5K, 2.3M (the super-app shortenNumber). */
  compact?: boolean;
  /** The smallest letter that compact uses. */
  compactFrom?: 'K' | 'M' | 'B' | 'T' | 'Q';
  locale?: string;
};

export type FormatPercentOptions = {
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  locale?: string;
};

export type FormatTokenAmountOptions = {
  /** Fraction digits that show. More digits are cut, not rounded. */
  maxDecimals?: number;
  /** Zeros are added to the fraction up to this length. */
  minDecimals?: number;
};

export type TokenAmountParts = { negative: boolean; whole: string; fraction: string; text: string };

export type FormatTimeAgoOptions = { short?: boolean };

export type FormatDateTimeOptions = { month?: 'numeric' | 'short'; comma?: boolean };

type DateInput = Date | string | number;

const COMPACT_STEPS = [
  ['Q', 1e15],
  ['T', 1e12],
  ['B', 1e9],
  ['M', 1e6],
  ['K', 1e3],
] as const;

const COMPACT_FROM = { K: 1e3, M: 1e6, B: 1e9, T: 1e12, Q: 1e15 } as const;

function fractionDigits(minimum: number, maximum: number) {
  return { minimumFractionDigits: minimum, maximumFractionDigits: Math.max(minimum, maximum) };
}

/** Intl shows "-0" for -0 and for a small negative value that rounds to 0. The kit shows "0". */
function formatSigned(format: Intl.NumberFormat, input: number) {
  const value = input + 0; // -0 + 0 is 0
  const text = format.format(value);
  return value < 0 && !/[1-9]/.test(text) ? format.format(0) : text;
}

export function formatNumber(value: number | null | undefined, options: FormatNumberOptions = {}): string {
  if (value == null || !Number.isFinite(value)) return '';
  const { compact = false, compactFrom = 'K', locale = 'en-US' } = options;
  if (compact) {
    const absolute = Math.abs(value);
    const step = COMPACT_STEPS.find(([, size]) => size <= absolute && size >= COMPACT_FROM[compactFrom]);
    if (step) return `${value < 0 ? '-' : ''}${(absolute / step[1]).toFixed(1)}${step[0]}`;
  }
  const digits = fractionDigits(options.minimumFractionDigits ?? 0, options.maximumFractionDigits ?? 3);
  return formatSigned(new Intl.NumberFormat(locale, digits), value);
}

/** The input is a ratio: 0.05 is 5%. */
export function formatPercent(ratio: number | null | undefined, options: FormatPercentOptions = {}): string {
  if (ratio == null || !Number.isFinite(ratio)) return '';
  const digits = fractionDigits(options.minimumFractionDigits ?? 0, options.maximumFractionDigits ?? 0);
  return formatSigned(new Intl.NumberFormat(options.locale ?? 'en-US', { style: 'percent', ...digits }), ratio);
}

/**
 * The largest exponent or decimals count that the token functions accept. A larger
 * value gives null: 10^1000 is far above any real token, and a limit stops an input
 * such as "1e999999999" from blocking the page or throwing in a render.
 */
const MAX_EXPONENT = 1000;

const INTEGER = /^-?\d+$/;
const isCount = (value: number) => Number.isInteger(value) && value >= 0;
const isDecimals = (value: number) => isCount(value) && value <= MAX_EXPONENT;

/** Divides an integer in base units by 10^decimals with BigInt, so there is no float loss. */
export function formatTokenAmount(baseUnits: bigint | string, decimals: number, options: FormatTokenAmountOptions = {}): TokenAmountParts | null {
  const { maxDecimals = 3, minDecimals = 0 } = options;
  if (!isDecimals(decimals) || !isCount(maxDecimals) || !isCount(minDecimals)) return null;
  let units: bigint;
  if (typeof baseUnits === 'bigint') units = baseUnits;
  else if (typeof baseUnits === 'string' && INTEGER.test(baseUnits.trim())) units = BigInt(baseUnits.trim());
  else return null;
  const absolute = units < 0n ? -units : units;
  const scale = 10n ** BigInt(decimals);
  const wholeUnits = absolute / scale;
  const cut = (absolute % scale).toString().padStart(decimals, '0').slice(0, maxDecimals).replace(/0+$/, '');
  const fraction = cut.padEnd(Math.min(minDecimals, maxDecimals), '0');
  const negative = units < 0n && (wholeUnits > 0n || /[1-9]/.test(cut));
  const whole = wholeUnits.toLocaleString('en-US');
  return { negative, whole, fraction, text: `${negative ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}` };
}

const DECIMAL = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/;

/** Changes a display number (12.3456 or '0.000123') to base units and decimals. */
export function decimalToBaseUnits(value: number | string): { baseUnits: bigint; decimals: number } | null {
  let text: string;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    text = String(value);
  } else if (typeof value === 'string') {
    text = value.trim();
  } else {
    return null;
  }
  const match = DECIMAL.exec(text);
  if (!match) return null;
  const [, sign, integer, fraction = '', exponent = '0'] = match;
  const power = Number(exponent);
  if (Math.abs(power) > MAX_EXPONENT) return null;
  let digits = integer + fraction;
  let decimals = fraction.length - power;
  if (decimals > MAX_EXPONENT) return null;
  if (decimals < 0) {
    digits += '0'.repeat(-decimals);
    decimals = 0;
  }
  return { baseUnits: BigInt(`${sign}${digits}`), decimals };
}

const UNITS = [
  ['year', 'yr', 31_536_000],
  ['month', 'mo', 2_592_000],
  ['week', 'wk', 604_800],
  ['day', 'd', 86_400],
  ['hour', 'hr', 3_600],
  ['minute', 'min', 60],
  ['second', 'sec', 1],
] as const;

function toDate(date: DateInput) {
  const value = date instanceof Date ? date : new Date(date);
  return Number.isNaN(value.getTime()) ? null : value;
}

/** The super-app timeAgo pipe: "5 minutes ago", "In 2 days", "Just now". */
export function formatTimeAgo(date: DateInput, now: Date = new Date(), options: FormatTimeAgoOptions = {}): string {
  const time = toDate(date);
  if (!time || Number.isNaN(now.getTime())) return '';
  const seconds = Math.floor((time.getTime() - now.getTime()) / 1000);
  const future = seconds > 0;
  const absolute = Math.abs(seconds);
  if (absolute < 6) return future ? 'In a few seconds' : 'Just now';
  const [long, short, size] = UNITS.find(unit => absolute >= unit[2]) ?? UNITS[UNITS.length - 1];
  const count = Math.floor(absolute / size);
  const unit = `${options.short ? short : long}${count === 1 ? '' : 's'}`;
  return future ? `In ${count} ${unit}` : `${count} ${unit} ago`;
}

/** "02/10/2026 14:05:09" in UTC. month 'short' gives "02 Oct 2026 14:05:09". */
export function formatDateTime(date: DateInput, options: FormatDateTimeOptions = {}): string {
  const time = toDate(date);
  if (!time) return '';
  const { month = 'numeric', comma = false } = options;
  const text = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    hourCycle: 'h23',
    day: '2-digit',
    month: month === 'numeric' ? '2-digit' : 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(time);
  return comma ? text : text.replace(', ', ' ');
}

/** Keeps the first head and the last tail characters, with "…" between them. */
export function shortenMiddle(value: string, head = 6, tail = 6): string {
  if (value.length <= head + tail + 1) return value;
  // slice(-0) returns the whole string, so a tail of 0 keeps no end part.
  return `${value.slice(0, head)}…${tail > 0 ? value.slice(-tail) : ''}`;
}
