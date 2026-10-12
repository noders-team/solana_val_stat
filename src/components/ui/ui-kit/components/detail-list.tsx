import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/utils';

export type DetailListProps = ComponentProps<'dl'> & {
  /** responsive: vertical below 768 px, horizontal from 768 px. horizontal: always 1 row. vertical: always 1 column. */
  orientation?: 'responsive' | 'horizontal' | 'vertical';
  /** start is the super-app alignLeft. */
  valueAlign?: 'end' | 'start';
};

/** A list of label and value rows (the super-app detail rows), as dl, dt, and dd. */
export function DetailList({ orientation = 'responsive', valueAlign = 'end', className, ...props }: DetailListProps) {
  return (
    <dl
      {...props}
      data-slot="detail-list"
      data-orientation={orientation}
      data-value-align={valueAlign}
      className={cn('group/detail-list m-0 flex flex-col gap-2 font-body md:gap-4', className)}
    />
  );
}

export type DetailItemProps = Omit<ComponentProps<'div'>, 'children'> & {
  label: ReactNode;
  /** The value, for example Amount, AddressDisplay, StatusChip, or TimeAgo. */
  children?: ReactNode;
};

// The item reads data-orientation and data-value-align of the list with group variants.
const ITEM = cn(
  'flex flex-col justify-between gap-2',
  'group-data-[orientation=horizontal]/detail-list:flex-row group-data-[orientation=horizontal]/detail-list:overflow-hidden',
  'md:group-data-[orientation=responsive]/detail-list:flex-row md:group-data-[orientation=responsive]/detail-list:overflow-hidden',
  'group-data-[value-align=start]/detail-list:justify-start',
);
const LABEL = 'm-0 min-w-0 truncate body-sm text-subtle-foreground group-data-[value-align=start]/detail-list:min-w-[240px]';
// The value goes to the end only in a row with valueAlign end, so the 2 variants are stacked.
const VALUE = cn(
  'm-0 flex min-w-0 justify-start text-left body-sm-medium text-foreground',
  'group-data-[value-align=end]/detail-list:group-data-[orientation=horizontal]/detail-list:justify-end group-data-[value-align=end]/detail-list:group-data-[orientation=horizontal]/detail-list:text-right',
  'md:group-data-[value-align=end]/detail-list:group-data-[orientation=responsive]/detail-list:justify-end md:group-data-[value-align=end]/detail-list:group-data-[orientation=responsive]/detail-list:text-right',
);

export function DetailItem({ label, children, className, ...props }: DetailItemProps) {
  const empty = children == null || children === '' || children === false;
  return (
    <div {...props} data-slot="detail-item" className={cn(ITEM, className)}>
      <dt className={LABEL}>{label}</dt>
      <dd className={VALUE}>{empty ? '—' : children}</dd>
    </div>
  );
}
