# SolStat Dashboard and Validators Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split SolStat into a dashboard (`/{network}`: intro with search, 12 metric cards with icons, 2 top-validator lists, charts) and a validators page (`/{network}/validators`: the full table), with 2 new kit parts (the StatCard `icon` prop and DashboardList).

**Architecture:** Tasks 1 and 2 add the kit parts on the kit branch `feat/dashboard-parts` (repo `/Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit`). Task 3 copies them into SolStat and adds pure helpers. Task 4 adds the validators page and the navigation. Task 5 builds the new dashboard and removes the old parts.

**Tech Stack:** Kit: React 19, Tailwind 4, Radix, Vitest + Testing Library, Storybook, Playwright. SolStat: Next.js 16 App Router, React 19, Tailwind 4, Vitest in Node with `renderToStaticMarkup`.

**Spec:** `docs/superpowers/specs/2026-10-06-solstat-dashboard-design.md` (SolStat) and `/Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit/docs/superpowers/specs/2026-10-06-dashboard-parts-design.md` (kit).

## Global Constraints

- Kit paths: `KIT=/Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit`. SolStat paths are relative to the worktree `/Users/ruslanglaznyov/Documents/cosmos/noders/solana_val_stat/.claude/worktrees/solstat-ui-kit`.
- The kit work is on the kit branch `feat/dashboard-parts`. Do not switch kit branches. Do not push.
- Run kit commands from `KIT` (for example `cd /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit && npx vitest run …`). Use `git -C "$KIT"` for kit git commands.
- Do not stop or use port 6007 (the user's Storybook) or port 3000 (a user process). Kit browser tests use the untracked local config `playwright.6017.local.config.ts` (port 6017): `npx playwright test -c playwright.6017.local.config.ts`. Run it from `KIT`, because some tests read files with relative paths. Build the static Storybook first (`npm run build-storybook`).
- SolStat: never edit `src/components/ui/ui-kit/**` by hand. Kit files come in as byte copies of the kit source.
- SolStat uses kit tokens only (`tests/no-old-classes.test.ts` guards `src`).
- Text in code comments and docs: short, plain English, as in the files around it.
- SolStat checks: `npx vitest run` (all), `npm run lint` (0 errors; 1 old warning in `src/lib/staking.ts` stays), `npx tsc --noEmit`.
- Commit after each task with the message that the task gives. Do not push.

## Review Focus

1. A search with spaces or `&` in the hero: the validators page must get the exact query in the table search (encoding and trim).
2. A network change on `/mainnet/validators` must stay on the validators page; on `/mainnet/pools/jito` it must go to the dashboard of the new network.
3. The first load (no data): the dashboard shows 12 loading cards with icons and 2 loading lists, and no "NaN", "undefined", or "null".
4. A validator with `tvcPercent: null`, `skipRate: null`, or `delinquent: true` must not break the top performers list.
5. A row in a dashboard list on a 375 px phone: no sideways scroll, the media hidden, the name truncated.

---

### Task 1: Kit StatCard `icon` prop

**Files:**
- Modify: `KIT/packages/ui/src/components/stat-card.tsx`
- Test: `KIT/packages/ui/src/components/stat-card.test.tsx`
- Modify: `KIT/apps/storybook/stories/stat-card.stories.tsx`
- Modify: `KIT/docs/superpowers/specs/2026-10-02-data-parts-design.md` (section 5.13), `KIT/docs/ui-audit.md`
- Regenerate: `KIT/public/r/stat-card.json` (and `public/r/registry.json` if it changes) with `npm run registry:build`

**Interfaces:**
- Produces: `StatCardProps.icon?: ReactNode`. The icon renders in `<span data-slot="stat-card-icon" aria-hidden="true">` as the first child of `stat-card-details`.

- [ ] **Step 1: Write the failing tests** — add to the `describe('StatCard', …)` block of `stat-card.test.tsx`:

```tsx
  it('shows the super-app widget icon above the label: 26 px in the muted icon color, hidden from screen readers', () => {
    render(<StatCard icon={<svg data-testid="icon" />} label="Epoch" value="1,050" />);
    const icon = slot('stat-card-icon')!;
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveClass('mb-1', 'flex', 'size-[26px]', 'shrink-0', 'items-center', 'justify-center', 'text-icon-muted', '[&>svg]:size-[26px]');
    expect(icon).toContainElement(screen.getByTestId('icon'));
    expect(icon.parentElement).toBe(slot('stat-card-details'));
    expect(icon.compareDocumentPosition(screen.getByText('Epoch'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('keeps the icon while loading', () => {
    render(<StatCard icon={<svg />} label="Epoch" loading />);
    expect(slot('stat-card-icon')).toBeInTheDocument();
  });

  it('has no icon element without the icon prop', () => {
    render(<StatCard label="Epoch" value="1" />);
    expect(slot('stat-card-icon')).toBeNull();
  });

  it('shows the details with only an icon', () => {
    render(<StatCard icon={<svg />} />);
    expect(slot('stat-card-details')).toBeInTheDocument();
    expect(slot('stat-card-icon')).toBeInTheDocument();
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `cd /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit && npx vitest run packages/ui/src/components/stat-card.test.tsx`
Expected: the 4 new tests FAIL (no `stat-card-icon` element); the old tests PASS.

- [ ] **Step 3: Add the prop** — in `stat-card.tsx`:

In `StatCardProps`, after `label?: ReactNode;`:

```tsx
  /** An icon above the label, for example a kit icon: the super-app widget icon, 26 px in --icon-muted. */
  icon?: ReactNode;
```

Change the doc comment and the function head and `hasDetails`:

```tsx
/** The super-app stat card: an icon, a label, a value with a unit and a change, a footer, and a chart slot. */
export function StatCard({ icon, label, value, unit, change, footer, chart, loading = false, className, ...props }: StatCardProps) {
  const hasChange = change !== undefined && Number.isFinite(change);
  const hasDetails = icon != null || loading || label != null || value != null || unit != null || hasChange || footer != null;
```

As the first child of the `stat-card-details` div, before the label line:

```tsx
          {/* The sa-dashboard-widget icon: 26 px. The details gap is 4 px, so mb-1 gives the 8 px gap of the source. */}
          {icon != null && (
            <span data-slot="stat-card-icon" aria-hidden="true" className="mb-1 flex size-[26px] shrink-0 items-center justify-center text-icon-muted [&>svg]:size-[26px]">
              {icon}
            </span>
          )}
```

- [ ] **Step 4: Run the tests to see them pass**

Run: `cd /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit && npx vitest run packages/ui/src/components/stat-card.test.tsx`
Expected: all PASS.

- [ ] **Step 5: Add the stories** — in `stat-card.stories.tsx`, change the import to

```tsx
import { AccountsIcon, BlocksIcon, BlocktimeIcon, CoinIcon, ComissionIcon, ConsensusIcon, StatCard, TimerIcon, UptimeIcon, formatNumber } from '@noders/ui-kit';
```

and add at the end:

```tsx
export const WithIcon: Story = { args: { icon: <CoinIcon />, footer: 'Bonded ratio 62%' } };

/** The dashboard grid: 2 columns from 368 px and 4 columns from 1024 px. */
export const MetricGrid: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-2 min-[23rem]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      <StatCard icon={<TimerIcon />} label="Epoch" value="1,050" footer="52.9% · 22h 35m left" />
      <StatCard icon={<AccountsIcon />} label="Active validators" value="672" footer="13 delinquent" />
      <StatCard icon={<CoinIcon />} label="Total stake" value="441.74M" unit="SOL" footer="441,740,123 SOL" />
      <StatCard icon={<UptimeIcon />} label="Average skip rate" value="0.09%" footer="Median 0.00%" />
      <StatCard icon={<ComissionIcon />} label="Average commission" value="13.0%" footer="Median 5.0%" />
      <StatCard icon={<BlocksIcon />} label="Block height" value="431,866,798" footer="Blocks since genesis" />
      <StatCard icon={<BlocktimeIcon />} label="Slot" value="453,828,964" footer="Slots since genesis" />
      <StatCard icon={<ConsensusIcon />} label="Nakamoto coefficient" value="18" footer="Validators controlling one third of stake" />
    </div>
  ),
};
```

Check that each icon name is exported from `KIT/packages/ui/src/index.ts`. If one is not exported, import the stories' icons the same way as `apps/storybook/stories/shell-parts.tsx` does.

- [ ] **Step 6: Docs** —
  - `2026-10-02-data-parts-design.md`, section 5.13: after the line "StatCard uses Card. It is the `super-app` `sx-card`.", add a blank line and `> Changed on 2026-10-06: the \`icon\` prop, the \`sa-dashboard-widget\` icon. See \`2026-10-06-dashboard-parts-design.md\` section 3.`
  - `docs/ui-audit.md`: in the row or sentence that maps StatCard to `dashboard-widget`, add that the widget icon is the `icon` prop.
  - In `stat-card.stories.tsx` the docs list in the data-parts spec (line with "Default, Change, With footer, With chart slot, Loading, Card row") gets ", With icon, Metric grid".

- [ ] **Step 7: Registry and checks**

Run: `cd /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit && npm run registry:build && npm run registry:validate && npm run registry:verify && npm run typecheck && npm test`
Expected: all exit 0; `npm test` all PASS. `git -C "$KIT" status --short` shows `public/r/stat-card.json` changed.

- [ ] **Step 8: Commit**

```bash
git -C /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit add packages/ui/src/components/stat-card.tsx packages/ui/src/components/stat-card.test.tsx apps/storybook/stories/stat-card.stories.tsx docs/superpowers/specs/2026-10-02-data-parts-design.md docs/ui-audit.md public/r
git -C /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit commit -m "feat(stat-card): add the super-app widget icon"
```

---

### Task 2: Kit DashboardList

**Files:**
- Create: `KIT/packages/ui/src/components/dashboard-list.tsx`
- Test: `KIT/packages/ui/src/components/dashboard-list.test.tsx`
- Modify: `KIT/packages/ui/src/index.ts`
- Modify: `KIT/scripts/registry-manifest.mjs` (new entry), then `npm run registry:manifest` and `npm run registry:build` (regenerates `registry.json` and `public/r/*`)
- Create: `KIT/apps/storybook/stories/dashboard-list.stories.tsx`
- Modify: `KIT/tests/storybook.spec.ts`
- Modify: `KIT/docs/ui-audit.md`, `KIT/README.md`

**Interfaces:**
- Consumes: kit `Button` (`asChild`, `variant="text"`, `size="small"`), `EmptyState` (`title`), `ChevronRightIcon`, `Skeleton` (`shape`, `width`, `height`), `cn`.
- Produces: `DashboardList(props: DashboardListProps)`, `DashboardListItem(props: DashboardListItemProps)`; props exactly as in kit spec sections 4.1 and 4.3.

- [ ] **Step 1: Write the failing tests** — create `dashboard-list.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DashboardList, DashboardListItem } from './dashboard-list';

const slot = (name: string) => document.querySelector(`[data-slot="${name}"]`);

function Rows() {
  return (
    <>
      <DashboardListItem media={<svg data-testid="media" />} title={<a href="#b1">Block 1</a>} tag="SM" summary="Validated by Aurora" value="12 Txs" caption="5s ago" />
      <DashboardListItem title={<a href="#b2">Block 2</a>} />
    </>
  );
}

describe('DashboardList', () => {
  it('is a section named by its h2 title, with the super-app surface and header', () => {
    render(<DashboardList title="Latest blocks"><Rows /></DashboardList>);
    const section = screen.getByRole('region', { name: 'Latest blocks' });
    expect(section).toHaveAttribute('data-slot', 'dashboard-list');
    expect(section).toHaveClass('flex', 'min-w-0', 'flex-col', 'rounded-lg', 'bg-card', 'px-6', 'pt-2', 'pb-2', 'font-body', 'text-foreground');
    expect(screen.getByRole('heading', { level: 2, name: 'Latest blocks' })).toHaveClass('m-0', 'headline-4', 'text-foreground');
    expect(slot('dashboard-list-header')).toHaveClass('flex', 'items-center', 'justify-between', 'gap-4', 'border-b', 'border-neutral-200', 'py-3');
    expect(screen.queryByRole('link', { name: 'View all' })).toBeNull();
  });

  it('uses headingLevel for the title', () => {
    render(<DashboardList title="Latest blocks" headingLevel={3}><Rows /></DashboardList>);
    expect(screen.getByRole('heading', { level: 3, name: 'Latest blocks' })).toBeInTheDocument();
  });

  it('shows View all as a small text button link with a hidden chevron', () => {
    render(<DashboardList title="Latest blocks" viewAllHref="/blocks"><Rows /></DashboardList>);
    const link = screen.getByRole('link', { name: 'View all' });
    expect(link).toHaveAttribute('href', '/blocks');
    expect(link).toHaveAttribute('data-slot', 'button');
    expect(link).toHaveAttribute('data-end-icon');
    expect(link).toHaveClass('bg-transparent', 'button-sm', 'data-end-icon:pr-3');
    expect(link.querySelector('[data-icon="chevron-right"]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('uses viewAllLabel', () => {
    render(<DashboardList title="Latest blocks" viewAllHref="/blocks" viewAllLabel="All blocks"><Rows /></DashboardList>);
    expect(screen.getByRole('link', { name: 'All blocks' })).toHaveAttribute('href', '/blocks');
  });

  it('makes View all a router link with renderViewAll, and renderViewAll wins over viewAllHref', () => {
    render(
      <DashboardList title="Latest blocks" viewAllHref="/no" renderViewAll={content => <a href="/router" data-router="">{content}</a>}>
        <Rows />
      </DashboardList>,
    );
    const link = screen.getByRole('link', { name: 'View all' });
    expect(link).toHaveAttribute('href', '/router');
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('data-slot', 'button');
  });

  it('puts the items in a list', () => {
    render(<DashboardList title="Latest blocks"><Rows /></DashboardList>);
    const list = screen.getByRole('list');
    expect(list).toHaveAttribute('data-slot', 'dashboard-list-items');
    expect(list).toHaveClass('m-0', 'flex', 'list-none', 'flex-col', 'p-0');
    expect(list).not.toHaveAttribute('aria-busy');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows 6 loading rows with aria-busy and no children', () => {
    render(<DashboardList title="Latest blocks" loading><Rows /></DashboardList>);
    const list = screen.getByRole('list');
    expect(list).toHaveAttribute('aria-busy', 'true');
    expect(within(list).getAllByRole('listitem')).toHaveLength(6);
    expect(screen.queryByText('Block 1')).toBeNull();
    expect(list.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);
  });

  it('uses loadingRows', () => {
    render(<DashboardList title="Latest blocks" loading loadingRows={3} />);
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(3);
  });

  it('shows the empty state with emptyLabel when there is no item', () => {
    render(<DashboardList title="Latest blocks" emptyLabel="No blocks available" />);
    expect(screen.queryByRole('list')).toBeNull();
    expect(slot('feedback-state')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No blocks available' })).toBeInTheDocument();
  });

  it('says "No data" in the empty state by default', () => {
    render(<DashboardList title="Latest blocks" />);
    expect(screen.getByRole('heading', { name: 'No data' })).toBeInTheDocument();
  });

  it('passes className and the section props to the root', () => {
    render(<DashboardList title="Latest blocks" className="xl:col-span-2" id="blocks"><Rows /></DashboardList>);
    expect(slot('dashboard-list')).toHaveClass('xl:col-span-2', 'bg-card');
    expect(slot('dashboard-list')).toHaveAttribute('id', 'blocks');
  });
});

describe('DashboardListItem', () => {
  it('shows each slot with the super-app row look', () => {
    render(<ul><DashboardListItem media={<svg data-testid="media" />} title={<a href="#b1">Block 1</a>} tag="SM" summary="Validated by Aurora" value="12 Txs" caption="5s ago" /></ul>);
    expect(screen.getByRole('listitem')).toHaveClass('flex', 'min-h-[76px]', 'min-w-0', 'flex-col', 'gap-2', 'border-b', 'border-neutral-200', 'py-3', 'last:border-b-0', 'md:flex-row', 'md:items-center', 'md:justify-between');
    const media = slot('dashboard-list-item-media')!;
    expect(media).toHaveClass('hidden', 'size-12', 'shrink-0', 'overflow-hidden', 'rounded-full', 'border', 'border-neutral-300', 'text-neutral-300', 'md:flex', '[&>svg]:size-8');
    expect(media).toContainElement(screen.getByTestId('media'));
    const title = slot('dashboard-list-item-title') as HTMLElement;
    expect(title).toHaveClass('flex', 'min-w-0', 'items-center', 'gap-2', 'button-md', 'text-link', '[&_a]:text-link', '[&_a]:no-underline', '[&_a:hover]:underline', '[&_a:focus-visible]:outline-ring');
    expect(within(title).getByRole('link', { name: 'Block 1' })).toHaveAttribute('href', '#b1');
    expect(slot('dashboard-list-item-tag')).toHaveTextContent('SM');
    expect(slot('dashboard-list-item-tag')).toHaveClass('shrink-0', 'rounded-sm', 'bg-neutral-200', 'px-2', 'py-1', 'text-muted-foreground');
    expect(slot('dashboard-list-item-summary')).toHaveTextContent('Validated by Aurora');
    expect(slot('dashboard-list-item-summary')).toHaveClass('flex', 'min-w-0', 'items-center', 'gap-2', 'body-sm', 'text-subtle-foreground');
    expect(slot('dashboard-list-item-end')).toHaveClass('flex', 'min-w-[74px]', 'shrink-0', 'items-center', 'justify-between', 'md:flex-col', 'md:items-end');
    expect(slot('dashboard-list-item-value')).toHaveTextContent('12 Txs');
    expect(slot('dashboard-list-item-value')).toHaveClass('body-sm', 'text-foreground');
    expect(slot('dashboard-list-item-caption')).toHaveTextContent('5s ago');
    expect(slot('dashboard-list-item-caption')).toHaveClass('caption', 'text-subtle-foreground');
  });

  it('has no media, tag, summary, or end element without their props, and truncates the title', () => {
    render(<ul><DashboardListItem title="Block 2" /></ul>);
    for (const name of ['media', 'tag', 'summary', 'end']) expect(slot(`dashboard-list-item-${name}`), name).toBeNull();
    expect(screen.getByText('Block 2')).toHaveClass('min-w-0', 'truncate');
  });

  it('shows Skeletons in each part while loading', () => {
    render(<ul><DashboardListItem loading title="Block 1" /></ul>);
    expect(screen.queryByText('Block 1')).toBeNull();
    for (const name of ['media', 'title', 'summary', 'end']) {
      expect(slot(`dashboard-list-item-${name}`)?.querySelector('[data-slot="skeleton"]'), name).toBeInTheDocument();
    }
  });

  it('passes className and the li props', () => {
    render(<ul><DashboardListItem title="Block 1" className="extra" data-row="1" /></ul>);
    expect(screen.getByRole('listitem')).toHaveClass('extra', 'min-h-[76px]');
    expect(screen.getByRole('listitem')).toHaveAttribute('data-row', '1');
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `cd /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit && npx vitest run packages/ui/src/components/dashboard-list.test.tsx`
Expected: FAIL (cannot resolve `./dashboard-list`).

- [ ] **Step 3: Write the part** — create `dashboard-list.tsx`:

```tsx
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
                <span className="min-w-0 truncate">{title}</span>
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
```

- [ ] **Step 4: Run the tests to see them pass**

Run: `cd /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit && npx vitest run packages/ui/src/components/dashboard-list.test.tsx`
Expected: all PASS. If the "View all" class test fails because the kit Button `text` variant or `small` size has other class names, read `button.tsx` and use the real class names in the test (do not change `button.tsx`).

- [ ] **Step 5: Export and registry**
  - `index.ts`: add `export { DashboardList, DashboardListItem, type DashboardListItemProps, type DashboardListProps } from './components/dashboard-list';` in the alphabetical place of the other exports.
  - `scripts/registry-manifest.mjs`: add after the `line-chart` entry:

```js
  { name: 'dashboard-list', title: 'DashboardList', description: 'The super-app dashboard list: a title, a View all link, rows with media, title, tag, summary, value and caption, loading rows, and an empty state.', packages: [], uses: ['button', 'feedback-state', 'icons', 'skeleton'] },
```

Run: `cd /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit && npm run registry:manifest && npm run registry:build && npm run registry:validate && npm run registry:verify`
Expected: exit 0; `public/r/dashboard-list.json` exists.

- [ ] **Step 6: Stories** — create `apps/storybook/stories/dashboard-list.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar, BlocksFillIcon, DashboardList, DashboardListItem } from '@noders/ui-kit';

const meta = {
  title: 'Components/DashboardList',
  component: DashboardList,
  args: { title: 'Latest blocks' },
  parameters: { docs: { description: { component: 'The super-app dashboard list: a title, a View all link, and short rows. The list is as high as its rows.' } } },
} satisfies Meta<typeof DashboardList>;
export default meta;
type Story = StoryObj<typeof meta>;

function blockRows(count: number) {
  return Array.from({ length: count }, (_, index) => (
    <DashboardListItem
      key={index}
      media={<BlocksFillIcon aria-hidden="true" />}
      title={<a href={`#block-${index}`}>Block {(1_234_567 - index).toLocaleString('en-US')}</a>}
      summary="Validated by Aurora Node"
      value={`${12 + index} Txs`}
      caption={`${6 * (index + 1)}s ago`}
    />
  ));
}

const VALIDATORS = [
  { name: 'Aurora Node', stake: '12.10M', share: '3.20', superminority: true },
  { name: 'Polaris Stake', stake: '9.80M', share: '2.59', superminority: true },
  { name: 'Orion Validator', stake: '2.75M', share: '0.73', superminority: false },
  { name: 'Vega Staking', stake: '1.20M', share: '0.32', superminority: false },
];

function validatorRows() {
  return VALIDATORS.map((validator, index) => (
    <DashboardListItem
      key={validator.name}
      media={<Avatar name={validator.name} size="big" className="size-12" />}
      title={<a href={`#validator-${index}`}>{validator.name}</a>}
      tag={validator.superminority ? 'SM' : undefined}
      summary={`#${index + 1} · Commission 5%`}
      value={`${validator.stake} SOL`}
      caption={`${validator.share}% of stake`}
    />
  ));
}

export const Default: Story = { args: { viewAllHref: '#blocks', children: blockRows(6) } };

export const Validators: Story = { args: { title: 'Largest validators', viewAllHref: '#validators', children: validatorRows() } };

/** 2 lists in a grid row have the same height. */
export const SideBySide: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <DashboardList title="Latest blocks" viewAllHref="#blocks">{blockRows(6)}</DashboardList>
      <DashboardList title="Largest validators" viewAllHref="#validators">{validatorRows()}</DashboardList>
    </div>
  ),
};

export const Loading: Story = { args: { loading: true, viewAllHref: '#blocks' } };

export const Empty: Story = { args: { emptyLabel: 'No blocks available' } };
```

- [ ] **Step 7: Browser tests** — add to `tests/storybook.spec.ts`, before the test named `the app shell has 1 navigation landmark named Main at 1280 px and in the open sheet at 375 px`:

```ts
test('the DashboardList media hides at 375 px, and the page does not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto(storyUrl('components-dashboardlist--default'));
  await expect(page.locator('[data-slot="dashboard-list"]')).toBeVisible();
  await expect(page.locator('[data-slot="dashboard-list-item-media"]').first()).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('the DashboardList media is a 48 px circle at 1440 px, and a row is at least 76 px high', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(storyUrl('components-dashboardlist--default'));
  const media = page.locator('[data-slot="dashboard-list-item-media"]').first();
  await expect(media).toBeVisible();
  const box = await media.boundingBox();
  expect(box?.width).toBe(48);
  expect(box?.height).toBe(48);
  const row = await page.locator('[data-slot="dashboard-list-item"]').first().boundingBox();
  expect(row?.height ?? 0).toBeGreaterThanOrEqual(76);
});

test('2 DashboardLists side by side are in 1 row with the same height at 1440 px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(storyUrl('components-dashboardlist--side-by-side'));
  const lists = page.locator('[data-slot="dashboard-list"]');
  await expect(lists).toHaveCount(2);
  const first = await lists.nth(0).boundingBox();
  const second = await lists.nth(1).boundingBox();
  expect(first?.y).toBe(second?.y);
  expect(first?.height).toBe(second?.height);
});
```

Run: `cd /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit && npm run build-storybook && npx playwright test -c playwright.6017.local.config.ts -g "DashboardList|every story"`
Expected: all PASS.

- [ ] **Step 8: Docs**
  - `docs/ui-audit.md`: add a row for DashboardList with the source `_modules/explorer-ui/_components/dashboard-list/` (and `dashboard-list-item/`), in the table of the data parts, and 1 sentence in the differences paragraph: the list is as high as its rows (no 472 px box and no fade), and the last row has no bottom border.
  - `README.md`: add DashboardList to the list of data parts.

- [ ] **Step 9: Full checks**

Run: `cd /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit && npm run typecheck && npm test && npx playwright test -c playwright.6017.local.config.ts`
Expected: all exit 0, all tests PASS.

- [ ] **Step 10: Commit**

```bash
git -C /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit add packages/ui/src/components/dashboard-list.tsx packages/ui/src/components/dashboard-list.test.tsx packages/ui/src/index.ts scripts/registry-manifest.mjs registry.json public/r apps/storybook/stories/dashboard-list.stories.tsx tests/storybook.spec.ts docs/ui-audit.md README.md
git -C /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit commit -m "feat(dashboard-list): add the super-app dashboard list"
```

---

### Task 3: SolStat kit install and helpers

**Files:**
- Copy: `KIT/packages/ui/src/components/stat-card.tsx` → `src/components/ui/ui-kit/components/stat-card.tsx`; `KIT/packages/ui/src/components/dashboard-list.tsx` → `src/components/ui/ui-kit/components/dashboard-list.tsx` (byte copies with `cp`)
- Modify: `src/components/ui/ui-kit/README.md`
- Create: `src/lib/top-validators.ts`, `src/lib/network-path.ts`, `src/lib/validators-search.ts`
- Modify: `src/context/NetworkContext.tsx`
- Test: `tests/top-validators.test.ts`, `tests/network-path.test.ts`, `tests/validators-search.test.ts`, `tests/kit-install.test.ts`

**Interfaces:**
- Consumes: Task 1 `StatCard.icon`, Task 2 `DashboardList`, `DashboardListItem`.
- Produces:
  - `largestValidators(validators: ValidatorData[], n?: number): ValidatorData[]`
  - `topPerformers(validators: ValidatorData[], n?: number): (ValidatorData & { tvcPercent: number })[]`
  - `switchNetworkPath(pathname: string | null, network: Network): string`
  - `validatorsHref(network: Network): string` → `/${network}/validators`
  - `validatorsSearchHref(network: Network, query: string): string`

- [ ] **Step 1: Write the failing tests**

`tests/top-validators.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { largestValidators, topPerformers } from "@/lib/top-validators";
import { makeValidator } from "./fixtures/validators";

describe("largestValidators", () => {
  it("takes the n validators with the most stake, largest first", () => {
    const validators = [100, 500, 300, 900, 200].map(stake => makeValidator({ activatedStake: stake }));
    expect(largestValidators(validators, 3).map(v => v.activatedStake)).toEqual([900, 500, 300]);
  });

  it("orders equal stake by the vote key and does not change the input", () => {
    const b = makeValidator({ votePubkey: "B", activatedStake: 5 });
    const a = makeValidator({ votePubkey: "A", activatedStake: 5 });
    const input = [b, a];
    expect(largestValidators(input).map(v => v.votePubkey)).toEqual(["A", "B"]);
    expect(input).toEqual([b, a]);
  });

  it("takes 10 by default", () => {
    expect(largestValidators(Array.from({ length: 12 }, () => makeValidator()))).toHaveLength(10);
  });
});

describe("topPerformers", () => {
  it("leaves out delinquent validators and validators with no TVC", () => {
    const good = makeValidator({ tvcPercent: 90 });
    const validators = [makeValidator({ tvcPercent: 99, delinquent: true }), makeValidator({ tvcPercent: null }), makeValidator({ tvcPercent: Number.NaN }), good];
    expect(topPerformers(validators)).toEqual([good]);
  });

  it("orders by TVC, then by stake, then by the vote key", () => {
    const low = makeValidator({ votePubkey: "L", tvcPercent: 95, activatedStake: 900 });
    const smallTop = makeValidator({ votePubkey: "S", tvcPercent: 99, activatedStake: 100 });
    const bigTop = makeValidator({ votePubkey: "B", tvcPercent: 99, activatedStake: 500 });
    const tieB = makeValidator({ votePubkey: "D", tvcPercent: 99, activatedStake: 100 });
    expect(topPerformers([low, smallTop, bigTop, tieB]).map(v => v.votePubkey)).toEqual(["B", "D", "S", "L"]);
  });

  it("takes n and does not change the input", () => {
    const input = [makeValidator({ tvcPercent: 90 }), makeValidator({ tvcPercent: 99 })];
    const copy = [...input];
    expect(topPerformers(input, 1)).toHaveLength(1);
    expect(input).toEqual(copy);
  });
});
```

`tests/network-path.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { switchNetworkPath } from "@/lib/network-path";

describe("switchNetworkPath", () => {
  it.each([
    ["/mainnet", "/testnet"],
    ["/mainnet/validators", "/testnet/validators"],
    ["/mainnet/validator/Abc123", "/testnet/validator/Abc123"],
    ["/mainnet/tools", "/testnet/tools"],
    ["/mainnet/tools/validator-lookup", "/testnet/tools/validator-lookup"],
    ["/mainnet/rpc-snapshots", "/testnet/rpc-snapshots"],
    ["/mainnet/pools", "/testnet"],
    ["/mainnet/pools/jito", "/testnet"],
    ["/mainnet/validatorsx", "/testnet"],
    [null, "/testnet"],
  ])("%s goes to %s", (from, to) => {
    expect(switchNetworkPath(from, "testnet")).toBe(to);
  });
});
```

`tests/validators-search.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { validatorsHref, validatorsSearchHref } from "@/lib/validators-search";

describe("validators links", () => {
  it("gives the validators page of the network", () => {
    expect(validatorsHref("alpenglow")).toBe("/alpenglow/validators");
  });

  it.each([
    ["", "/mainnet/validators"],
    ["   ", "/mainnet/validators"],
    [" noders ", "/mainnet/validators?q=noders"],
    ["a b&c", "/mainnet/validators?q=a%20b%26c"],
  ])("search %j goes to %s", (query, href) => {
    expect(validatorsSearchHref("mainnet", query)).toBe(href);
  });
});
```

In `tests/kit-install.test.ts`: add `"dashboard-list"` to the file list of the test "keeps the client directive in the kit parts with state", and add this test:

```ts
  it("renders the kit DashboardList and the StatCard icon in Node", () => {
    expect(renderToStaticMarkup(createElement(DashboardList, { title: "Largest validators" }))).toContain("No data");
    expect(renderToStaticMarkup(createElement(StatCard, { label: "Epoch", icon: createElement("svg") }))).toContain('data-slot="stat-card-icon"');
  });
```

with `import { DashboardList } from "@/components/ui/ui-kit/components/dashboard-list";` at the top.

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/top-validators.test.ts tests/network-path.test.ts tests/validators-search.test.ts tests/kit-install.test.ts`
Expected: FAIL (the modules and the kit file do not exist).

- [ ] **Step 3: Copy the kit files**

```bash
cp /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit/packages/ui/src/components/stat-card.tsx src/components/ui/ui-kit/components/stat-card.tsx
cp /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit/packages/ui/src/components/dashboard-list.tsx src/components/ui/ui-kit/components/dashboard-list.tsx
```

Then check that each import of the 2 files (`./button`, `./feedback-state`, `./icons`, `./skeleton`, `./card`, `../lib/utils`, `../lib/format`) exists in `src/components/ui/ui-kit/`, and that `diff` of each other kit file that they import against the kit source is empty. If an imported file differs, stop and report it.

In `src/components/ui/ui-kit/README.md`, change the "Source:" line to: `- Source: noders/ui-kit, branch \`feat/dashboard-parts\`, commit \`<HEAD of feat/dashboard-parts, 7 characters>\` (2026-10-06). The branch starts from \`feat/network-switcher\`, which starts from \`feat/charts\`. It has stage 6a (LineChart, ChartContainer, ChartTooltip, chart-scale), the DataTable sticky header, the NetworkSwitcher chain look with \`DropdownMenuArrow\`, the StatCard \`icon\`, and DashboardList, which are not on \`main\` of the kit yet.` and in the "Update:" line, replace "and the chain look of the NetworkSwitcher" with "the chain look of the NetworkSwitcher, the StatCard icon, and DashboardList". Get the commit with `git -C /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit rev-parse --short HEAD`.

- [ ] **Step 4: Write the helpers**

`src/lib/top-validators.ts`:

```ts
import type { ValidatorData } from "@/lib/types";

// Byte order of the keys, so the result does not depend on the locale.
function byKey(a: ValidatorData, b: ValidatorData): number {
  return a.votePubkey < b.votePubkey ? -1 : a.votePubkey > b.votePubkey ? 1 : 0;
}

/** The n validators with the most activated stake. Equal stake: the vote key from A to Z. */
export function largestValidators(validators: ValidatorData[], n = 10): ValidatorData[] {
  return [...validators].sort((a, b) => b.activatedStake - a.activatedStake || byKey(a, b)).slice(0, n);
}

/** The n validators with the best TVC %: not delinquent and with a TVC value. Equal TVC: more stake first, then the vote key. */
export function topPerformers(validators: ValidatorData[], n = 10): (ValidatorData & { tvcPercent: number })[] {
  return validators
    .filter((v): v is ValidatorData & { tvcPercent: number } => !v.delinquent && v.tvcPercent != null && Number.isFinite(v.tvcPercent))
    .sort((a, b) => b.tvcPercent - a.tvcPercent || b.activatedStake - a.activatedStake || byKey(a, b))
    .slice(0, n);
}
```

`src/lib/network-path.ts`:

```ts
import type { Network } from "@/lib/networks";

/**
 * The same page on another network. A validator profile, the validators page, and the tools and RPC pages stay;
 * the other pages (the dashboard, the pools of mainnet) go to the dashboard of the new network.
 */
export function switchNetworkPath(pathname: string | null, network: Network): string {
  const profile = pathname?.match(/^\/[^/]+\/validator\/([^/?#]+)/);
  if (profile) return `/${network}/validator/${profile[1]}`;
  const kept = pathname?.match(/^\/[^/]+(\/(?:validators|tools|rpc-snapshots)(?:\/.*)?)$/);
  return kept ? `/${network}${kept[1]}` : `/${network}`;
}
```

`src/lib/validators-search.ts`:

```ts
import type { Network } from "@/lib/networks";

/** The validators page of the network. */
export function validatorsHref(network: Network): string {
  return `/${network}/validators`;
}

/** The validators page with the search query of the dashboard, or with no query when it is empty. */
export function validatorsSearchHref(network: Network, query: string): string {
  const q = query.trim();
  return q ? `${validatorsHref(network)}?q=${encodeURIComponent(q)}` : validatorsHref(network);
}
```

`src/context/NetworkContext.tsx`: import `switchNetworkPath` from `@/lib/network-path`, delete `validatorIdFromPath`, and make `setNetwork`:

```tsx
  const setNetwork = useCallback(
    (n: Network) => {
      router.push(switchNetworkPath(pathname, n));
    },
    [pathname, router],
  );
```

Change the route comment above `deriveNetwork` to list `/<network>` (dashboard), `/<network>/validators` (validators), and `/<network>/validator/<id>` (validator profile).

- [ ] **Step 5: Run the tests to see them pass**

Run: `npx vitest run tests/top-validators.test.ts tests/network-path.test.ts tests/validators-search.test.ts tests/kit-install.test.ts`
Expected: all PASS.

- [ ] **Step 6: Full checks**

Run: `npx vitest run && npm run lint && npx tsc --noEmit`
Expected: all PASS; lint 0 errors.

- [ ] **Step 7: Commit**

```bash
git add src/components/ui/ui-kit/components/stat-card.tsx src/components/ui/ui-kit/components/dashboard-list.tsx src/components/ui/ui-kit/README.md src/lib/top-validators.ts src/lib/network-path.ts src/lib/validators-search.ts src/context/NetworkContext.tsx tests/top-validators.test.ts tests/network-path.test.ts tests/validators-search.test.ts tests/kit-install.test.ts
git commit -m "feat(ui): add the kit dashboard parts and the list, path, and search helpers"
```

---

### Task 4: Validators page and navigation

**Files:**
- Modify: `src/components/ValidatorTable.tsx` (`initialSearch`)
- Create: `src/components/DataStatus.tsx`
- Create: `src/app/[network]/validators/page.tsx`, `src/app/[network]/validators/ValidatorsPage.tsx`
- Modify: `src/components/SiteShell.tsx`
- Modify: `src/app/[network]/validator/[identity]/ValidatorPageClient.tsx`
- Modify: `scripts/screenshots.mjs`
- Test: `tests/validator-table.test.tsx`, `tests/site-shell.test.tsx`, create `tests/validators-page.test.tsx`

**Interfaces:**
- Consumes: Task 3 `validatorsHref(network)`.
- Produces:
  - `ValidatorTable` prop `initialSearch?: string`
  - `DataStatus({ data, loading, onRefresh }: { data: ValidatorsResponse | null; loading: boolean; onRefresh: () => void })` and `DataSource({ network }: { network: Network })` from `@/components/DataStatus`
  - `ValidatorsPage({ initialSearch }: { initialSearch: string })` and `ValidatorsSearchPage()` from `src/app/[network]/validators/ValidatorsPage.tsx`

- [ ] **Step 1: Write the failing tests**

In `tests/validator-table.test.tsx`, add:

```tsx
  it("starts with initialSearch in the search input and filters the rows", () => {
    const large = makeValidator({ name: "Large", activatedStake: 3_000_000 });
    const small = makeValidator({ name: "Small", activatedStake: 1_000 });
    const html = renderToStaticMarkup(<ValidatorTable validators={[large, small]} networkStats={stats()} epochInfo={epochInfo} initialSearch="Large" />);
    expect(html).toMatch(/<input[^>]*value="Large"/);
    const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
    expect(table).toContain("Large");
    expect(table).not.toContain("Small");
  });
```

Create `tests/validators-page.test.tsx`:

```tsx
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet/validators",
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams("q=noders"),
}));

describe("validators page", () => {
  it("has the h1, the update actions, and the full table with the search of the URL", async () => {
    const { ValidatorsSearchPage } = await import("@/app/[network]/validators/ValidatorsPage");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><ValidatorsSearchPage /></NetworkProvider>);
    expect(html).toMatch(/<h1[^>]*>Solana validators<\/h1>/);
    expect(html).toContain("Refresh");
    expect(html).toContain("Validator directory");
    expect(html).toContain('id="validator-directory"');
    expect(html).toMatch(/<input[^>]*value="noders"/);
    expect(html).not.toContain('data-slot="stat-card"');
  });

  it("starts with an empty search with no query", async () => {
    const { ValidatorsPage } = await import("@/app/[network]/validators/ValidatorsPage");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><ValidatorsPage initialSearch="" /></NetworkProvider>);
    expect(html).toMatch(/<input[^>]*value=""/);
  });
});
```

Replace `tests/site-shell.test.tsx` `vi.mock` block with a path that each test sets, and add the navigation tests:

```tsx
const nav = vi.hoisted(() => ({ path: "/mainnet/pools" }));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.path,
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

/** The <a> start tags with the href. */
const linkTags = (html: string, href: string) => [...html.matchAll(new RegExp(`<a[^>]*href="${href}"[^>]*>`, "g"))].map(match => match[0]);
const isActive = (html: string, href: string) => linkTags(html, href).some(tag => tag.includes('aria-current="page"'));

async function renderShell(path: string) {
  nav.path = path;
  const { default: SiteShell } = await import("@/components/SiteShell");
  const { NetworkProvider } = await import("@/context/NetworkContext");
  return renderToStaticMarkup(<NetworkProvider><SiteShell><p>Page</p></SiteShell></NetworkProvider>);
}
```

and add these tests in the `describe("SiteShell", …)` block (keep the 2 tests that are there; they now call `renderShell("/mainnet/pools")`):

```tsx
  it("has Dashboard and Validators first in the Explore links", async () => {
    const html = await renderShell("/mainnet");
    const order = ["Dashboard", "Validators", "Stake pools", "Validator tools", "RPC &amp; snapshots"].map(text => html.indexOf(`>${text}<`));
    expect(order.every(index => index > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(linkTags(html, "/mainnet/validators").length).toBeGreaterThan(0);
  });

  it.each([
    ["/mainnet", "/mainnet"],
    ["/mainnet/validators", "/mainnet/validators"],
    ["/mainnet/validator/Abc123", "/mainnet/validators"],
  ])("marks the active link on %s", async (path, activeHref) => {
    const html = await renderShell(path);
    expect(isActive(html, activeHref)).toBe(true);
    const other = activeHref === "/mainnet" ? "/mainnet/validators" : "/mainnet";
    expect(isActive(html, other)).toBe(false);
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/validator-table.test.tsx tests/validators-page.test.tsx tests/site-shell.test.tsx`
Expected: FAIL: the `initialSearch` test, the validators page tests (module not found), and the 2 new shell tests.

- [ ] **Step 3: `initialSearch` in ValidatorTable** — add to `Props`:

```tsx
  /** The first text of the search, for example the dashboard search (?q=). */
  initialSearch?: string;
```

Change the function head and the filter state:

```tsx
export default function ValidatorTable({ validators, networkStats, epochInfo, loading = false, initialSearch = "" }: Props) {
  const searchId = useId();
  const filtersId = useId();
  const [filters, setFilters] = useState<ValidatorFilterState>(() => ({ ...DEFAULT_FILTERS, search: initialSearch }));
```

- [ ] **Step 4: DataStatus** — create `src/components/DataStatus.tsx`:

```tsx
"use client";

import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Button } from "@/components/ui/ui-kit/components/button";
import { NETWORKS, type Network } from "@/lib/networks";
import type { ValidatorsResponse } from "@/lib/types";
import { formatUpdatedTime } from "@/lib/ui-format";

/** The page actions of the dashboard and the validators page: the update time, the cache warning, and Refresh. */
export function DataStatus({ data, loading, onRefresh }: { data: ValidatorsResponse | null; loading: boolean; onRefresh: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-4">
      {data && <span className="caption text-subtle-foreground">Updated {formatUpdatedTime(data.timestamp)}</span>}
      {data?.isStale && <Badge tone="warning">Cached — RPC unreachable</Badge>}
      <Button variant="tertiary" onClick={onRefresh} loading={loading}>Refresh</Button>
    </div>
  );
}

/** The data source line at the end of the dashboard and the validators page. */
export function DataSource({ network }: { network: Network }) {
  const config = NETWORKS[network];
  return (
    <div className="flex flex-wrap justify-between gap-2 caption text-subtle-foreground">
      <span>Data source: Solana {config.label} RPC ({new URL(config.rpcUrl).host})</span>
      <span>Auto-refresh every 60s</span>
    </div>
  );
}
```

If `ValidatorsResponse` is not exported from `@/lib/types`, import it from the file that `src/hooks/useValidators.ts` imports it from.

- [ ] **Step 5: The validators page** — create `src/app/[network]/validators/ValidatorsPage.tsx`:

```tsx
"use client";

import { useSearchParams } from "next/navigation";
import ValidatorTable from "@/components/ValidatorTable";
import { DataSource, DataStatus } from "@/components/DataStatus";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Button } from "@/components/ui/ui-kit/components/button";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { useNetwork } from "@/context/NetworkContext";
import { useEpochHistory } from "@/hooks/useEpochHistory";
import { useValidators } from "@/hooks/useValidators";

/** Reads the search of the URL: the dashboard search opens /{network}/validators?q=… */
export function ValidatorsSearchPage() {
  const query = useSearchParams()?.get("q") ?? "";
  return <ValidatorsPage initialSearch={query} />;
}

/** The full validator table with its search and filters. */
export function ValidatorsPage({ initialSearch }: { initialSearch: string }) {
  const { network } = useNetwork();
  const { data, loading, error, refetch } = useValidators(network);
  useEpochHistory(data);
  const initialLoading = loading && !data;

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      <PageHeader
        title="Solana validators"
        description="Performance, participation and the people securing the network."
        className="pb-4 md:pb-4"
        actions={<DataStatus data={data} loading={loading} onRefresh={refetch} />}
      />

      {error && (
        <Alert tone="error">
          <div className="flex flex-wrap items-center gap-2">
            <span>Failed to load data: {error}</span>
            <Button variant="tertiary" size="small" onClick={refetch}>Try again</Button>
          </div>
        </Alert>
      )}

      {/* The network and the search key the table: a new network or a new search starts new filters. */}
      {(initialLoading || data) && (
        <div key={`${network}:${initialSearch}`} id="validator-directory" className="scroll-mt-16 lg:scroll-mt-14">
          <ValidatorTable
            validators={data?.validators ?? []}
            networkStats={data?.networkStats}
            epochInfo={data?.epochInfo}
            loading={initialLoading}
            initialSearch={initialSearch}
          />
        </div>
      )}

      {data && <DataSource network={network} />}
    </div>
  );
}
```

Create `src/app/[network]/validators/page.tsx`:

```tsx
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isValidNetwork, NETWORKS, NETWORK_LIST } from "@/lib/networks";
import { ValidatorsPage, ValidatorsSearchPage } from "./ValidatorsPage";

export function generateStaticParams() {
  return NETWORK_LIST.map((n) => ({ network: n.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ network: string }> }): Promise<Metadata> {
  const { network } = await params;
  if (!isValidNetwork(network)) return {};
  const label = NETWORKS[network].label;
  return {
    title: `Solana ${label} Validators — NODERS`,
    description: `Real-time Solana ${label} validator statistics: TVC%, skip rate, APY, stake distribution and more.`,
  };
}

export default async function ValidatorsRoute({ params }: { params: Promise<{ network: string }> }) {
  const { network } = await params;
  if (!isValidNetwork(network)) notFound();
  // useSearchParams needs a Suspense boundary on a static page. The fallback is the page with no search.
  return (
    <Suspense fallback={<ValidatorsPage initialSearch="" />}>
      <ValidatorsSearchPage />
    </Suspense>
  );
}
```

- [ ] **Step 6: Navigation** — in `src/components/SiteShell.tsx`:
  - Add `DashboardIcon` to the kit icon import.
  - Replace the active rules and the first item of `explore`:

```tsx
  const poolsActive = pathname.includes("/pools");
  const toolsActive = pathname.includes("/tools");
  const rpcActive = pathname.includes("/rpc-snapshots");
  // The validators page and a validator profile are in the Validators section.
  const validatorsActive = /^\/[^/]+\/(?:validators(?:\/|$)|validator\/)/.test(pathname);
  const dashboardActive = pathname === `/${network}`;

  const explore = [
    { label: "Dashboard", href: `/${network}`, active: dashboardActive, icon: <DashboardIcon aria-hidden="true" /> },
    { label: "Validators", href: validatorsHref(network), active: validatorsActive, icon: <StakingIcon aria-hidden="true" /> },
```

  (the Stake pools, Validator tools, and RPC & snapshots items stay), and import `validatorsHref` from `@/lib/validators-search`.

  In `ValidatorPageClient.tsx`, replace the back link block:

```tsx
  const validatorsPage = validatorsHref(network);
  const backToValidators = (
    <Button asChild variant="tertiary">
      <Link href={validatorsPage}>Back to validators</Link>
    </Button>
  );
```

  with `backHref={validatorsPage}`, `backLabel="Validators"`, and `onBack={softNavigate(router, validatorsPage)}` on the PageHeader, `backToValidators` in the 2 places that used `backToDashboard`, and the import of `validatorsHref`.

  In `scripts/screenshots.mjs`, add `["validators", "/mainnet/validators"],` after `["mainnet", "/mainnet"],`.

- [ ] **Step 7: Run the tests to see them pass**

Run: `npx vitest run tests/validator-table.test.tsx tests/validators-page.test.tsx tests/site-shell.test.tsx`
Expected: all PASS.

- [ ] **Step 8: Full checks**

Run: `npx vitest run && npm run lint && npx tsc --noEmit`
Expected: all PASS; lint 0 errors.

- [ ] **Step 9: Commit**

```bash
git add src/components/ValidatorTable.tsx src/components/DataStatus.tsx "src/app/[network]/validators" src/components/SiteShell.tsx "src/app/[network]/validator/[identity]/ValidatorPageClient.tsx" scripts/screenshots.mjs tests/validator-table.test.tsx tests/validators-page.test.tsx tests/site-shell.test.tsx
git commit -m "feat(ui): add the validators page and the Dashboard and Validators links"
```

---

### Task 5: The dashboard

**Files:**
- Create: `src/components/NetworkMetrics.tsx`, `src/components/DashboardHero.tsx`, `src/components/TopValidatorLists.tsx`, `src/components/NetworkCharts.tsx`
- Modify: `src/app/[network]/Dashboard.tsx`, `src/app/[network]/page.tsx` (metadata)
- Delete: `src/components/NetworkStatsBar.tsx`, `src/components/DashboardIntro.tsx`, `src/components/AnalyticsDashboard.tsx`
- Modify: `AGENTS.md`
- Test: `tests/dashboard-parts.test.tsx`, create `tests/dashboard-page.test.tsx`

**Interfaces:**
- Consumes: Task 1 `StatCard.icon`; Task 2 `DashboardList`, `DashboardListItem`; Task 3 `largestValidators`, `topPerformers`, `validatorsHref`, `validatorsSearchHref`; Task 4 `DataStatus`, `DataSource`.
- Produces: `NetworkMetrics({ stats?, epochInfo?, loading? })`, `DashboardHero()`, `TopValidatorLists({ network, validators, loading? })`, `NetworkCharts({ validators, networkStats })` (default exports).

- [ ] **Step 1: Write the failing tests** — in `tests/dashboard-parts.test.tsx`, keep the imports, the `vi.mock`, `stats`, `epochInfo`, `live`, and the 2 Alpenglow tests ("renders the Alpenglow cluster panel", and in "hides the parts that the network does not support" keep only the AlpenglowClusterPanel line). Delete the tests of `NetworkStatsBar`, `MoreNetworkMetrics`, `DashboardIntro`, `AnalyticsDashboard`, and "puts the intro first, above the page title, and the page title is an h2". Add:

```tsx
  it("renders 12 metric cards with icons, in order, with no NaN", async () => {
    const { default: NetworkMetrics } = await import("@/components/NetworkMetrics");
    const html = renderToStaticMarkup(<NetworkMetrics stats={stats} epochInfo={epochInfo} />);
    expect(html.match(/data-slot="stat-card"/g)).toHaveLength(12);
    expect(html.match(/data-slot="stat-card-icon"/g)).toHaveLength(12);
    const labels = [...html.matchAll(/data-slot="stat-card-label"[^>]*>([^<]+)</g)].map(match => match[1]);
    expect(labels).toEqual([
      "Epoch", "Active validators", "Total stake", "Average skip rate",
      "Average commission", "Block height", "Slot", "Epoch slot",
      "Current software", "Top 10 stake share", "Nakamoto coefficient", "Inflation",
    ]);
    for (const text of [
      ">800<", "42.5% · 1d 1h left", ">95<", "5 delinquent", ">410.00M<", "410,000,000 SOL", ">1.23%<", "Median 0.90%",
      ">6.5%<", "Median 7.0%", ">320,000,000<", "Blocks since genesis", ">345,000,000<", "Slots since genesis",
      ">180,000<", "of 432,000 · 252,000 remaining", ">60%<", "Of validators on current versions",
      ">24.3%<", "Of total network stake", ">19<", "Validators controlling one third of stake", ">4.50%<", "Annual inflation rate",
    ]) {
      expect(html, text).toContain(text);
    }
    // Each card has a footer, so the values of 1 row stay on 1 line.
    expect(html.match(/data-slot="stat-card-footer"/g)).toHaveLength(12);
    expect(html).not.toMatch(/NaN|undefined|>null</);
  });

  it("shows a dash, not 0%, for the current software when there is no version data", async () => {
    const { default: NetworkMetrics } = await import("@/components/NetworkMetrics");
    const html = renderToStaticMarkup(<NetworkMetrics stats={{ ...stats, latestVersions: [], versionDistribution: { unknown: 100 } }} epochInfo={epochInfo} />);
    expect(html).toContain(">—<");
    expect(html).toContain("No version data");
    expect(html).not.toContain(">0%<");
  });

  it("shows 12 loading cards with their icons and labels", async () => {
    const { default: NetworkMetrics } = await import("@/components/NetworkMetrics");
    const html = renderToStaticMarkup(<NetworkMetrics loading />);
    expect(html.match(/data-slot="stat-card"/g)).toHaveLength(12);
    expect(html.match(/data-slot="stat-card-icon"/g)).toHaveLength(12);
    expect(html.match(/aria-busy="true"/g)).toHaveLength(12);
    expect(html).toContain("Inflation");
  });

  it("renders the hero with the page h1 and a search form to the validators page", async () => {
    const { default: DashboardHero } = await import("@/components/DashboardHero");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><DashboardHero /></NetworkProvider>);
    expect(html).toContain("SolStat by NODERS");
    expect(html).toMatch(/<h1[^>]*id="dashboard-intro-heading"[^>]*>Validator performance and pool criteria, together.<\/h1>/);
    expect(html).toMatch(/<form[^>]*role="search"/);
    expect(html).toContain('aria-label="Search validators"');
    expect(html).toContain('action="/mainnet/validators"');
    expect(html).toContain('method="get"');
    expect(html).toMatch(/<input[^>]*name="q"/);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>.*Search/);
    expect(html).not.toContain('data-slot="stat-card"');
  });

  it("renders the 4 network charts always, with no toggle", async () => {
    const { default: NetworkCharts } = await import("@/components/NetworkCharts");
    const html = renderToStaticMarkup(<NetworkCharts validators={[makeValidator()]} networkStats={stats} />);
    expect(html).toMatch(/<h2[^>]*>Network distribution<\/h2>/);
    for (const title of ["Stake Distribution", "Data Center Distribution", "Software Version Distribution", "Commission Distribution"]) {
      expect(html, title).toContain(title);
    }
    expect(html).not.toContain("Show network charts");
    expect(html).not.toContain("aria-expanded");
  });

  it("renders the largest validators and the top performers with profile links and View all", async () => {
    const { default: TopValidatorLists } = await import("@/components/TopValidatorLists");
    const big = makeValidator({ name: "Big", activatedStake: 9_000_000, stakePercent: 2.5, tvcPercent: 95, inSuperminority: true, commission: 7 });
    const best = makeValidator({ name: "Best", activatedStake: 100_000, tvcPercent: 99.9, skipRate: null });
    const late = makeValidator({ name: "Late", activatedStake: 5_000_000, tvcPercent: 100, delinquent: true });
    const html = renderToStaticMarkup(<TopValidatorLists network="mainnet" validators={[best, big, late]} />);
    const largest = html.slice(html.indexOf("Largest validators"), html.indexOf("Top performers"));
    const top = html.slice(html.indexOf("Top performers"));
    expect(largest.indexOf(">Big<")).toBeLessThan(largest.indexOf(">Late<"));
    expect(largest.indexOf(">Late<")).toBeLessThan(largest.indexOf(">Best<"));
    expect(largest).toContain("9.00M SOL");
    expect(largest).toContain("2.50% of stake");
    expect(largest).toContain("#1 · Commission 7%");
    expect(largest).toContain(">SM<");
    expect(largest).toContain(`href="/mainnet/validator/${big.nodePubkey}"`);
    expect(top.indexOf(">Best<")).toBeLessThan(top.indexOf(">Big<"));
    expect(top).not.toContain(">Late<");
    expect(top).toContain("TVC 99.90%");
    expect(top).toContain("Skip rate —");
    expect(html.match(/href="\/mainnet\/validators"/g)).toHaveLength(2);
    expect(html).not.toMatch(/NaN|undefined|>null</);
  });

  it("shows the loading rows of both lists", async () => {
    const { default: TopValidatorLists } = await import("@/components/TopValidatorLists");
    const html = renderToStaticMarkup(<TopValidatorLists network="mainnet" validators={[]} loading />);
    expect(html.match(/aria-busy="true"/g)).toHaveLength(2);
    expect(html.match(/data-slot="dashboard-list-item"/g)).toHaveLength(12);
  });
```

Create `tests/dashboard-page.test.tsx`:

```tsx
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet",
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("dashboard page", () => {
  it("opens with the hero h1, then the overview h2, the loading metrics with icons, and the lists, with no table", async () => {
    const { default: Dashboard } = await import("@/app/[network]/Dashboard");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><Dashboard /></NetworkProvider>);
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    const hero = html.indexOf("Validator performance and pool criteria, together.");
    const overview = html.search(/<h2[^>]*>Network overview<\/h2>/);
    const metrics = html.indexOf('data-slot="stat-card"');
    const lists = html.indexOf("Largest validators");
    expect(hero).toBeGreaterThan(-1);
    expect(overview).toBeGreaterThan(hero);
    expect(metrics).toBeGreaterThan(overview);
    expect(lists).toBeGreaterThan(metrics);
    expect(html).toContain("Top performers");
    expect(html.match(/data-slot="stat-card-icon"/g)).toHaveLength(12);
    expect(html).toContain('action="/mainnet/validators"');
    expect(html).toContain("Refresh");
    expect(html).not.toContain("Validator directory");
    expect(html).not.toContain("Show more metrics");
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/dashboard-parts.test.tsx tests/dashboard-page.test.tsx`
Expected: FAIL (the new modules do not exist; the dashboard has the old parts).

- [ ] **Step 3: NetworkMetrics** — create `src/components/NetworkMetrics.tsx`:

```tsx
import type { ReactNode } from "react";
import { Progress } from "@/components/ui/ui-kit/components/progress";
import { StatCard, type StatCardProps } from "@/components/ui/ui-kit/components/stat-card";
import {
  AccessTimeIcon, AccountsIcon, BarChartIcon, BlocksIcon, BlocktimeIcon, CoinIcon,
  ComissionIcon, ConsensusIcon, DevtoolsIcon, TimerIcon, TrophyStarIcon, UptimeIcon,
} from "@/components/ui/ui-kit/components/icons";
import { formatEpochEta } from "@/lib/ui-format";
import type { EpochInfo, NetworkStats } from "@/lib/types";

function number(value: number): string { return value.toLocaleString("en-US"); }

const GRID = "grid grid-cols-1 gap-2 min-[23rem]:grid-cols-2 sm:gap-4 lg:grid-cols-4";

/** The 12 dashboard metrics in order, with their kit icons. The loading cards use the same list. */
const METRICS = [
  ["Epoch", <TimerIcon key="icon" />],
  ["Active validators", <AccountsIcon key="icon" />],
  ["Total stake", <CoinIcon key="icon" />],
  ["Average skip rate", <UptimeIcon key="icon" />],
  ["Average commission", <ComissionIcon key="icon" />],
  ["Block height", <BlocksIcon key="icon" />],
  ["Slot", <BlocktimeIcon key="icon" />],
  ["Epoch slot", <AccessTimeIcon key="icon" />],
  ["Current software", <DevtoolsIcon key="icon" />],
  ["Top 10 stake share", <TrophyStarIcon key="icon" />],
  ["Nakamoto coefficient", <ConsensusIcon key="icon" />],
  ["Inflation", <BarChartIcon key="icon" />],
] as const satisfies readonly (readonly [string, ReactNode])[];

type Label = (typeof METRICS)[number][0];
type Values = Pick<StatCardProps, "value" | "unit" | "footer">;

function metricValues(stats: NetworkStats, epochInfo: EpochInfo): Record<Label, Values> {
  const onLatest = stats.latestVersions.reduce((sum, version) => sum + (stats.versionDistribution[version] ?? 0), 0);
  const share = stats.totalValidators > 0 ? Math.round(onLatest / stats.totalValidators * 100) : 0;
  // With no version data (for example, validators.app does not answer), every version is "unknown": a share of 0% is not true.
  const hasVersions = stats.latestVersions.length > 0;
  return {
    "Epoch": {
      value: number(stats.epoch),
      footer: (
        <span className="flex flex-col gap-1">
          <span>{stats.epochProgress.toFixed(1)}% · {formatEpochEta(stats.epochEtaSeconds)} left</span>
          <Progress value={stats.epochProgress} aria-label="Epoch progress" />
        </span>
      ),
    },
    "Active validators": { value: number(stats.activeValidators), footer: `${number(stats.delinquentValidators)} delinquent` },
    "Total stake": { value: `${(stats.totalStake / 1_000_000).toFixed(2)}M`, unit: "SOL", footer: `${number(Math.round(stats.totalStake))} SOL` },
    "Average skip rate": { value: `${stats.avgSkipRate.toFixed(2)}%`, footer: `Median ${stats.medianSkipRate.toFixed(2)}%` },
    "Average commission": { value: `${stats.avgCommission.toFixed(1)}%`, footer: `Median ${stats.medianCommission.toFixed(1)}%` },
    "Block height": { value: number(epochInfo.blockHeight), footer: "Blocks since genesis" },
    "Slot": { value: number(epochInfo.absoluteSlot), footer: "Slots since genesis" },
    "Epoch slot": {
      value: number(epochInfo.slotIndex),
      footer: `of ${number(epochInfo.slotsInEpoch)} · ${number(epochInfo.slotsInEpoch - epochInfo.slotIndex)} remaining`,
    },
    "Current software": hasVersions
      ? { value: `${share}%`, footer: "Of validators on current versions" }
      : { value: "—", footer: "No version data" },
    "Top 10 stake share": { value: `${stats.top10StakePercent.toFixed(1)}%`, footer: "Of total network stake" },
    "Nakamoto coefficient": { value: stats.nakamotoCoefficient, footer: "Validators controlling one third of stake" },
    "Inflation": { value: `${stats.inflationRate.toFixed(2)}%`, footer: "Annual inflation rate" },
  };
}

/** The 12 metric cards of the dashboard, each with a kit icon (the super-app dashboard widget). */
export default function NetworkMetrics({ stats, epochInfo, loading = false }: { stats?: NetworkStats; epochInfo?: EpochInfo; loading?: boolean }) {
  const values = !loading && stats && epochInfo ? metricValues(stats, epochInfo) : null;
  return (
    <section aria-label="Network metrics" className={GRID}>
      {METRICS.map(([label, icon]) => (
        values ? <StatCard key={label} label={label} icon={icon} {...values[label]} /> : <StatCard key={label} label={label} icon={icon} loading />
      ))}
    </section>
  );
}
```

If an icon name is not exported from `src/components/ui/ui-kit/components/icons.tsx`, stop and report it (do not pick another icon on your own).

- [ ] **Step 4: DashboardHero** — create `src/components/DashboardHero.tsx`:

```tsx
"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useNetwork } from "@/context/NetworkContext";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { SearchInput } from "@/components/ui/ui-kit/components/search-input";
import { validatorsHref, validatorsSearchHref } from "@/lib/validators-search";

/** The opening block of the dashboard: the intro (the page h1) and the validator search, as the super-app hero search. */
export default function DashboardHero() {
  const { network } = useNetwork();
  const router = useRouter();
  // The form works without JavaScript (a GET to the validators page). With JavaScript, the router opens the page on the client.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get("q");
    router.push(validatorsSearchHref(network, typeof query === "string" ? query : ""));
  };

  return (
    <Panel aria-labelledby="dashboard-intro-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Image className="size-20 shrink-0 rounded-lg sm:size-28" src="/noders-logo.png" alt="NODERS" width={112} height={112} priority />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="overline-text text-subtle-foreground">SolStat by NODERS</span>
          <h1 id="dashboard-intro-heading" className="m-0 headline-3 text-foreground">Validator performance and pool criteria, together.</h1>
          <p className="m-0 body-base text-muted-foreground">Monitor Solana validators, compare their performance and review published stake-pool requirements. Built for validator operators, SOL delegators and pool teams.</p>
          <form role="search" aria-label="Search validators" action={validatorsHref(network)} method="get" onSubmit={onSubmit} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="dashboard-search" className="sr-only">Search validators</label>
            <div className="w-full min-w-0 sm:max-w-[560px]">
              <SearchInput id="dashboard-search" name="q" placeholder="Name, vote key, identity, or location" />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </div>
      </div>
    </Panel>
  );
}
```

- [ ] **Step 5: TopValidatorLists** — create `src/components/TopValidatorLists.tsx`:

```tsx
import Link from "next/link";
import type { ReactNode } from "react";
import ValidatorAvatar from "@/components/ValidatorAvatar";
import { validatorDisplayName } from "@/components/validator-detail/IdentitySection";
import { DashboardList, DashboardListItem } from "@/components/ui/ui-kit/components/dashboard-list";
import type { Network } from "@/lib/networks";
import { largestValidators, topPerformers } from "@/lib/top-validators";
import type { ValidatorData } from "@/lib/types";
import { formatCompactStake } from "@/lib/ui-format";
import { validatorsHref } from "@/lib/validators-search";

type RowProps = { network: Network; validator: ValidatorData; summary: string; value: string; caption: string };

function ValidatorRow({ network, validator, summary, value, caption }: RowProps) {
  return (
    <DashboardListItem
      media={<ValidatorAvatar url={validator.avatarUrl} name={validator.name} size={48} />}
      title={<Link href={`/${network}/validator/${validator.nodePubkey}`}>{validatorDisplayName(validator)}</Link>}
      tag={validator.inSuperminority ? "SM" : undefined}
      summary={summary}
      value={value}
      caption={caption}
    />
  );
}

/** The 2 short lists of the dashboard: the largest validators and the top performers, each with View all to the validators page. */
export default function TopValidatorLists({ network, validators, loading = false }: { network: Network; validators: ValidatorData[]; loading?: boolean }) {
  const viewAll = (content: ReactNode) => <Link href={validatorsHref(network)}>{content}</Link>;
  return (
    <div className="grid grid-cols-1 gap-2 sm:gap-4 xl:grid-cols-2">
      <DashboardList title="Largest validators" emptyLabel="No validators" loading={loading} renderViewAll={viewAll}>
        {largestValidators(validators).map((v, index) => (
          <ValidatorRow
            key={v.votePubkey}
            network={network}
            validator={v}
            summary={`#${index + 1} · Commission ${v.commission}%`}
            value={`${formatCompactStake(v.activatedStake)} SOL`}
            caption={`${v.stakePercent.toFixed(2)}% of stake`}
          />
        ))}
      </DashboardList>
      <DashboardList title="Top performers" emptyLabel="No performance data" loading={loading} renderViewAll={viewAll}>
        {topPerformers(validators).map((v, index) => (
          <ValidatorRow
            key={v.votePubkey}
            network={network}
            validator={v}
            summary={`#${index + 1} · Skip rate ${v.skipRate != null ? `${v.skipRate.toFixed(2)}%` : "—"}`}
            value={`TVC ${v.tvcPercent.toFixed(2)}%`}
            caption={`${formatCompactStake(v.activatedStake)} SOL`}
          />
        ))}
      </DashboardList>
    </div>
  );
}
```

- [ ] **Step 6: NetworkCharts** — create `src/components/NetworkCharts.tsx` from `AnalyticsDashboard.tsx`: the same imports (without `Button`, `useState`, and `DashboardIntro`), the same `ChartPanel`, and:

```tsx
/** The 4 distributions of the network. They always show on the dashboard. */
export default function NetworkCharts({ validators, networkStats }: Props) {
  const charts = useMemo(() => ({
    stake: stakeDistribution(validators),
    dataCenter: dataCenterDistribution(validators),
    version: versionDistribution(networkStats),
    commission: commissionDistribution(validators),
  }), [validators, networkStats]);

  return (
    <section aria-labelledby="network-charts-heading" className="flex flex-col gap-2 sm:gap-4">
      <h2 id="network-charts-heading" className="m-0 headline-4 text-foreground">Network distribution</h2>
      <div className="grid grid-cols-1 gap-2 sm:gap-4 md:grid-cols-2">
        <ChartPanel title="Stake Distribution" data={charts.stake} />
        <ChartPanel title="Data Center Distribution" data={charts.dataCenter} empty="No data center information available" />
        <ChartPanel title="Software Version Distribution" data={charts.version} />
        <ChartPanel title="Commission Distribution" data={charts.commission} />
      </div>
    </section>
  );
}
```

Then delete `src/components/AnalyticsDashboard.tsx`, `src/components/NetworkStatsBar.tsx`, and `src/components/DashboardIntro.tsx` (`git rm`). Search `src` and `tests` for each old name; no import may stay.

- [ ] **Step 7: Dashboard** — replace `src/app/[network]/Dashboard.tsx`:

```tsx
"use client";

import { useValidators } from "@/hooks/useValidators";
import { useEpochHistory } from "@/hooks/useEpochHistory";
import { useAlpenglowLive } from "@/hooks/useAlpenglowLive";
import { useNetwork } from "@/context/NetworkContext";
import AlpenglowClusterPanel from "@/components/AlpenglowClusterPanel";
import DashboardHero from "@/components/DashboardHero";
import { DataSource, DataStatus } from "@/components/DataStatus";
import NetworkCharts from "@/components/NetworkCharts";
import NetworkMetrics from "@/components/NetworkMetrics";
import TopValidatorLists from "@/components/TopValidatorLists";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Button } from "@/components/ui/ui-kit/components/button";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { NETWORKS } from "@/lib/networks";

/** The network dashboard, as the super-app explorer dashboard: the hero, the metrics, the short lists, and the charts. */
export default function Dashboard() {
  const { network } = useNetwork();
  const { data, loading, error, refetch } = useValidators(network);

  // Track epoch history in localStorage
  useEpochHistory(data);

  // Alpenglow live data — alpenglow only
  const { data: agLive } = useAlpenglowLive(NETWORKS[network].alpenglowLive);

  const initialLoading = loading && !data;

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      {/* The opening introduction has the page h1, so the overview title is an h2. */}
      <DashboardHero />

      <PageHeader
        headingLevel={2}
        title="Network overview"
        description={`Live data of the Solana ${NETWORKS[network].label} cluster.`}
        className="pb-4 md:pb-4"
        actions={<DataStatus data={data} loading={loading} onRefresh={refetch} />}
      />

      {error && (
        <Alert tone="error">
          <div className="flex flex-wrap items-center gap-2">
            <span>Failed to load data: {error}</span>
            <Button variant="tertiary" size="small" onClick={refetch}>Try again</Button>
          </div>
        </Alert>
      )}

      {(initialLoading || data) && <NetworkMetrics stats={data?.networkStats} epochInfo={data?.epochInfo} loading={initialLoading} />}

      {network === "alpenglow" && agLive && agLive.cluster && <AlpenglowClusterPanel agLive={agLive} />}

      {(initialLoading || data) && <TopValidatorLists network={network} validators={data?.validators ?? []} loading={initialLoading} />}

      {data && <NetworkCharts validators={data.validators} networkStats={data.networkStats} />}

      {data && <DataSource network={network} />}
    </div>
  );
}
```

In `src/app/[network]/page.tsx`, change the metadata to:

```tsx
  return {
    title: `Solana ${label} Dashboard — NODERS`,
    description: `Solana ${label} network dashboard: epoch, stake, skip rate, decentralization, top validators and distributions.`,
  };
```

- [ ] **Step 8: Run the tests to see them pass**

Run: `npx vitest run tests/dashboard-parts.test.tsx tests/dashboard-page.test.tsx`
Expected: all PASS.

- [ ] **Step 9: AGENTS.md** — in "Routes", replace the first 2 items with:

```markdown
- `src/app/[network]/page.tsx` → `Dashboard.tsx` — Network dashboard: `DashboardHero` (intro and validator search), `NetworkMetrics` (12 kit StatCards with icons), `TopValidatorLists` (kit DashboardList: largest validators, top performers), `NetworkCharts`
- `src/app/[network]/validators/` — Validators page: the full `ValidatorTable`; `?q=` sets the first search
- `src/app/[network]/validator/[identity]/` — Individual validator pages
  - `page.tsx` (server) → `ValidatorPageClient.tsx` (client) → `ValidatorDetail` component
  - Trillium data fetched client-side via `useTrillium` hook (mainnet only)
```

In "UI kit", in the "Shell:" line, change the sidebar links to "Dashboard, Validators, Stake pools, Validator tools, RPC & snapshots", and add to "Shared UI libs": `src/lib/top-validators.ts` (dashboard lists), `src/lib/network-path.ts` (network change path), `src/lib/validators-search.ts` (validators links).

- [ ] **Step 10: Full checks**

Run: `npx vitest run && npm run lint && npx tsc --noEmit && npm run build`
Expected: all PASS; lint 0 errors; the build lists `/[network]/validators`.

- [ ] **Step 11: Commit**

```bash
git add -A src/components src/app AGENTS.md tests/dashboard-parts.test.tsx tests/dashboard-page.test.tsx
git commit -m "feat(ui): build the network dashboard with metric icons, top validator lists, and charts"
```
