import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/utils';
import { SidebarTrigger } from './sidebar';

export type TopBarProps = Omit<ComponentProps<'header'>, 'children'> & {
  /** The logo, for example a link to / with an image. */
  logo?: ReactNode;
  /** The search slot. */
  search?: ReactNode;
  /** The end slot, for example a NetworkSwitcher and a connect-wallet button. */
  actions?: ReactNode;
  /** The padding map. */
  variant?: 'default' | 'explorer';
  /** true: the SidebarTrigger shows below 1024 px, and the logo hides from 1024 px. Then the TopBar must be inside a SidebarProvider. */
  withSidebar?: boolean;
  /** The label of the SidebarTrigger. */
  triggerLabel?: string;
};

const PADDING = { default: 'sm:px-[30px]', explorer: 'min-[23rem]:px-6' } as const;

/** The super-app top bar: 64 px high below 1024 px and 56 px from 1024 px. It sticks to the top of the window. */
export function TopBar({ logo, search, actions, variant = 'default', withSidebar = true, triggerLabel = 'Open navigation', className, ...props }: TopBarProps) {
  return (
    <header
      {...props}
      data-slot="top-bar"
      className={cn(
        'sticky top-0 z-[8] flex h-16 shrink-0 items-center justify-between gap-5 border-b border-neutral-200 bg-card px-4 font-body text-foreground lg:h-14',
        PADDING[variant],
        className,
      )}
    >
      {/* With a Sidebar, the logo is in the Sidebar from 1024 px. */}
      {logo != null && <div data-slot="top-bar-logo" className={cn('flex h-full shrink-0 items-center', withSidebar && 'lg:hidden')}>{logo}</div>}
      {search != null && <div data-slot="top-bar-search" className="flex h-10 min-w-0 flex-1 items-center lg:max-w-[560px]">{search}</div>}
      {(actions != null || withSidebar) && (
        // ml-auto keeps the end box at the right edge when it is the only visible slot.
        <div data-slot="top-bar-end" className="ml-auto flex shrink-0 items-center gap-4">
          {actions}
          {withSidebar && <SidebarTrigger label={triggerLabel} />}
        </div>
      )}
    </header>
  );
}
