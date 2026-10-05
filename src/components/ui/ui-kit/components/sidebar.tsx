'use client';

import {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Slot } from 'radix-ui';
import { cva } from 'class-variance-authority';
import { CloseIcon, ExternalLinkMinIcon, MobileMenuIcon } from './icons';
import { cn } from '../lib/utils';
import { Badge } from './badge';
import { Button } from './button';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from './sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

/* ---------- SidebarProvider and useSidebar ---------- */

export type SidebarProviderProps = {
  /** The open state of the sheet below 1024 px (controlled). The column from 1024 px is always visible. */
  open?: boolean;
  /** The first open state (uncontrolled). */
  defaultOpen?: boolean;
  /** Called with the new state. A useState setter works. */
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
};

export type SidebarContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

// Not exported: true while the 1024 px query closes the sheet. The Sidebar reads it to move the focus into the column.
const ClosedByQueryContext = createContext<MutableRefObject<boolean>>({ current: false });

export function useSidebar(): SidebarContextValue {
  const context = useContext(SidebarContext);
  if (!context) throw new Error('useSidebar must be used inside SidebarProvider. To use TopBar without a sidebar, set withSidebar={false}.');
  return context;
}

/** The lg breakpoint: from 1024 px the column shows and the sheet must be closed. */
const DESKTOP_QUERY = '(min-width: 64rem)';

/** Keeps the open state of the sheet. It renders no DOM element: only the Sheet root, which SidebarTrigger and Sidebar share. */
export function SidebarProvider({ open: openProp, defaultOpen = false, onOpenChange, children }: SidebarProviderProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const closedByQuery = useRef(false);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : internalOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (next === open) return;
      if (!controlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [open, controlled, onOpenChange],
  );

  // The super-app mode change: the sheet closes when the window becomes 1024 px or wider.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const closeOnDesktop = () => {
      if (query.matches && open) {
        closedByQuery.current = true;
        setOpen(false);
      } else if (open) {
        // The owner kept the sheet open, so the next close is a normal close.
        closedByQuery.current = false;
      }
    };
    closeOnDesktop();
    query.addEventListener('change', closeOnDesktop);
    return () => query.removeEventListener('change', closeOnDesktop);
  }, [open, setOpen]);

  const value = useMemo<SidebarContextValue>(() => ({ open, setOpen, toggleOpen: () => setOpen(!open) }), [open, setOpen]);
  return (
    <SidebarContext.Provider value={value}>
      <ClosedByQueryContext.Provider value={closedByQuery}>
        <Sheet open={open} onOpenChange={setOpen}>{children}</Sheet>
      </ClosedByQueryContext.Provider>
    </SidebarContext.Provider>
  );
}

/* ---------- Sidebar, SidebarHeader, SidebarContent, SidebarFooter ---------- */

export type SidebarVariant = 'default' | 'explorer';

type SidebarPart = { variant: SidebarVariant; place: 'column' | 'sheet'; closeLabel: string };

// Not exported: the parts read the variant and the place (the column or the sheet) from it.
const SidebarPartContext = createContext<SidebarPart>({ variant: 'default', place: 'column', closeLabel: 'Close' });

export type SidebarProps = ComponentProps<'div'> & {
  /** default: the super-app hub column. explorer: the light explorer column. */
  variant?: SidebarVariant;
  /** The visually hidden title of the sheet. It is the name of the dialog. */
  sheetTitle?: string;
  /** The name of the close button in the sheet. */
  closeLabel?: string;
  /** SidebarHeader, SidebarContent, and SidebarFooter. */
  children: ReactNode;
};

// sticky, not fixed: a sticky flex item keeps its width in the flow, so the page needs no left padding.
// self-start stops the stretch of the flex row, so that the column can stick.
const COLUMN =
  'sticky top-0 hidden h-dvh w-60 shrink-0 flex-col self-start overflow-hidden border-r border-neutral-200 bg-card font-body text-foreground lg:flex';

/** A click with a modifier key opens a new tab or window, so the page and the sheet stay. */
const opensNewWindow = (event: MouseEvent) => event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

/** The side navigation: a column from 1024 px, and the same children in the Sheet from the right below 1024 px. */
export function Sidebar({ variant = 'default', sheetTitle = 'Navigation', closeLabel = 'Close', className, children, ...props }: SidebarProps) {
  const { setOpen } = useSidebar();
  const closedByQuery = useContext(ClosedByQueryContext);
  const columnRef = useRef<HTMLDivElement>(null);
  // A link click closes the sheet, as in the super-app. There is no defaultPrevented check: a router link prevents the default on each click.
  // A link that opens a new tab keeps the page, so the sheet stays.
  const closeOnLinkClick = (event: MouseEvent<HTMLDivElement>) => {
    if (opensNewWindow(event)) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (link && link.getAttribute('target') !== '_blank') setOpen(false);
  };
  // The trigger is hidden from 1024 px, so Radix would give the focus to body. Then the focus goes into the column.
  const focusColumnOnClose = (event: Event) => {
    if (!closedByQuery.current) return;
    closedByQuery.current = false;
    event.preventDefault();
    const target = columnRef.current?.querySelector<HTMLElement>('[aria-current="page"]') ?? columnRef.current?.querySelector<HTMLElement>('a[href], button');
    target?.focus();
  };
  return (
    <>
      <SidebarPartContext.Provider value={{ variant, place: 'column', closeLabel }}>
        <div {...props} ref={columnRef} data-slot="sidebar" data-variant={variant} className={cn(COLUMN, className)}>
          {children}
        </div>
      </SidebarPartContext.Provider>
      <SidebarPartContext.Provider value={{ variant, place: 'sheet', closeLabel }}>
        <SheetContent side="right" showCloseButton={false} aria-describedby={undefined} className="gap-0 overflow-hidden p-0 md:p-0" onClick={closeOnLinkClick} onCloseAutoFocus={focusColumnOnClose}>
          <SheetTitle className="sr-only">{sheetTitle}</SheetTitle>
          {children}
        </SheetContent>
      </SidebarPartContext.Provider>
    </>
  );
}

const HEADER: Record<SidebarVariant, string> = {
  default: 'flex shrink-0 items-center justify-between gap-4 p-4',
  explorer: 'flex shrink-0 items-center justify-between gap-4 border-b border-neutral-200 px-4 py-2',
};

/** The logo row. In the sheet it also holds the close button, so put 1 SidebarHeader in each Sidebar. */
export function SidebarHeader({ className, children, ...props }: ComponentProps<'div'>) {
  const { variant, place, closeLabel } = useContext(SidebarPartContext);
  return (
    <div {...props} data-slot="sidebar-header" className={cn(HEADER[variant], className)}>
      {children}
      {place === 'sheet' && (
        <SheetClose asChild>
          <Button variant="text" size="icon-medium" aria-label={closeLabel} className="shrink-0 rounded-full">
            <CloseIcon aria-hidden="true" />
          </Button>
        </SheetClose>
      )}
    </div>
  );
}

const CONTENT: Record<SidebarVariant, string> = { default: 'gap-2 pt-12', explorer: 'gap-4 pt-4' };

export type SidebarContentProps = ComponentProps<'nav'> & {
  /** The aria-label of the nav. */
  label?: string;
};

/** The link area. It scrolls. The header and the footer do not. */
export function SidebarContent({ label = 'Main', className, ...props }: SidebarContentProps) {
  const { variant } = useContext(SidebarPartContext);
  return (
    <nav
      {...props}
      data-slot="sidebar-content"
      aria-label={label}
      className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4', CONTENT[variant], className)}
    />
  );
}

/** The bottom block, for example a stake banner or a "Powered by" text. */
export function SidebarFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} data-slot="sidebar-footer" className={cn('flex shrink-0 flex-col gap-4 p-4', className)} />;
}

/* ---------- SidebarTrigger ---------- */

export type SidebarTriggerProps = ComponentProps<'button'> & {
  /** The aria-label of the button. */
  label?: string;
};

/** The burger button. It opens the sheet and shows below 1024 px only. It must be inside a SidebarProvider. */
export function SidebarTrigger({ label = 'Open navigation', className, children = <MobileMenuIcon aria-hidden="true" />, ...props }: SidebarTriggerProps) {
  useSidebar(); // Throws the kit message outside a SidebarProvider.
  return (
    <SheetTrigger asChild>
      <button
        type="button"
        {...props}
        data-slot="sidebar-trigger"
        aria-label={label}
        className={cn(
          'inline-flex size-6 shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-foreground',
          'transition-colors motion-reduce:transition-none hover:text-button-tertiary-content-hover',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden [&_svg]:size-6',
          className,
        )}
      >
        {children}
      </button>
    </SheetTrigger>
  );
}

/* ---------- NavGroup ---------- */

export type NavGroupProps = Omit<ComponentProps<'div'>, 'title'> & {
  /** The group title. With a title, the group has role="group" with the title as its name. */
  title?: ReactNode;
  /** NavLink parts. */
  children: ReactNode;
};

/** A group of links. It is always open, as in the super-app. */
export function NavGroup({ title, className, children, ...props }: NavGroupProps) {
  const titleId = useId();
  const hasTitle = title != null;
  return (
    <div
      {...props}
      data-slot="nav-group"
      role={hasTitle ? 'group' : undefined}
      aria-labelledby={hasTitle ? titleId : undefined}
      className={cn('flex flex-col', className)}
    >
      {hasTitle && (
        <div data-slot="nav-group-title" id={titleId} className="mt-4 mb-2 overline-text text-disabled-foreground">
          {title}
        </div>
      )}
      {/* Safari removes the list role from a list with list-style: none, so the role is explicit. */}
      <ul data-slot="nav-group-list" role="list" className="m-0 flex list-none flex-col gap-2 p-0">
        {children}
      </ul>
    </div>
  );
}

/* ---------- NavLink ---------- */

type NavLinkState = 'disabled' | 'comingSoon' | 'active' | 'activeChild' | 'default';

const navLinkVariants = cva(
  [
    'flex w-full min-w-0 items-center justify-between gap-3 overflow-hidden text-foreground no-underline',
    'transition-all duration-300 motion-reduce:transition-none',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  ],
  {
    variants: {
      variant: { default: 'rounded-lg p-3', explorer: 'h-10 rounded-md p-2' },
      child: { true: '', false: '' },
      state: {
        default: 'cursor-pointer hover:paint-button-secondary-hover',
        active: 'bg-ring',
        activeChild: 'paint-button-tertiary-hover',
        disabled: 'cursor-default opacity-40',
        comingSoon: 'cursor-default',
      },
      iconOnly: { true: 'justify-center', false: '' },
    },
    compoundVariants: [
      { variant: 'default', child: true, className: 'py-3 pr-0 pl-12' },
      // The explorer padding with the indent of .child-link: the super-app explorer rule removes the indent (a defect).
      { variant: 'explorer', child: true, className: 'py-2 pr-0 pl-12' },
    ],
  },
);

const LABEL: Record<NavLinkState, string> = {
  default: '',
  active: 'text-primary-foreground',
  activeChild: 'text-ring',
  disabled: '',
  comingSoon: 'text-muted-foreground',
};

export type NavLinkProps = Omit<ComponentProps<'a'>, 'children'> & {
  /** The label. With asChild, 1 element (for example a router link), and the children of that element are the label. */
  children: ReactNode;
  href?: string;
  /** Renders the child element as the link. */
  asChild?: boolean;
  /** The current page: aria-current="page" and the active look. */
  active?: boolean;
  /** The icon before the label. */
  icon?: ReactNode;
  /** A child link: the left indent. */
  child?: boolean;
  /** Not a link. 40 % opacity. */
  disabled?: boolean;
  /** Not a link. The muted label and the "Soon" badge. */
  comingSoon?: boolean;
  comingSoonLabel?: string;
  /** Opens in a new tab, with the external icon. */
  external?: boolean;
  /** A visually hidden text after the label, when external. */
  externalLabel?: string;
  /** The label in the promo fill. Only when the link is not active. */
  promo?: boolean;
  /** Shows only the icon. A Tooltip shows the label. */
  iconOnly?: boolean;
};

/** The first rule that matches wins. */
function navLinkState({ disabled, href, asChild, comingSoon, active, child }: Pick<NavLinkProps, 'disabled' | 'href' | 'asChild' | 'comingSoon' | 'active' | 'child'>): NavLinkState {
  if (disabled || (href == null && !asChild)) return 'disabled';
  if (comingSoon) return 'comingSoon';
  if (active) return child ? 'activeChild' : 'active';
  return 'default';
}

/** A link of the side navigation. It renders an li, so put it in a NavGroup. */
export function NavLink({
  children,
  href,
  asChild = false,
  active = false,
  icon,
  child = false,
  disabled = false,
  comingSoon = false,
  comingSoonLabel = 'Soon',
  external = false,
  externalLabel = '(opens in a new tab)',
  promo = false,
  iconOnly = false,
  className,
  ...props
}: NavLinkProps) {
  const { variant } = useContext(SidebarPartContext);
  const state = navLinkState({ disabled, href, asChild, comingSoon, active, child });
  const isLink = state !== 'disabled' && state !== 'comingSoon';
  // With asChild, the children of the child element are the label.
  const label = asChild && isValidElement<{ children?: ReactNode }>(children) ? children.props.children : children;
  const classes = cn(navLinkVariants({ variant, child, state, iconOnly }), className);

  const inner = (content: ReactNode) => (
    <>
      <span data-slot="nav-link-info" className="flex min-w-0 items-center gap-3 select-none">
        {icon != null && (
          <span
            data-slot="nav-link-icon"
            aria-hidden="true"
            className={cn('inline-flex size-6 shrink-0 items-center justify-center text-icon-muted [&_svg]:size-6', state === 'active' && 'text-icon-inverse')}
          >
            {icon}
          </span>
        )}
        <span
          data-slot="nav-link-label"
          className={cn(
            'min-w-0 truncate button-md text-foreground',
            LABEL[state],
            // The background shorthand of paint-promo resets background-clip, so bg-clip-text needs the important modifier.
            promo && state === 'default' && 'paint-promo bg-clip-text! text-transparent',
            iconOnly && 'sr-only',
          )}
        >
          {content}
        </span>
      </span>
      {state === 'comingSoon' && (
        // tailwind-merge does not know that paint-promo replaces the bg-neutral-200 of the Badge, so it needs the important modifier.
        <Badge
          size="small"
          className={cn('shrink-0 rounded-sm border-0 px-2 py-1 font-semibold tracking-[0.2px] text-primary-foreground paint-promo!', iconOnly && 'sr-only')}
        >
          {comingSoonLabel}
        </Badge>
      )}
      {external && isLink && (
        <>
          <span
            data-slot="nav-link-external"
            aria-hidden="true"
            className={cn('inline-flex size-6 shrink-0 items-center justify-center text-icon-muted [&_svg]:size-[18px]', iconOnly && 'hidden')}
          >
            <ExternalLinkMinIcon />
          </span>
          <span className="sr-only"> {externalLabel}</span>
        </>
      )}
    </>
  );

  // Only the keys with a value: an undefined key would replace a prop that the child element sets.
  const linkProps: Record<string, string> = { 'data-slot': 'nav-link', className: classes };
  if (href != null) linkProps.href = href;
  if (active) linkProps['aria-current'] = 'page';
  if (external) Object.assign(linkProps, { target: '_blank', rel: 'noopener noreferrer' });

  let element: ReactNode;
  if (!isLink) {
    // Not a link: no href, no tab stop, and no click action. The props of the a element do not apply.
    element = (
      <span data-slot="nav-link" role="link" aria-disabled="true" className={classes}>
        {inner(label)}
      </span>
    );
  } else if (asChild) {
    element = (
      <Slot.Root {...props} {...linkProps}>
        <Slot.Slottable child={children}>{inner}</Slot.Slottable>
      </Slot.Root>
    );
  } else {
    element = (
      <a {...props} {...linkProps}>
        {inner(children)}
      </a>
    );
  }

  return (
    <li data-slot="nav-item" className="flex flex-col">
      {iconOnly ? (
        <Tooltip>
          <TooltipTrigger asChild>{element}</TooltipTrigger>
          <TooltipContent side="right">{label}</TooltipContent>
        </Tooltip>
      ) : (
        element
      )}
    </li>
  );
}
