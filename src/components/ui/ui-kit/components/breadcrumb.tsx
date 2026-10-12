'use client';

import type { ComponentProps, ReactNode } from 'react';
import { Slot } from 'radix-ui';
import { ChevronRightIcon, MoreIcon } from './icons';
import { cn } from '../lib/utils';

const CRUMB = 'flex min-w-0 items-center gap-1 text-muted-foreground';
const LINK = cn(CRUMB, 'no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring');

/** The icon box and the label box of a crumb. */
function CrumbContent({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <>
      {icon != null && (
        <span aria-hidden="true" className="inline-flex size-5 shrink-0 items-center justify-center text-icon-muted [&_svg]:size-5">{icon}</span>
      )}
      <span className="truncate">{children}</span>
    </>
  );
}

/** The super-app breadcrumbs as a nav landmark. The application gives all items, also the first "Home" item. */
export function Breadcrumb({ 'aria-label': label = 'Breadcrumb', className, ...props }: ComponentProps<'nav'>) {
  return <nav {...props} data-slot="breadcrumb" aria-label={label} className={cn('flex min-w-0 font-body', className)} />;
}

export function BreadcrumbList({ className, ...props }: ComponentProps<'ol'>) {
  // Safari removes the list role from a list with list-style: none, so the role is explicit.
  return (
    <ol
      {...props}
      data-slot="breadcrumb-list"
      role="list"
      className={cn('m-0 flex min-w-0 list-none items-center gap-1 p-0 caption text-muted-foreground', className)}
    />
  );
}

export function BreadcrumbItem({ className, ...props }: ComponentProps<'li'>) {
  return <li {...props} data-slot="breadcrumb-item" className={cn('inline-flex min-w-0 items-center gap-1', className)} />;
}

export type BreadcrumbLinkProps = ComponentProps<'a'> & {
  /** Renders the only child (for example a router link) as the link. The icon and the label box go around its children. */
  asChild?: boolean;
  /** An icon before the label, for example the Home icon. */
  icon?: ReactNode;
};

export function BreadcrumbLink({ asChild = false, icon, className, children, ...props }: BreadcrumbLinkProps) {
  const classes = cn(LINK, className);
  if (asChild) {
    return (
      <Slot.Root {...props} data-slot="breadcrumb-link" className={classes}>
        <Slot.Slottable child={children}>{(content: ReactNode) => <CrumbContent icon={icon}>{content}</CrumbContent>}</Slot.Slottable>
      </Slot.Root>
    );
  }
  return (
    <a {...props} data-slot="breadcrumb-link" className={classes}>
      <CrumbContent icon={icon}>{children}</CrumbContent>
    </a>
  );
}

export type BreadcrumbPageProps = ComponentProps<'span'> & {
  /** An icon before the label. */
  icon?: ReactNode;
};

/** The current page. It is not a link: role="link" with aria-disabled and aria-current, as in shadcn. */
export function BreadcrumbPage({ icon, className, children, ...props }: BreadcrumbPageProps) {
  return (
    <span {...props} data-slot="breadcrumb-page" role="link" aria-disabled="true" aria-current="page" className={cn(CRUMB, className)}>
      <CrumbContent icon={icon}>{children}</CrumbContent>
    </span>
  );
}

/** Decoration between 2 items. children replaces the chevron. */
export function BreadcrumbSeparator({ className, children, ...props }: ComponentProps<'li'>) {
  return (
    <li
      {...props}
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn('flex shrink-0 items-center text-disabled-foreground [&>svg]:size-4', className)}
    >
      {children ?? <ChevronRightIcon />}
    </li>
  );
}

/** Decoration for hidden items. To open a menu of the hidden items, put it in a button with an aria-label. */
export function BreadcrumbEllipsis({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      {...props}
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn('flex size-5 shrink-0 items-center justify-center text-muted-foreground [&>svg]:size-4', className)}
    >
      <MoreIcon />
    </span>
  );
}
