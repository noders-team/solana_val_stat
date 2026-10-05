import type { ReactNode } from 'react';
import { formatPercent } from '../lib/format';
import { Badge, type BadgeProps } from './badge';

/** The 9 Badge tones. Each super-app chip color has 1 exact tone. */
export type StatusTone = 'neutral' | 'success' | 'error' | 'warning' | 'info' | 'voting' | 'abstain' | 'no' | 'veto';

export type StatusChipMap = Record<string, { tone: StatusTone; label: string }>;

export type StatusChipProps = Omit<BadgeProps, 'tone' | 'children'> & {
  /** Used when there is no map. */
  tone?: StatusTone;
  /** The text. It replaces the label from the map. */
  label?: ReactNode;
  /** The key to find in map. */
  status?: string | null;
  map?: StatusChipMap;
};

export const validatorStatusMap: StatusChipMap = {
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'error' },
  jailed: { label: 'Jailed', tone: 'error' },
  tombstoned: { label: 'Tombstoned', tone: 'error' },
  unbonding: { label: 'Unbonding', tone: 'warning' },
};

export const transactionStatusMap: StatusChipMap = {
  success: { label: 'Success', tone: 'success' },
  failed: { label: 'Failed', tone: 'error' },
  pending: { label: 'Pending', tone: 'warning' },
};

export const proposalStatusMap: StatusChipMap = {
  voting: { label: 'Voting Period', tone: 'voting' },
  deposit: { label: 'Deposit Period', tone: 'warning' },
  passed: { label: 'Passed', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'no' },
  failed: { label: 'Failed', tone: 'error' },
};

export const voteOptionMap: StatusChipMap = {
  yes: { label: 'Yes', tone: 'success' },
  no: { label: 'No', tone: 'no' },
  abstain: { label: 'Abstain', tone: 'abstain' },
  veto: { label: 'Veto', tone: 'veto' },
};

// Object.hasOwn: a status such as "constructor" must not find a built-in Object property.
function find(map: StatusChipMap, status: string) {
  if (Object.hasOwn(map, status)) return map[status];
  const lower = status.toLowerCase();
  return Object.hasOwn(map, lower) ? map[lower] : undefined;
}

/** A status chip. With map, the status value gives the tone and the label. */
export function StatusChip({ tone = 'neutral', label, status, map, ...props }: StatusChipProps) {
  if (!map) return <Badge tone={tone} {...props}>{label}</Badge>;
  if (status == null || status === '') return <Badge tone="neutral" {...props}>—</Badge>;
  const entry = find(map, status);
  if (!entry) return <Badge tone="neutral" {...props}>{label ?? status}</Badge>;
  return <Badge tone={entry.tone} {...props}>{label ?? entry.label}</Badge>;
}

export type PercentStatusChipProps = Omit<BadgeProps, 'tone' | 'children'> & {
  /** A ratio, for example the uptime 0.9512. */
  value: number | null | undefined;
};

/** A percent in a status chip: success from 90 %, warning from 40 %, else error. */
export function PercentStatusChip({ value, ...props }: PercentStatusChipProps) {
  if (value == null || !Number.isFinite(value)) return <Badge tone="neutral" {...props}>—</Badge>;
  const tone = value >= 0.9 ? 'success' : value >= 0.4 ? 'warning' : 'error';
  return <Badge tone={tone} {...props}>{formatPercent(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Badge>;
}
