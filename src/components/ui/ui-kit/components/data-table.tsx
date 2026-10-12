'use client';

import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import {
  flexRender,
  functionalUpdate,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type Header,
  type PaginationState,
  type Row,
  type RowData,
  type SortingState,
  type Updater,
} from '@tanstack/react-table';
import { cn } from '../lib/utils';
import { DetailItem, DetailList } from './detail-list';
import { EmptyState } from './feedback-state';
import { Skeleton } from './skeleton';

// The kit column options. The type parameter names and constraints are the same as in the TanStack declaration.
declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Horizontal alignment of the header and the cells. Default 'left'. */
    align?: 'left' | 'center' | 'right';
    /** The column does not show in the table below this breakpoint. The cards ignore it. */
    hideBelow?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    /** A fixed width in px. */
    width?: number;
    /** The minimum width in px of a column with no width. */
    minWidth?: number;
    /** Text after the title in the header. */
    subtitle?: ReactNode;
    /** Icon before the title in the header. */
    icon?: ReactNode;
    /** Removes the divider at the end of the header cell. */
    hideDivider?: boolean;
    /** The default card has no line for this column. */
    hideInCard?: boolean;
    /** The placeholder of the cell while loading. */
    skeleton?: ReactNode;
    headerClassName?: string;
    cellClassName?: string;
  }
}

export type DataTableProps<TData> = {
  /** `any`: the column helper gives each column its own value type. */
  columns: ColumnDef<TData, any>[];
  /** Keep the same array reference between renders, for example with useMemo. */
  data: TData[];
  /** The row id and the React key. Default: the index in data. */
  getRowId?: (row: TData, index: number) => string;
  /** A visually hidden caption of the table. */
  caption?: string;
  /** Shows skeleton rows in place of the rows. */
  loading?: boolean;
  skeletonRows?: number;
  /** Shows in place of the table when data is empty and loading is false. */
  empty?: ReactNode;
  /** Makes each row clickable. */
  onRowClick?: (row: TData) => void;
  /** The sorting state (controlled). */
  sorting?: SortingState;
  /** The first sorting state (uncontrolled). */
  defaultSorting?: SortingState;
  /** Called with the new state after a header click. A useState setter works. */
  onSortingChange?: (sorting: SortingState) => void;
  /** Remote sorting: DataTable does not sort data. */
  manualSorting?: boolean;
  /** Client paging: DataTable shows only the rows of this page. */
  pagination?: PaginationState;
  onPaginationChange?: (pagination: PaginationState) => void;
  /** Below this breakpoint the cards show in place of the table. false: no cards. */
  cardsBelow?: 'md' | 'lg' | 'xl' | false;
  /** Replaces the default card. */
  renderCard?: (row: TData) => ReactNode;
  /** The header row stays visible below the sticky TopBar while the page scrolls past the table. Default false. */
  stickyHeader?: boolean;
  /** The top edge for the header row, in px from the top of the window. Default: the bottom edge of the TopBar ([data-slot="top-bar"]), or 0 when there is no TopBar. */
  stickyHeaderOffset?: number;
  className?: string;
};

type Align = 'left' | 'center' | 'right';
type Breakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const JUSTIFY: Record<Align, string> = { left: 'justify-start', center: 'justify-center', right: 'justify-end' };
const TEXT_ALIGN: Record<Align, string> = { left: 'text-left', center: 'text-center', right: 'text-right' };
const HIDE_BELOW: Record<Breakpoint, string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell',
  '2xl': 'hidden 2xl:table-cell',
};

// The kit has no preflight, so the header cell, the body cell, and the sort button reset the browser styles here.
const HEAD = 'relative h-14 border-b border-neutral-200 bg-card p-0 text-left align-middle body-default transition-colors motion-reduce:transition-none';
const CELL = 'h-14 overflow-hidden text-ellipsis whitespace-nowrap border-b border-neutral-200 px-4 py-0 align-middle';
const SORT_BUTTON = cn(
  'group/sort m-0 flex min-w-0 flex-1 cursor-pointer items-center border-0 bg-transparent p-0 text-left [color:inherit] [font:inherit]',
  // The button has no position, so the after box covers the whole th: the whole cell is the click area and shows the focus ring.
  'after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring',
);
const CLICKABLE_ROW = 'cursor-pointer hover:bg-row-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';
// A DataTableCard has a border, so it shows the focus of its item as the super-app button focus line: a 2 px foreground-color inset outline
// on the card, and the item has no outline around it. A custom card with no DataTableCard keeps the ring of the item.
const CLICKABLE_CARD = cn(
  'cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  '[&:has(>[data-slot=data-table-card]):focus-visible]:outline-none',
  '[&:focus-visible>[data-slot=data-table-card]]:outline-2 [&:focus-visible>[data-slot=data-table-card]]:-outline-offset-2 [&:focus-visible>[data-slot=data-table-card]]:outline-foreground',
);
const CARD_DETAILS = 'gap-2 opacity-80 md:gap-2';
// CSS shows the table or the cards. No JavaScript reads the screen width, so a server render gives the same HTML.
const SCROLL_BOX = { md: 'hidden md:block', lg: 'hidden lg:block', xl: 'hidden xl:block' } as const;
const CARD_LIST = { md: 'md:hidden', lg: 'lg:hidden', xl: 'xl:hidden' } as const;

// A click in one of these elements keeps its own action and does not activate the row.
const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"]';

/** The default sort function (the super-app sortTable). The result is for ascending order. */
export function compareTableValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  const aEmpty = a == null;
  const bEmpty = b == null;
  if (aEmpty || bEmpty) return aEmpty && bEmpty ? 0 : aEmpty ? -1 : 1;
  if (a instanceof Date && b instanceof Date) {
    const difference = a.getTime() - b.getTime();
    return Number.isNaN(difference) ? 0 : difference;
  }
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'bigint' && typeof b === 'bigint') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'boolean' && typeof b === 'boolean') return a ? -1 : 1;
  const textA = String(a);
  const textB = String(b);
  // BigInt keeps the order of base units above Number.MAX_SAFE_INTEGER.
  if (/^-?\d+$/.test(textA) && /^-?\d+$/.test(textB)) {
    const bigA = BigInt(textA);
    const bigB = BigInt(textB);
    return bigA < bigB ? -1 : bigA > bigB ? 1 : 0;
  }
  if (textA.trim() !== '' && textB.trim() !== '' && !Number.isNaN(Number(textA)) && !Number.isNaN(Number(textB))) return Number(textA) - Number(textB);
  return textA.localeCompare(textB, 'en-US');
}

function cellText(value: unknown) {
  return value == null || value === '' ? '—' : String(value);
}

/** Row activation of a row or a card: a click, and Enter or Space on the focused element. */
function activation<TData>(original: TData, onRowClick?: (row: TData) => void) {
  if (!onRowClick) return {};
  return {
    tabIndex: 0,
    onClick: (event: MouseEvent<HTMLElement>) => {
      const target = event.target as Element;
      // React also sends the clicks of a portal (a menu or a tooltip of a cell) to the row. Only a click in the row counts.
      if (!event.currentTarget.contains(target)) return;
      const interactive = target.closest(INTERACTIVE);
      if (interactive && event.currentTarget.contains(interactive)) return;
      onRowClick(original);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      // Space scrolls the page by default.
      if (event.key === ' ') event.preventDefault();
      onRowClick(original);
    },
  };
}

/** W + N × M: the fixed widths, and the largest minWidth for each flexible column. Columns with hideBelow do not count. */
function tableMinWidth<TData>(columns: Column<TData, unknown>[]) {
  let fixed = 0;
  let flexible = 0;
  let minimum = 0;
  for (const column of columns) {
    const meta = column.columnDef.meta;
    if (meta?.hideBelow) continue;
    if (meta?.width != null) fixed += meta.width;
    else {
      flexible += 1;
      minimum = Math.max(minimum, meta?.minWidth ?? 0);
    }
  }
  return fixed + flexible * minimum;
}

export type DataTableCardProps = ComponentProps<'div'>;

/** The super-app table card: 8 px radius, a Neutral-300 border, and 12 px padding (16 px from 368 px). */
export function DataTableCard({ className, ...props }: DataTableCardProps) {
  return (
    <div
      {...props}
      data-slot="data-table-card"
      className={cn(
        'flex flex-col gap-1.5 rounded-md border border-neutral-300 bg-card p-3 transition-colors motion-reduce:transition-none min-[23rem]:p-4 in-data-clickable:hover:bg-row-hover',
        className,
      )}
    />
  );
}

export type DataTableCardHeaderProps = Omit<ComponentProps<'div'>, 'title'> & {
  title: ReactNode;
  /** A 24 px icon before the title. */
  icon?: ReactNode;
  /** Chips at the end, for example a StatusChip. */
  chips?: ReactNode;
};

/** The title row of a table card, with an icon, chips, and a divider below it. */
export function DataTableCardHeader({ title, icon, chips, className, ...props }: DataTableCardHeaderProps) {
  return (
    <div {...props} data-slot="data-table-card-header" className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-center justify-between gap-2 overflow-hidden">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {icon != null && <span aria-hidden="true" className="inline-flex shrink-0 opacity-50 [&_svg]:size-6">{icon}</span>}
          <div className="w-full min-w-0">{title}</div>
        </div>
        {chips != null && <div className="flex shrink-0 items-center justify-end gap-1">{chips}</div>}
      </div>
      <div aria-hidden="true" className="h-px w-full bg-neutral-200" />
    </div>
  );
}

function DefaultCard<TData>({ row, headers }: { row: Row<TData>; headers: Header<TData, unknown>[] }) {
  const cells = new Map(row.getVisibleCells().map(cell => [cell.column.id, cell]));
  return (
    <DataTableCard>
      <DetailList orientation="horizontal" className={CARD_DETAILS}>
        {headers
          .filter(header => !header.column.columnDef.meta?.hideInCard)
          .map(header => {
            const cell = cells.get(header.column.id)!;
            return (
              <DetailItem key={header.id} label={flexRender(header.column.columnDef.header, header.getContext())}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </DetailItem>
            );
          })}
      </DetailList>
    </DataTableCard>
  );
}

function SkeletonCard<TData>({ headers }: { headers: Header<TData, unknown>[] }) {
  return (
    <DataTableCard>
      <DetailList orientation="horizontal" className={CARD_DETAILS}>
        {headers
          .filter(header => !header.column.columnDef.meta?.hideInCard)
          .map(header => (
            <DetailItem key={header.id} label={flexRender(header.column.columnDef.header, header.getContext())}>
              {header.column.columnDef.meta?.skeleton ?? <Skeleton height={24} width={96} />}
            </DetailItem>
          ))}
      </DetailList>
    </DataTableCard>
  );
}

function SortIcon({ direction }: { direction: false | 'asc' | 'desc' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="mr-4 shrink-0 motion-safe:animate-zoom-in">
      <path d="M4 9L8 15L12 9H4Z" className={direction === 'desc' ? 'fill-primary' : 'fill-control-secondary'} />
      <path d="M4 7L8 1L12 7H4Z" className={direction === 'asc' ? 'fill-primary' : 'fill-control-secondary'} />
    </svg>
  );
}

function HeaderCell<TData>({ header, last, loading }: { header: Header<TData, unknown>; last: boolean; loading: boolean }) {
  const { column } = header;
  const meta = column.columnDef.meta;
  const align = meta?.align ?? 'left';
  const sortable = column.getCanSort();
  // A sorting state that names a column that is not sortable does not mark it.
  const sorted = sortable ? column.getIsSorted() : false;
  const active = sortable && !loading;
  const title = (
    <span className={cn('flex min-w-0 flex-1 items-center gap-1 pr-4', JUSTIFY[align])}>
      {meta?.icon != null && <span aria-hidden="true" className="inline-flex shrink-0 text-icon-muted [&_svg]:size-[18px]">{meta.icon}</span>}
      <span className={cn('truncate table-header text-subtle-foreground select-none', active && 'group-hover/sort:text-foreground', sorted && !loading && 'text-foreground')}>
        {flexRender(column.columnDef.header, header.getContext())}
      </span>
      {/* The super-app subtitle sets only a 12 px size, so it keeps the 20 px line of the header. */}
      {meta?.subtitle != null && <span className="shrink-0 caption leading-5 opacity-60">{meta.subtitle}</span>}
    </span>
  );
  return (
    <th
      scope="col"
      data-slot="data-table-head"
      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
      style={meta?.width != null ? { width: meta.width } : undefined}
      className={cn(HEAD, active && 'has-[button:hover]:bg-row-hover', meta?.hideBelow && HIDE_BELOW[meta.hideBelow], meta?.headerClassName)}
    >
      <div className="flex items-center py-4 pl-4">
        {sortable ? (
          // aria-disabled keeps the tab stop while loading, so the focus stays on the button during a remote sort.
          <button
            type="button"
            aria-disabled={loading || undefined}
            className={cn(SORT_BUTTON, loading && 'cursor-default')}
            onClick={() => {
              if (!loading) column.toggleSorting();
            }}
          >
            {title}
            <SortIcon direction={sorted} />
          </button>
        ) : (
          title
        )}
        {!last && !meta?.hideDivider && <span aria-hidden="true" className="h-5 w-px shrink-0 bg-divider" />}
      </div>
    </th>
  );
}

/**
 * Moves the thead down with a transform, so that it stays below the TopBar while the window scrolls past the table.
 * position: sticky does not work, because the table is in a box with overflow-x: auto (a scroll container).
 */
function useStickyHeader(enabled: boolean, offset: number | undefined, tableRef: RefObject<HTMLTableElement | null>, headRef: RefObject<HTMLTableSectionElement | null>) {
  useEffect(() => {
    const table = tableRef.current;
    const head = headRef.current;
    if (!enabled || !table || !head) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const topBar = document.querySelector('[data-slot="top-bar"]');
      const top = offset ?? (topBar ? Math.max(0, topBar.getBoundingClientRect().bottom) : 0);
      const box = table.getBoundingClientRect();
      const shift = Math.min(Math.max(0, top - box.top), Math.max(0, box.height - head.offsetHeight));
      head.style.transform = shift > 0 ? `translateY(${shift}px)` : '';
      head.toggleAttribute('data-stuck', shift > 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(table);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
      head.style.transform = '';
      head.removeAttribute('data-stuck');
    };
  }, [enabled, offset, tableRef, headRef]);
}

/**
 * The super-app table on TanStack Table v8: sorting, clickable rows, skeleton rows, and an empty state.
 * Columns are TanStack ColumnDef objects with the kit options in meta.
 */
export function DataTable<TData>({
  columns,
  data,
  getRowId,
  caption,
  loading = false,
  skeletonRows = 10,
  empty,
  onRowClick,
  sorting: sortingProp,
  defaultSorting,
  onSortingChange,
  manualSorting = false,
  pagination,
  onPaginationChange,
  cardsBelow = 'xl',
  renderCard,
  stickyHeader = false,
  stickyHeaderOffset,
  className,
}: DataTableProps<TData>) {
  'use no memo';
  // The React Compiler must not memoize this component: the TanStack v8 table object keeps its reference when its state changes.
  const [innerSorting, setInnerSorting] = useState<SortingState>(() => defaultSorting ?? []);
  const sorting = sortingProp ?? innerSorting;

  const handleSortingChange = (updater: Updater<SortingState>) => {
    const next = functionalUpdate(updater, sorting);
    if (sortingProp === undefined) setInnerSorting(next);
    onSortingChange?.(next);
    if (pagination && pagination.pageIndex !== 0) onPaginationChange?.({ ...pagination, pageIndex: 0 });
  };

  const table = useReactTable({
    columns,
    data,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: manualSorting ? undefined : getSortedRowModel(),
    getPaginationRowModel: pagination ? getPaginationRowModel() : undefined,
    manualSorting,
    // Without pagination, data is already 1 page (server paging).
    manualPagination: !pagination,
    state: pagination ? { sorting, pagination } : { sorting },
    onSortingChange: handleSortingChange,
    enableSortingRemoval: false,
    enableMultiSort: false,
    // TanStack sorts a number column descending first by default. The super-app sorts ascending first.
    sortDescFirst: false,
    // A new data array (a live update) does not move the table to page 1.
    autoResetPageIndex: false,
    defaultColumn: {
      enableSorting: false,
      sortingFn: (rowA, rowB, id) => compareTableValues(rowA.getValue(id), rowB.getValue(id)),
      // compareTableValues places the empty values.
      sortUndefined: false,
      cell: ({ getValue }) => cellText(getValue()),
    },
  });

  // A page after the last page (for example after data becomes shorter) moves to the last page. Not while loading, because the data may be empty then.
  const pageIndex = pagination?.pageIndex;
  const pageSize = pagination?.pageSize;
  useEffect(() => {
    if (loading || pageIndex === undefined || pageSize === undefined) return;
    const last = Math.max(0, Math.ceil(data.length / pageSize) - 1);
    if (pageIndex > last) onPaginationChange?.({ pageIndex: last, pageSize });
  }, [loading, pageIndex, pageSize, data.length, onPaginationChange]);

  const tableRef = useRef<HTMLTableElement>(null);
  const headRef = useRef<HTMLTableSectionElement>(null);
  const showsTable = data.length > 0 || loading;
  useStickyHeader(stickyHeader && showsTable, stickyHeaderOffset, tableRef, headRef);

  // The cells have the super-app default text (no mixin in the table cells).
  const root = cn('w-full min-w-0 body-default text-foreground', className);
  if (!showsTable) {
    return (
      <div data-slot="data-table" className={root}>
        <div data-slot="data-table-empty">{empty ?? <EmptyState title="No data" />}</div>
      </div>
    );
  }

  const headers = table.getLeafHeaders();
  const leafColumns = headers.map(header => header.column);
  const minWidth = tableMinWidth(leafColumns);
  const cellClass = (column: Column<TData, unknown>) => {
    const meta = column.columnDef.meta;
    return cn(
      CELL,
      TEXT_ALIGN[meta?.align ?? 'left'],
      meta?.hideBelow && HIDE_BELOW[meta.hideBelow],
      // The super-app sorted column: the default text at 500.
      !loading && column.getCanSort() && column.getIsSorted() && 'bg-foreground/[1.5%] subtitle-2',
      meta?.cellClassName,
    );
  };

  return (
    <div data-slot="data-table" className={root}>
      <div data-slot="data-table-scroll" className={cn('w-full overflow-x-auto', cardsBelow && SCROLL_BOX[cardsBelow])}>
        <table ref={tableRef} aria-busy={loading || undefined} className="w-full table-fixed border-separate border-spacing-0" style={minWidth > 0 ? { minWidth } : undefined}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead ref={headRef} className={stickyHeader ? 'relative z-[1]' : undefined}>
            <tr>
              {headers.map((header, index) => (
                <HeaderCell key={header.id} header={header} last={index === headers.length - 1} loading={loading} />
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: skeletonRows }, (_, index) => (
                  <tr key={`skeleton-${index}`} data-slot="data-table-row" className="bg-card">
                    {leafColumns.map(column => (
                      <td key={column.id} data-slot="data-table-cell" className={cellClass(column)}>
                        {column.columnDef.meta?.skeleton ?? <Skeleton height={24} />}
                      </td>
                    ))}
                  </tr>
                ))
              : table.getRowModel().rows.map(row => (
                  <tr
                    key={row.id}
                    data-slot="data-table-row"
                    className={cn('bg-card transition-colors motion-reduce:transition-none', onRowClick && CLICKABLE_ROW)}
                    {...activation(row.original, onRowClick)}
                  >
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} data-slot="data-table-cell" className={cellClass(cell.column)}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {cardsBelow && (
        // Safari removes the list role from a list with list-style: none, so the role is explicit.
        <ul
          role="list"
          data-slot="data-table-cards"
          aria-label={caption}
          aria-busy={loading || undefined}
          className={cn('m-0 flex list-none flex-col gap-4 p-0', CARD_LIST[cardsBelow])}
        >
          {loading
            ? Array.from({ length: skeletonRows }, (_, index) => (
                <li key={`skeleton-${index}`} data-slot="data-table-card-item">
                  <SkeletonCard headers={headers} />
                </li>
              ))
            : table.getRowModel().rows.map(row => (
                <li
                  key={row.id}
                  data-slot="data-table-card-item"
                  data-clickable={onRowClick ? '' : undefined}
                  className={onRowClick ? CLICKABLE_CARD : undefined}
                  {...activation(row.original, onRowClick)}
                >
                  {renderCard ? renderCard(row.original) : <DefaultCard row={row} headers={headers} />}
                </li>
              ))}
        </ul>
      )}
    </div>
  );
}
