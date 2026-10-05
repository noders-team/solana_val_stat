import type { ComponentProps, MouseEvent, ReactNode } from 'react';
import { ArrowLeftIcon } from './icons';
import { cn } from '../lib/utils';
import { Skeleton } from './skeleton';

export type PageHeaderProps = Omit<ComponentProps<'div'>, 'title'> & {
  title: ReactNode;
  /** The text below the title. */
  description?: ReactNode;
  /** A Breadcrumb. */
  breadcrumbs?: ReactNode;
  /** Makes the back button a link to this target. */
  backHref?: string;
  /** The click handler of the back button. A router link calls event.preventDefault() and goes to the route. */
  onBack?: (event: MouseEvent<HTMLElement>) => void;
  backLabel?: string;
  /** Content at the end of the title row, for example a status chip or a date. */
  titleEnd?: ReactNode;
  /** Content at the end of the title row after titleEnd, for example buttons. */
  actions?: ReactNode;
  /** A row below the description, for example chips. */
  pills?: ReactNode;
  /** Shows Skeleton lines in place of the title and the description. */
  loading?: boolean;
  /** The heading element of the title, h1 to h6. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** default: the sa-detail-page values. explorer: the sa-explorer-detail-page values. */
  variant?: 'default' | 'explorer';
};

const HEADINGS = { 1: 'h1', 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' } as const;
const TITLE = { default: 'headline-1', explorer: 'headline-2' } as const;
// The bottom padding is the super-app space between the header and the page content.
const ROOT = { default: 'pb-8 md:pb-10', explorer: 'gap-4 pb-4 lg:gap-6 lg:pb-6' } as const;
const BREADCRUMBS = { default: 'mb-4 xl:mb-6', explorer: '' } as const;
// The kit has no preflight: a button has a border, a fill, and the system font, and a link has an underline.
// The focus is the super-app button focus line on the bordered icon box (a 2 px foreground-color inset outline), so the control has no outline around it.
const BACK =
  'group/back inline-flex h-10 min-w-[182px] max-w-full cursor-pointer items-center justify-start gap-4 border-0 bg-transparent p-0 text-left body-sm text-foreground no-underline focus-visible:outline-none';

function BackContent({ label }: { label: string }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-neutral-300 transition-[color,background,border-color,box-shadow] motion-reduce:transition-none group-hover/back:paint-button-secondary-hover group-focus-visible/back:outline-2 group-focus-visible/back:-outline-offset-2 group-focus-visible/back:outline-foreground [&_svg]:size-5"
      >
        <ArrowLeftIcon />
      </span>
      <span className="min-w-0 truncate">{label}</span>
    </>
  );
}

/** The super-app detail page header: breadcrumbs, a back button, the title row, the description, and the pills. */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  backHref,
  onBack,
  backLabel = 'Back',
  titleEnd,
  actions,
  pills,
  loading = false,
  headingLevel = 1,
  variant = 'default',
  className,
  ...props
}: PageHeaderProps) {
  const Heading = HEADINGS[headingLevel];
  const back =
    backHref != null ? (
      <a href={backHref} onClick={onBack} className={BACK}><BackContent label={backLabel} /></a>
    ) : onBack ? (
      <button type="button" onClick={onBack} className={BACK}><BackContent label={backLabel} /></button>
    ) : null;
  const hasDescription = description != null;
  const hasEnd = titleEnd != null || actions != null;
  return (
    <div
      {...props}
      data-slot="page-header"
      aria-busy={loading || undefined}
      className={cn('@container flex w-full flex-col font-body', ROOT[variant], className)}
    >
      {breadcrumbs != null && <div data-slot="page-header-breadcrumbs" className={cn('flex min-w-0', BREADCRUMBS[variant])}>{breadcrumbs}</div>}
      {back && <div data-slot="page-header-back" className="flex justify-start pb-4">{back}</div>}
      <div data-slot="page-header-details" className="flex flex-col gap-4">
        <div
          data-slot="page-header-title-row"
          className="flex items-center justify-between gap-4 @max-[31.25rem]:flex-col @max-[31.25rem]:items-start"
        >
          {loading ? (
            // 1lh is the inherited line height, so the Skeleton has the height of 1 title line.
            <div data-slot="page-header-title-skeleton" className={cn('w-full', TITLE[variant])}>
              <Skeleton width="40%" height="1lh" />
            </div>
          ) : (
            <Heading className={cn('m-0 min-w-0 text-foreground [overflow-wrap:anywhere]', TITLE[variant])}>{title}</Heading>
          )}
          {hasEnd && (
            <div
              data-slot="page-header-end"
              className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 text-right caption text-muted-foreground @max-[31.25rem]:justify-start @max-[31.25rem]:text-left"
            >
              {titleEnd}
              {actions}
            </div>
          )}
        </div>
        {hasDescription &&
          (loading ? (
            <div className="w-full body-base"><Skeleton width="60%" height="1lh" /></div>
          ) : (
            <p data-slot="page-header-description" className="m-0 body-base text-muted-foreground">{description}</p>
          ))}
      </div>
      {pills != null && <div data-slot="page-header-pills" className="mt-5 flex flex-wrap items-center gap-2">{pills}</div>}
    </div>
  );
}
