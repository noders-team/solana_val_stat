'use client';

import { useRef, type ComponentProps, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/utils';
import { buttonVariants } from './button';
import { PageContainer } from './page-container';
import { SidebarProvider } from './sidebar';

export type AppShellProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** A Sidebar. */
  sidebar?: ReactNode;
  /** A TopBar. Without a Sidebar, give it withSidebar={false}. */
  topBar?: ReactNode;
  /** A Footer. */
  footer?: ReactNode;
  /** The page. */
  children: ReactNode;
  /** The PageContainer variant. */
  variant?: 'default' | 'explorer';
  /** SidebarProvider open. */
  open?: boolean;
  /** SidebarProvider defaultOpen. */
  defaultOpen?: boolean;
  /** SidebarProvider onOpenChange. */
  onOpenChange?: (open: boolean) => void;
  /** The text of the skip link. */
  skipLinkLabel?: string;
  /** The id of main and the target of the skip link. */
  mainId?: string;
};

/**
 * The application frame: the skip link, the Sidebar column, the TopBar, the page in main, and the Footer.
 * The window scrolls. The root has no overflow class, because an overflow other than visible or clip stops sticky.
 */
export function AppShell({
  sidebar,
  topBar,
  footer,
  children,
  variant = 'default',
  open,
  defaultOpen = false,
  onOpenChange,
  skipLinkLabel = 'Skip to content',
  mainId = 'main',
  className,
  ...props
}: AppShellProps) {
  const mainRef = useRef<HTMLElement>(null);
  // The link keeps its href for a browser with no script. The click does not change the hash, so a hash router stays on its route.
  const skipToMain = (event: MouseEvent<HTMLAnchorElement>) => {
    const main = mainRef.current;
    if (!main) return;
    event.preventDefault();
    main.focus({ preventScroll: true });
    main.scrollIntoView();
  };
  return (
    <SidebarProvider open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <div {...props} data-slot="app-shell" className={cn('flex min-h-dvh w-full bg-background font-body text-foreground', className)}>
        {/* The first focusable element. It shows only when it has the focus. no-underline: the kit has no preflight. */}
        <a
          data-slot="app-shell-skip-link"
          href={`#${mainId}`}
          onClick={skipToMain}
          className={cn(buttonVariants({ variant: 'primary', size: 'normal' }), 'fixed top-4 left-4 z-50 no-underline not-focus:sr-only')}
        >
          {skipLinkLabel}
        </a>
        {sidebar}
        <div data-slot="app-shell-body" className="flex min-w-0 flex-1 flex-col">
          {topBar}
          <PageContainer variant={variant}>
            {/* tabIndex -1 lets the skip link move the focus to main. flex-1 keeps the footer at the bottom of a short page. */}
            <main ref={mainRef} data-slot="app-shell-main" id={mainId} tabIndex={-1} className="flex min-w-0 flex-1 scroll-mt-16 flex-col outline-none lg:scroll-mt-14">
              {children}
            </main>
            {footer}
          </PageContainer>
        </div>
      </div>
    </SidebarProvider>
  );
}
