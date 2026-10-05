'use client';

import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { cva } from 'class-variance-authority';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, FirstPageIcon, LastPageIcon } from './icons';
import { cn } from '../lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from './dropdown-menu';

export type PaginationItem = { type: 'page'; page: number } | { type: 'ellipsis' };

export type PaginationProps = Omit<ComponentProps<'nav'>, 'children'> & {
  /** The current page, from 1. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** The current page size. The page size control shows with onPageSizeChange. */
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
  /** Disables all controls, for example while the table loads. */
  disabled?: boolean;
  /** The aria-label of the nav. */
  label?: string;
  firstLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  lastLabel?: string;
  pageLabel?: (page: number) => string;
  pageSizeLabel?: (pageSize: number) => string;
};

// Pagination does not use Button: the Button disabled state has a fill, and no Button size is a 32 px text button with 8 px padding.
// The pager button has the super-app pager focus line: a 1 px foreground-color inset outline over the border.
const pagerButton = cva(
  'inline-flex h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border border-control bg-transparent p-2 button-sm text-button-tertiary-content transition-[background,color,border-color,box-shadow] duration-100 select-none motion-reduce:transition-none focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-foreground [&_svg]:size-5 [&_svg]:shrink-0',
  {
    variants: {
      state: {
        default: 'hover:border-transparent hover:paint-button-tertiary-hover hover:text-button-tertiary-content-hover active:border-transparent active:paint-button-tertiary-pressed',
        current: 'cursor-default bg-control',
        disabled: 'cursor-default text-disabled-foreground',
        ellipsis: 'cursor-default border-transparent text-disabled-foreground',
      },
    },
    defaultVariants: { state: 'default' },
  },
);

type PagerState = 'default' | 'current' | 'disabled' | 'ellipsis';
const buttonClass = (state: PagerState) => cn(pagerButton({ state }));

function clampPage(page: number, pageCount: number) {
  return Number.isFinite(page) ? Math.min(Math.max(Math.round(page), 1), pageCount) : 1;
}

/**
 * The super-app page set: the pages next to the current page, an ellipsis when at least 1 page is hidden, and the last page.
 * pageCount is rounded down, and page is rounded and clamped to 1 through pageCount.
 */
export function getPaginationItems(page: number, pageCount: number): PaginationItem[] {
  const total = Number.isFinite(pageCount) ? Math.floor(pageCount) : 0;
  if (total < 1) return [];
  const current = clampPage(page, total);
  const items: PaginationItem[] = [];
  if (current > 1) items.push({ type: 'page', page: current - 1 });
  items.push({ type: 'page', page: current });
  if (current + 1 < total) items.push({ type: 'page', page: current + 1 });
  if (current + 2 < total) items.push({ type: 'ellipsis' });
  if (!items.some(item => item.type === 'page' && item.page === total)) items.push({ type: 'page', page: total });
  return items;
}

type PagerButtonProps = { label: string; current?: boolean; disabled: boolean; onActivate?: () => void; children: ReactNode };

function PagerButton({ label, current = false, disabled, onActivate, children }: PagerButtonProps) {
  // The current page keeps its look while disabled.
  const state: PagerState = current ? 'current' : disabled ? 'disabled' : 'default';
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={current ? 'page' : undefined}
      // aria-disabled, not disabled: the focus stays on the button when it becomes disabled.
      aria-disabled={disabled || undefined}
      className={buttonClass(state)}
      onClick={current || disabled ? undefined : onActivate}
    >
      {children}
    </button>
  );
}

/** The super-app pager: first, previous, the page set, next, and last, with an optional page size menu. */
export function Pagination({
  page,
  pageCount,
  onPageChange,
  pageSize,
  pageSizeOptions = [10, 25, 50, 100],
  onPageSizeChange,
  disabled = false,
  label = 'Pagination',
  firstLabel = 'First page',
  previousLabel = 'Previous page',
  nextLabel = 'Next page',
  lastLabel = 'Last page',
  pageLabel = value => `Page ${value}`,
  pageSizeLabel = size => `${size} rows per page`,
  className,
  ...props
}: PaginationProps) {
  const [open, setOpen] = useState(false);
  // A load closes the menu, and the menu does not open by itself after the load.
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const total = Number.isFinite(pageCount) ? Math.floor(pageCount) : 0;
  if (total < 1) return null;
  const current = clampPage(page, total);
  const showPageSize = pageSize !== undefined && onPageSizeChange !== undefined && pageSizeOptions.length > 0;
  const go = (target: number) => () => onPageChange(target);

  return (
    <nav {...props} data-slot="pagination" aria-label={label} className={cn('flex w-full items-center justify-between font-body', !showPageSize && 'justify-end', className)}>
      {showPageSize && (
        <div className="hidden min-[33.125rem]:flex">
          <DropdownMenu open={open && !disabled} onOpenChange={next => setOpen(next && !disabled)}>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label={pageSizeLabel(pageSize)} aria-disabled={disabled || undefined} className={buttonClass(disabled ? 'disabled' : 'default')}>
                {pageSize}
                <ChevronDownIcon aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={8} className="min-w-(--radix-dropdown-menu-trigger-width)">
              <DropdownMenuRadioGroup
                value={String(pageSize)}
                onValueChange={value => {
                  const next = Number(value);
                  // The super-app current option is not clickable.
                  if (next !== pageSize) onPageSizeChange(next);
                }}
              >
                {pageSizeOptions.map(option => (
                  <DropdownMenuRadioItem key={option} value={String(option)}>
                    {option}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {/* Safari removes the list role from a list with list-style: none, so the role is explicit. */}
      <ul role="list" className="m-0 flex list-none flex-wrap items-center gap-1 p-0">
        <li key="first">
          <PagerButton label={firstLabel} disabled={disabled || current === 1} onActivate={go(1)}>
            <FirstPageIcon aria-hidden="true" />
          </PagerButton>
        </li>
        <li key="previous">
          <PagerButton label={previousLabel} disabled={disabled || current === 1} onActivate={go(current - 1)}>
            <ChevronLeftIcon aria-hidden="true" />
          </PagerButton>
        </li>
        {getPaginationItems(current, total).map(item =>
          item.type === 'ellipsis' ? (
            <li key="ellipsis">
              <span aria-hidden="true" className={buttonClass('ellipsis')}>
                …
              </span>
            </li>
          ) : (
            <li key={item.page}>
              {/* A click on the current page does nothing. */}
              <PagerButton label={pageLabel(item.page)} current={item.page === current} disabled={disabled} onActivate={go(item.page)}>
                {item.page}
              </PagerButton>
            </li>
          ),
        )}
        <li key="next">
          <PagerButton label={nextLabel} disabled={disabled || current === total} onActivate={go(current + 1)}>
            <ChevronRightIcon aria-hidden="true" />
          </PagerButton>
        </li>
        <li key="last">
          <PagerButton label={lastLabel} disabled={disabled || current === total} onActivate={go(total)}>
            <LastPageIcon aria-hidden="true" />
          </PagerButton>
        </li>
      </ul>
    </nav>
  );
}
