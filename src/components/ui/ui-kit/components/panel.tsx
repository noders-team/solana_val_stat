'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '../lib/utils';
import { Skeleton } from './skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';

export type PanelTab = { value: string; title: ReactNode; icon?: ReactNode; content: ReactNode; disabled?: boolean };

export type PanelProps = Omit<ComponentProps<'section'>, 'title' | 'defaultValue'> & {
  title?: ReactNode;
  /** Icon before the title. */
  icon?: ReactNode;
  /** The title style headline-<n>. */
  headlineSize?: 1 | 2 | 3 | 4 | 5;
  /** The heading element of the title, h2 to h6. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** 2 or more tabs show a tab list. 1 tab shows its title as the title. */
  tabs?: PanelTab[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The aria-label of the tab list. */
  tabsLabel?: string;
  /** Content at the end of the header, for example buttons. */
  actions?: ReactNode;
  loading?: boolean;
  /** Full height of the parent. */
  stretch?: boolean;
};

const HEADLINES = { 1: 'headline-1', 2: 'headline-2', 3: 'headline-3', 4: 'headline-4', 5: 'headline-5' } as const;
// TabsTrigger sets subtitle-2, which comes later in the CSS, and tailwind-merge does not know the kit
// typography utilities. The important modifier makes the panel headline win.
const TAB_HEADLINES = { 1: 'headline-1!', 2: 'headline-2!', 3: 'headline-3!', 4: 'headline-4!', 5: 'headline-5!' } as const;
const HEADINGS = { 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' } as const;
const CONTENT = 'flex w-full flex-1 flex-col gap-2 md:gap-4';
const ICON = 'inline-flex shrink-0 text-primary transition-colors [&_svg]:size-6';

function PanelIcon({ children, className }: { children: ReactNode; className?: string }) {
  return <span data-slot="panel-icon" aria-hidden="true" className={cn(ICON, className)}>{children}</span>;
}

function SkeletonLines() {
  return (
    <>
      <Skeleton />
      <Skeleton />
      <Skeleton width="60%" />
    </>
  );
}

/** The super-app panel: a card surface with a title or tabs, actions, and content. */
export function Panel({ title, icon, headlineSize = 4, headingLevel = 2, tabs = [], value, defaultValue, onValueChange, tabsLabel, actions, loading = false, stretch = false, className, children, ...props }: PanelProps) {
  const titleId = useId();
  const single = tabs.length === 1 ? tabs[0] : undefined;
  const multiple = tabs.length > 1;
  const shownTitle = single ? single.title : title;
  const shownIcon = single ? single.icon : icon;
  const Heading = HEADINGS[headingLevel];
  const hasHeader = shownTitle != null || multiple || actions != null;

  const header = hasHeader && (
    <div data-slot="panel-header" className="flex w-full items-center justify-between border-b border-neutral-200">
      {/* self-stretch keeps the 2 px tab line on the 1 px header line when the actions are taller (super-app align-self: stretch). */}
      <div className="-mb-px flex min-w-0 items-center gap-8 self-stretch">
        {shownTitle != null && (
          <Heading id={titleId} className={cn('m-0 flex items-center gap-2 self-stretch border-b-2 border-transparent pb-2 text-foreground', HEADLINES[headlineSize])}>
            {shownIcon != null && <PanelIcon>{shownIcon}</PanelIcon>}
            {shownTitle}
          </Heading>
        )}
        {multiple && (
          // The start side already moves 1 px down over the header line, so the list has no -mb-px of its own.
          <TabsList aria-label={tabsLabel} className="gap-8 self-stretch shadow-none">
            {tabs.map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                disabled={tab.disabled}
                className={cn('group/panel-tab gap-2 px-0 pt-0 pb-2 text-foreground data-[state=active]:text-active', TAB_HEADLINES[headlineSize])}
              >
                {tab.icon != null && <PanelIcon className="group-data-[state=active]/panel-tab:text-active">{tab.icon}</PanelIcon>}
                {tab.title}
              </TabsTrigger>
            ))}
          </TabsList>
        )}
      </div>
      {actions != null && <div data-slot="panel-actions" className="flex items-end gap-2 self-stretch pb-2">{actions}</div>}
    </div>
  );

  let body: ReactNode;
  if (multiple) {
    body = tabs.map(tab => (
      // The flex class wins over the hidden attribute without preflight, so an inactive panel gets display: none.
      // Radix always renders each panel element, so the aria-controls of each tab trigger stays valid while loading.
      <TabsContent key={tab.value} value={tab.value} className={cn(CONTENT, 'p-0 data-[state=inactive]:hidden')}>
        {loading ? <SkeletonLines /> : tab.content}
      </TabsContent>
    ));
  } else {
    body = <div data-slot="panel-content" className={CONTENT}>{loading ? <SkeletonLines /> : single ? single.content : children}</div>;
  }

  return (
    <section
      {...props}
      data-slot="panel"
      aria-labelledby={shownTitle != null ? titleId : props['aria-labelledby']}
      aria-busy={loading || undefined}
      className={cn('flex w-full flex-col items-start gap-4 rounded-lg bg-card px-4 pt-3 pb-4 font-body text-foreground md:px-6 md:pt-4 md:pb-6', stretch && 'h-full', className)}
    >
      {multiple ? (
        <Tabs value={value} defaultValue={value === undefined ? (defaultValue ?? tabs.find(tab => !tab.disabled)?.value) : undefined} onValueChange={onValueChange} className="flex w-full flex-1 flex-col gap-4">
          {header}
          {body}
        </Tabs>
      ) : (
        <>
          {header}
          {body}
        </>
      )}
    </section>
  );
}
