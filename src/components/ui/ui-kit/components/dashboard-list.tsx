'use client';

import { Children, useId, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { cn } from '../lib/utils';
import { Button } from './button';
import { EmptyState } from './feedback-state';
import { ChevronRightIcon } from './icons';
import { Skeleton } from './skeleton';

export type DashboardListProps = Omit<ComponentProps<'section'>, 'title'> & {
  /** The list title. */
  title: ReactNode;
  /** The heading element of the title. Default 2. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The "View all" link. */
  viewAllHref?: string;
  /** Makes "View all" a router link: return 1 element with content as its children. */
  renderViewAll?: (content: ReactNode) => ReactElement;
  /** The "View all" text. */
  viewAllLabel?: string;
  /** Shows loadingRows placeholder items. */
  loading?: boolean;
  loadingRows?: number;
  /** The title of the empty state. */
  emptyLabel?: string;
  /** DashboardListItem elements. */
  children?: ReactNode;
};

export type DashboardListItemProps = Omit<ComponentProps<'li'>, 'title'> & {
  /** The 48 px circle at the start, from 768 px: an icon or an Avatar. */
  media?: ReactNode;
  /** The main text in the link color. Give a link for a page. */
  title?: ReactNode;
  /** A chip after the title. */
  tag?: ReactNode;
  /** The second line. */
  summary?: ReactNode;
  /** The text at the end, for example an amount. */
  value?: ReactNode;
  /** The small text below the value, for example a time. */
  caption?: ReactNode;
  /** Skeletons in place of the content. */
  loading?: boolean;
};

const HEADINGS = { 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' } as const;
const LIST = 'm-0 flex list-none flex-col p-0';
// The super-app title is Buttons-text-base in --Text-link. The kit has no CSS reset, so a link in the title gets the color and the focus ring here.
const TITLE = cn(
  'flex min-w-0 items-center gap-2 button-md text-link',
  '[&_a]:rounded-sm [&_a]:text-link [&_a]:no-underline [&_a:hover]:underline [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-ring',
);

/** A row of the super-app dashboard list: the media, the title with a tag, the summary, and the value with a caption at the end. */
export function DashboardListItem({ media, title, tag, summary, value, caption, loading = false, className, ...props }: DashboardListItemProps) {
  return (
    <li
      {...props}
      data-slot="dashboard-list-item"
      className={cn('flex min-h-[76px] min-w-0 flex-col gap-2 border-b border-neutral-200 py-3 last:border-b-0 md:flex-row md:items-center md:justify-between', className)}
    >
      <div className="flex min-w-0 flex-1 items-start gap-4">
        {(media != null || loading) && (
          <div data-slot="dashboard-list-item-media" className="hidden size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-300 text-neutral-300 md:flex [&>svg]:size-8">
            {loading ? <Skeleton shape="circle" width={48} height={48} /> : media}
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div data-slot="dashboard-list-item-title" className={TITLE}>
            {loading ? (
              <Skeleton width="20%" height={24} />
            ) : (
              <>
                <span className="-m-1 min-w-0 truncate p-1">{title}</span>
                {tag != null && (
                  <span data-slot="dashboard-list-item-tag" className="shrink-0 truncate rounded-sm bg-neutral-200 px-2 py-1 text-xs leading-4 font-medium text-muted-foreground">
                    {tag}
                  </span>
                )}
              </>
            )}
          </div>
          {(summary != null || loading) && (
            <div data-slot="dashboard-list-item-summary" className="flex min-w-0 items-center gap-2 body-sm text-subtle-foreground">
              {loading ? <Skeleton width="50%" height={16} /> : summary}
            </div>
          )}
        </div>
      </div>
      {(value != null || caption != null || loading) && (
        <div data-slot="dashboard-list-item-end" className="flex min-w-[74px] shrink-0 items-center justify-between gap-2 md:flex-col md:items-end md:justify-center md:gap-0">
          {loading ? (
            <>
              <Skeleton width={64} height={24} />
              <Skeleton width={48} height={16} />
            </>
          ) : (
            <>
              {value != null && <span data-slot="dashboard-list-item-value" className="body-sm text-foreground">{value}</span>}
              {caption != null && <span data-slot="dashboard-list-item-caption" className="caption text-subtle-foreground">{caption}</span>}
            </>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * The super-app dashboard list: a title, a "View all" link, and short rows. The list is as high as its rows:
 * the super-app 472 px box with a fade hides rows that a keyboard or a screen reader still reaches.
 */
export function DashboardList({
  title,
  headingLevel = 2,
  viewAllHref,
  renderViewAll,
  viewAllLabel = 'View all',
  loading = false,
  loadingRows = 6,
  emptyLabel = 'No data',
  children,
  className,
  ...props
}: DashboardListProps) {
  const titleId = useId();
  const Heading = HEADINGS[headingLevel];
  const content = (
    <>
      {viewAllLabel}
      <ChevronRightIcon aria-hidden="true" />
    </>
  );
  const viewAll = renderViewAll ? renderViewAll(content) : viewAllHref != null ? <a href={viewAllHref}>{content}</a> : null;
  const hasItems = Children.toArray(children).length > 0;
  return (
    <section
      {...props}
      data-slot="dashboard-list"
      aria-labelledby={titleId}
      className={cn('flex min-w-0 flex-col rounded-lg bg-card px-6 pt-2 pb-2 font-body text-foreground', className)}
    >
      <div data-slot="dashboard-list-header" className="flex items-center justify-between gap-4 border-b border-neutral-200 py-3">
        <Heading id={titleId} className="m-0 headline-4 text-foreground">{title}</Heading>
        {viewAll && (
          <Button asChild variant="text" size="small" data-end-icon="">
            {viewAll}
          </Button>
        )}
      </div>
      {loading ? (
        <ul role="list" data-slot="dashboard-list-items" aria-busy="true" className={LIST}>
          {Array.from({ length: loadingRows }, (_, index) => <DashboardListItem key={index} loading />)}
        </ul>
      ) : hasItems ? (
        <ul role="list" data-slot="dashboard-list-items" className={LIST}>{children}</ul>
      ) : (
        <EmptyState title={emptyLabel} />
      )}
    </section>
  );
}
