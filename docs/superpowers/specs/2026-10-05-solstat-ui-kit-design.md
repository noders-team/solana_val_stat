# SolStat on the Noders UI kit

- Date: 2026-10-05
- Status: approved design. The user gave the decisions in chat on 2026-10-05 (worktree, kit sidebar shell, Solana theme dark only, kit LineChart, local wallet parts, sticky table header in the kit) and asked to write the spec and implement it without stops.
- Scope: rewrite the UI of SolStat with the Noders UI kit and the Solana network theme. The data layer does not change.
- Base: the inventory `2026-10-05-solstat-ui-inventory.md` (the feature parity checklist), the kit README (`packages/ui/README.md` of `noders/ui-kit`), and the kit specs `2026-10-05-charts-design.md` and `2026-10-05-data-table-sticky-header-design.md`.

## 1. Purpose

SolStat must look and behave like the other Noders applications. It must use the parts of the Noders UI kit (a shadcn registry) with the Solana theme, and keep all features, texts, URLs, and data of today.

### 1.1 Success criteria

1. Each item of the inventory exists after the rewrite, or section 9 names it as removed or changed.
2. `npm test`, `npm run lint` (0 errors), and `npm run build` pass.
3. Screenshots of each route at 375 px and 1440 px show no horizontal page scroll, no text that overlaps, and the Solana theme (black background, Inter and Space Grotesk fonts, the purple accent). A Playwright script makes the screenshots (section 11.3).
4. Each control works with a keyboard: the sidebar links, the network switcher, the wallet menu, the table sort buttons and rows, the filters, the tabs, the dialogs, and the sheets.
5. The UI uses kit parts for each need that a kit part covers. Local parts exist only for the gaps of section 6, and they use the kit tokens.
6. `src/app/globals.css` has only the kit imports, the font variables, and the rules of section 4.3. All old class groups are removed.

### 1.2 Decisions

| Topic | Decision |
|---|---|
| Workspace | Git worktree `.claude/worktrees/solstat-ui-kit`, branch `worktree-solstat-ui-kit`, from `main` (`9d45335`). |
| Kit install | The shadcn CLI copies the kit files into `src/components/ui/ui-kit/` from the registry build of the kit branch `feat/charts` (commit `956bab7`), through a local HTTP server. The files are generated: do not change them by hand. |
| Theme | `data-network="solana"` on `<html>`. Dark only. The light theme, the theme toggle, and the inline theme script are removed. |
| Fonts | `next/font/google` Inter and Space Grotesk. Their family names go into `--Body-font-family` and `--Headline-font-family`. Geist is removed. |
| Shell | Kit `AppShell` with `Sidebar` (logo, `NetworkSwitcher`, nav links), `TopBar` (logo below 1024 px, wallet button), and `Footer`. |
| Charts | The TVC batch chart is the kit `LineChart`. The other bars are local parts made from the kit tokens (section 6). |
| Wallet | Local parts in SolStat, made from kit parts (section 6.2). |
| Tables | Kit `DataTable` with `stickyHeader` for the validator table. Cards below 768 px (`cardsBelow="md"`). |
| Data | `src/lib`, `src/app/api`, `src/hooks`, and `src/context` do not change, except the 2 changes of section 8. |
| Copy | The texts of the inventory stay. New texts use the same style. |
| Dependencies | Only the packages that the kit items install (radix-ui, class-variance-authority, clsx, tailwind-merge, @tanstack/react-table, cmdk, sonner, react-hook-form). No other new package. |

## 2. Facts

- SolStat: Next.js 16.1.6 App Router, React 19.2, Tailwind CSS 4, TypeScript, Vitest 2 (`environment: "node"`, `tests/**/*.test.ts`). The `@/*` path alias is `./src/*`.
- The kit registry items put their files at `@ui/ui-kit/...`. The shadcn CLI maps `@ui` to the `ui` alias of `components.json`. The kit files import each other with relative paths (`./button`, `../lib/utils`).
- The shadcn CLI removes `'use client'` when `rsc` is `false`. SolStat must use `rsc: true`.
- The kit theme sets `--Body-font-family: Inter` and `--Headline-font-family: Space Grotesk` on `[data-network="solana"]` and expects the fonts from Google Fonts links. `next/font` gives other family names.
- The kit Solana theme is dark (`color-scheme: dark`, `--Background-body: #000000`, `--Background-paper: #121212`, accent `#9645FE`, chart `#5AF094`).
- The kit `TopBar` is sticky: 64 px high below 1024 px, 56 px from 1024 px. Anchor targets need `scroll-mt-16 lg:scroll-mt-14`.
- The kit `NetworkSwitcher` takes `{ id, name, logo?, type: 'mainnet' | 'testnet' }`.
- The kit `DataTable` sorts ascending first (`sortDescFirst: false`).
- The tests that render UI use `renderToStaticMarkup` in Node (inventory, "Tests that touch UI").
- `VALIDATORS_APP_TOKEN` is optional at build time: without it, the server uses cached identities and logs a warning.

## 3. Kit installation

### 3.1 Files

- `components.json` at the repository root:
  ```json
  {
    "$schema": "https://ui.shadcn.com/schema.json",
    "style": "new-york",
    "rsc": true,
    "tsx": true,
    "tailwind": { "config": "", "css": "src/app/globals.css", "baseColor": "neutral", "cssVariables": true, "prefix": "" },
    "aliases": { "components": "@/components", "ui": "@/components/ui", "utils": "@/lib/utils", "lib": "@/lib", "hooks": "@/hooks" },
    "iconLibrary": "lucide",
    "registries": {
      "@noders": {
        "url": "https://raw.githubusercontent.com/noders-team/ui-kit/main/public/r/{name}.json",
        "headers": { "Authorization": "Bearer ${GITHUB_TOKEN}" }
      }
    }
  }
  ```
- The kit files land in `src/components/ui/ui-kit/` (`components/`, `lib/`, `styles/`).
- `src/components/ui/ui-kit/README.md` (written by hand, the only hand-written file there): "Generated by the shadcn CLI from the @noders registry. Do not change these files. Update them with `npx shadcn@latest add @noders/<item> --overwrite`. Installed from noders/ui-kit branch feat/charts, commit 956bab7, on 2026-10-05."

### 3.2 Procedure

1. In `noders/ui-kit` (branch `feat/charts`), run `npm run registry:build`, then serve `public/r` on `http://127.0.0.1:6018`.
2. In `components.json`, set the `@noders` URL to `http://127.0.0.1:6018/{name}.json` and remove `headers`, for the install only.
3. Run `npx shadcn@latest add` with these items: `@noders/theme @noders/network-solana @noders/format @noders/chart-scale @noders/icons @noders/button @noders/skeleton @noders/card @noders/input @noders/badge @noders/tabs @noders/copy-button @noders/address-display @noders/feedback-state @noders/spinner @noders/tooltip @noders/popover @noders/dropdown-menu @noders/dialog @noders/sheet @noders/toast @noders/alert @noders/progress @noders/amount @noders/time-ago @noders/status-chip @noders/avatar @noders/entity-identity @noders/chip-list @noders/panel @noders/detail-list @noders/stat-card @noders/code-block @noders/accordion @noders/view-more @noders/data-table @noders/data-table-cells @noders/pagination @noders/breadcrumb @noders/page-container @noders/page-header @noders/footer @noders/network-switcher @noders/sidebar @noders/top-bar @noders/app-shell @noders/label @noders/search-input @noders/checkbox @noders/switch @noders/segmented-control @noders/select @noders/amount-input @noders/chart @noders/line-chart`. Answer "no" to any question that changes an existing file outside `src/components/ui/ui-kit/`, except `package.json`.
4. Restore the GitHub URL and the headers in `components.json`. Stop the server.
5. Check that the kit components keep `'use client'`.

### 3.3 If the CLI does not work

If the shadcn CLI cannot install from the local server, copy the files of the registry items (the `files[].content` of each `public/r/<item>.json`) to their targets with a script, and add the npm packages of each item (`dependencies`) with `npm install`. The result must be the same file tree as 3.1.

## 4. Theme, fonts, and global CSS

### 4.1 `src/app/layout.tsx`

- `next/font/google`: `Inter({ subsets: ['latin'], variable: '--font-inter' })` and `Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk' })`.
- `<html lang="en" data-network="solana" className={`${inter.variable} ${spaceGrotesk.variable}`}>`. No inline theme script, no `suppressHydrationWarning` for the theme.
- `<body>`: `bg-background text-foreground font-body antialiased`.
- The metadata of today stays.
- `<Providers><SiteShell>{children}</SiteShell></Providers>`.

### 4.2 `src/app/providers.tsx`

`Suspense` > `NetworkProvider` > `SolanaWalletProvider` > kit `TooltipProvider` > children, and the kit `<Toaster />` once.

### 4.3 `src/app/globals.css`

```css
@import "tailwindcss";
@import "../components/ui/ui-kit/styles/base.css";
@import "../components/ui/ui-kit/styles/theme.css";
@import "../components/ui/ui-kit/styles/networks/solana.css";

/* next/font gives its own family names. */
html[data-network="solana"] {
  --Body-font-family: var(--font-inter);
  --Headline-font-family: var(--font-space-grotesk);
}
```

Other rules only when a kit part cannot do it, each with a comment that gives the reason. The old token block, the dark override, and all old class groups (inventory, "globals.css") are removed.

## 5. App shell

`src/components/SiteShell.tsx` (client):

- `AppShell` with `sidebar`, `topBar`, `footer`, and the page as children. The default `PageContainer` padding.
- `Sidebar` > `SidebarHeader`: the logo link to `/{network}`: `/noders-logo.png` (32 px, round) and "SolStat" (`headline-5`).
- Below the header: `NetworkSwitcher` with the options of `NETWORK_LIST` (`id` = key, `name` = label, `type`: `'mainnet'` for mainnet, `'testnet'` for testnet and Alpenglow) and `onValueChange` = `setNetwork` of `NetworkContext` (it keeps the current route rules). `className="w-full"`.
- `SidebarContent` > `NavGroup title="Explore"`: `NavLink`s (with `asChild` and `next/link`): Validators (`/{network}`), Stake pools (`/{network}/pools`, only when `supportsPools`), Validator tools (`/{network}/tools`), RPC & snapshots (`/{network}/rpc-snapshots`). `active` from the pathname, with the rules of `AppHeader` today. Icons from the kit icons (choose the nearest names, for example `StakingIcon`, `BlocksIcon`, `SettingsIcon`, `RpcStatusIcon`).
- `NavGroup title="Resources"`: NODERS, Source code, Solana documentation, with `external`.
- `TopBar`: `logo` = the same logo link, `actions` = `ConnectWalletButton`.
- `Footer`: `logo`, `description` = the tagline of today and the sources line, `columns` = Explore and Resources (the same links), `copyright` = "© {year} NODERS LLC".
- Removed: `AppHeader`, `AppFooter`, `RouteFrame`, `ThemeToggle`, `NetworkSelector`, `--app-header-height`.

## 6. Local parts (kit gaps)

Each local part is in `src/components/local-ui/` (wallet parts in `src/components/wallet/`), uses `cn()` from `@/components/ui/ui-kit/lib/utils` and the kit tokens (`bg-card`, `text-subtle-foreground`, `bg-status-success`, `bg-chart-1`, …), has `data-slot`, and has no hard-coded color. They are candidates for the kit.

### 6.1 Data visuals

| Part | Use | Look and behavior |
|---|---|---|
| `BarList` | The 4 network charts | `items: { label: string; value: number; sub?: string; tone?: 'chart' \| 'muted' }[]`, `max: number`, `formatValue`. Each row: "#i" (`text-subtle-foreground`, mono), the label (truncates), the value or `sub` at the end, and a 6 px bar (`bg-neutral-200` track, `bg-chart-1` or `bg-neutral-500` fill, radius 2 px, at least 1 % wide). A list (`ol`). |
| `MetricBar` | Skip rate in the table, Trillium performance scores | `value: number \| null`, `max` (default 100), `tone: StatusTone`, `label` (the text after the bar), `width` (default 64 px). A track and a fill in the tone color (`bg-status-success` / `-warning` / `-error`, `bg-neutral-500` for neutral). `null` shows "N/A". `role="img"` with an `aria-label` that has the value. |
| `StackedBar` | `StakeSources` | `segments: { id, label, value, color }[]`. Each segment width is an inline `style={{ width: '<n>%' }}` (the test counts `width:10%`). A legend as a kit `DetailList` with color squares. |
| `ComparisonBar` | `NetworkComparison` | A track with the value fill and a median marker (2 px line, `bg-foreground`), and the text "x pp above/below median". |
| `ValidatorAvatar` | All validator avatars | The kit `Avatar` with the URL rules of today (https upgrade, the `/api/validator-logo/{id}` proxy). Sizes 28 → `small`, 36 → `default`, 48 → `big`. |

### 6.2 Wallet

| Part | Behavior |
|---|---|
| `WalletPicker` | The list of the installed and loadable wallets of `useWallet().wallets` as kit `Button`s (`variant="tertiary"`, the wallet icon as `startIcon`). Empty: "No wallets detected." and a link "Install Phantom". `onSelect(name)` calls `select(name)`. Used by `ConnectWalletButton` and `StakeForm`. |
| `ConnectWalletButton` | Not connected: kit `Button` "Connect wallet" (`variant="accent"`, `loading` while connecting with "Connecting…") that opens a kit `Popover` with `WalletPicker`. Connected: a `DropdownMenu` trigger (`Button variant="tertiary"`) with a success dot, the address 4…4, and "{bal} SOL". Menu: label "Wallet balance" (4 dp, the full address with `AddressDisplay`), label "Active stakes (x SOL total)" with 1 row for each stake account (status dot in the tone: active success, activating warning, deactivating `status-no`, inactive neutral; the validator name; the SOL), empty "No active stake accounts", the NODERS recommendation (when no stake account delegates to NODERS: `ValidatorAvatar`, "NODERS", "x% comm. · y% APY", a menu item link "Stake with NODERS" to `/{network}/validator/{NODERS identity}`), separator, "Copy address" (copies, then the toast "Address copied"), "Disconnect" (destructive text color). The data of `/api/wallet`: on connect, every 30 s, and when the menu opens. The validator names and NODERS come from `useValidators(network, { enabled: connected })`. |

## 7. Pages

All pages use `PageHeader` for the title, the description, the back link or the breadcrumbs, and the actions. Each section is a kit `Panel` unless this section says other. The loading states use kit `Skeleton` or the `loading` prop of a kit part (no `BrandLoader`). The error states use `ErrorState` (a whole page) or `Alert tone="error"` (a part of a page), with the texts of the inventory. Numbers use the helpers of section 8.1.

### 7.1 Validators (`/[network]`, `Dashboard.tsx`)

1. `PageHeader`: title "Solana validators", description "Performance, participation and the people securing the network.", actions: `Button asChild` "Find a validator" (`#validator-directory`), the text "Updated {time}" (`caption text-subtle-foreground`), `Badge tone="warning"` "Cached — RPC unreachable" when `data.isStale`, `Button` "Refresh" (`loading` while it loads). The wallet button is in the TopBar.
2. Error: `Alert tone="error"` "Failed to load data: {error}" with a `Button` "Try again".
3. First load: the parts below with `loading` (StatCard, DataTable).
4. `NetworkStatsBar`: 4 `StatCard`s in a grid (1 column, 2 from 640 px, 4 from 1024 px): Epoch (value "Epoch N", footer "x% · ETA left", a kit `Progress` of the epoch in the `chart` slot or below), Active validators (footer "n delinquent"), Total stake (value "x.xxM", unit "SOL", footer "Inflation …", exact value in `title`), Average skip rate (footer "Median …"). Then an `Accordion` item "More network metrics" with a `DetailList` (Average commission, Block height / Slot, Epoch slots, Latest software).
5. `AnalyticsDashboard`: `DashboardIntro` as a `Panel` (logo, "SolStat by NODERS", the h2 and the copy of today, 2 `StatCard`s: Top 10 stake share, Nakamoto coefficient). A `Button variant="tertiary"` "Show network charts" / "Hide network charts" (`aria-expanded`). Open: a grid of 4 `Panel`s (1 column, 2 from 768 px) with `BarList`: Stake Distribution, Data Center Distribution (with its empty text), Software Version Distribution (latest versions `tone="chart"`, the others `muted`), Commission Distribution.
6. Alpenglow cluster panel: `Panel title="Alpenglow Cluster"` with `actions`: `Badge` consensusType, `Badge tone="warning"` "live data delayed", the Trillium logo link. 5 `StatCard`s. Up to 3 anomaly rows: `StatusChip` (critical or high: error; medium or warning: warning; else neutral), the message, "· {leaderName}".
7. `ValidatorTable` (section 7.2) with `id="validator-directory"` and `scroll-mt-16 lg:scroll-mt-14`.
8. The source line: "Data source: Solana {label} RPC ({host})" and "Auto-refresh every 60s" (`caption text-subtle-foreground`).
9. `ValidatorModal` is not opened from the wallet menu any more (section 9).

### 7.2 Validator table (`ValidatorTable.tsx`)

- A `Panel title="Validator directory"` with the count "{n} validators ({named} named)" and the weighted-mode note.
- Toolbar: kit `SearchInput` (label "Search validators", placeholder "Name, vote key, or location"), kit `Checkbox label="Include delinquent"`, `Button variant="tertiary"` "Show filters" / "Hide filters" with a `Badge` of the active filter count (`aria-expanded`, `aria-controls`).
- Filters (open): Commission, Stake size, and Superminority as kit `SegmentedControl` (`size="small"`) with the options of the inventory; Version and Country as kit `Select` (option "All" and the dynamic options with their counts); `Button variant="text"` "Reset all filters".
- The filter, search, sort, page, and option logic is in `src/lib/validator-filters.ts` (pure functions with tests): `filterValidators(validators, state)`, `versionOptions(validators, 8)`, `countryOptions(validators, 12)`, `activeFilterCount(state)`, `countryOf(dataCenterKey)`, `locationOf(dataCenterKey)`.
- `DataTable` with `stickyHeader`, `cardsBelow="md"`, controlled `sorting` (default `activatedStake` desc), controlled `pagination` (50 rows), `onRowClick` → `ValidatorModal`, `getRowId` = vote key, `caption` "Validator directory", `empty` = `EmptyState` "No validators match" with the description "Change the search or the filters." and the action "Reset all filters".
- `Pagination` below the table when there is more than 1 page.
- Columns in `src/components/validator-table/columns.tsx` (all with `enableSorting: true` except Version and Status; `meta.hideBelow` as the inventory: sm → `sm`, md → `md`, lg → `lg`):
  - `#`: kit `RankCell` with the index on the page.
  - Validator: `ValidatorAvatar` + name (or `truncateKey(vote)`) + `Badge tone="warning" size="small"` "SM" in superminority + `Badge` score when totalScore ≥ 8 + `truncateKey(vote)` (mono, `text-subtle-foreground`) + the location (`caption`). Delinquent rows: `opacity-60` on the cell content.
  - Stake, Stake %, Comm. (warning text > 10), Est. APY (tone of 8.2; not in the weighted mode), TVC % / Vote efficiency (tone; "-" with a `Tooltip` in the weighted mode), Credits / Reward credits with the delta as kit `ChangeCell` (`percent`; the kit takes a ratio, so pass the percent / 100), Skip Rate as `MetricBar`, Version (warning when outdated, `text-primary` when it is the reference), Status as `StatusChip` with the map `{ active: success "active", delinquent: error "delinquent" }`.
- The sort order follows the kit rule (ascending first). The old "new column starts descending" rule is removed (section 9).

### 7.3 Validator modal (`ValidatorModal.tsx`)

Kit `Dialog` with `DialogContent` (`className="max-w-5xl"`), `DialogTitle` = the validator name, `aria-describedby={undefined}`. The content is `ValidatorDetail` in the modal mode. The data loading of today stays (`/api/validator/{nodePubkey}` with an abort, `useTrillium`). The kit Dialog is full screen below 640 px.

### 7.4 Validator profile (`/[network]/validator/[identity]`)

- `PageHeader`: title = the validator name (or "Validator profile" while it loads), `backHref` `/{network}` with `backLabel` "Dashboard", actions: `Button asChild` "Check stake pools" (mainnet), "Updated {time}", `Badge tone="warning"` "Cached data", `Button` "Refresh".
- Error: `ErrorState` "Validator not found" or "Failed to load validator data" with the action link "Back to dashboard".
- `loading.tsx`: `Skeleton`s with the page shape and `aria-busy`, and the hidden text "Loading validator profile…".

### 7.5 `ValidatorDetail` (split into `src/components/validator-detail/`)

`ValidatorDetail.tsx` keeps its props and composes these section files:

| File | Content |
|---|---|
| `IdentitySection.tsx` | `ValidatorAvatar` (big), h2 name, `StatusChip` active/delinquent, `Badge` "superminority", `Badge` `v{version}` (warning when outdated), website link, location, `AddressDisplay` Vote and Identity, an explorer `DropdownMenu` "Explorers" (Solscan, Solana.fm, Beach, Val.app as link items), "Full details" (modal), `Button` "Stake SOL" / "Cancel". |
| `WarningsSection.tsx` | 1 kit `Alert` for each warning (danger → error, warning → warning, info → info), with the rules of the inventory. |
| `MetricsSection.tsx` | The primary metrics as `StatCard`s in a grid (1, 2 from 640 px, 4 from 1024 px). A help text shows in a kit `Tooltip` on an info icon button next to the label. The color of a value uses the tone class of 8.2. The comparison line is the `footer`. |
| `TrilliumSections.tsx` | The stale `Alert`, the compact loading line, A (Revenue & APY), B (Jito & Programs, badges as `Badge`), C (Performance Scores with `MetricBar`), D (`StakeSources`), as `Panel`s with `StatCard`s or `DetailList`. Anchor ids `overview`, `rewards`, `delegation-programs` with `scroll-mt-16 lg:scroll-mt-14`. |
| `InfrastructureSection.tsx` | E as an `Accordion` item with a `DetailList` and `AddressDisplay`; F (Trillium epoch history) as an `Accordion` item with a `DataTable` (`cardsBelow={false}`). |
| `AlpenglowSections.tsx` | The 3 Alpenglow panels with `StatCard`s and `DetailList`. |
| `HistorySections.tsx` | "Epoch statistics" (`EpochCarousel`), "TVC Batch Performance" (`TvcBatchChart`), "Epoch Performance History" (`Accordion` + `DataTable`), Leader Slots (`DetailList`). |

The anchor nav of the page: a row of `Button variant="text" asChild` links "Overview", "Rewards", "Delegation programs". `NetworkComparison` and `StakeSources` stay in `ValidatorInsights.tsx` (the tests import them from there) and use `ComparisonBar` and `StackedBar`. `EpochRibbon` is removed (section 9). `getClientTypeName` moves to `src/lib/client-types.ts`.

### 7.6 `EpochCarousel.tsx`

Kit `Tabs` (`TabsList aria-label="Epochs"`, 1 `TabsTrigger` for each epoch "E{id}" with the state text), the ← → `Button`s (`size="icon"`, `aria-label` "Previous epoch" / "Next epoch"), the panel heading "Epoch N" and "Live…" or "Completed epoch", the metrics as `StatCard`s with the delta in the footer, "Not recorded" for a missing value, and the source caption. Swipe and the slide animation are removed. `selectEpochs` stays exported. The test strings of the inventory stay.

### 7.7 `TvcBatchChart` (`ValidatorCharts.tsx`)

`batchPerformance` moves to `src/lib/tvc-batches.ts` (the test import changes). `TvcBatchChart({ batches })` renders the kit `LineChart`:
- `aria-label` "Interval TVC compared with the network best", 1 series `{ id: 'tvc', label: 'TVC', data: points.map(p => ({ x: p.timestamp, y: p.percent })) }`;
- `yDomain={['auto', 100]}`, `curve={false}`, `referenceLines={[{ y: 100, label: '100%' }]}`;
- `formatX` and `formatTooltipTitle`: UTC "HH:MM" (`Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })`), `formatY` 2 decimals + "%", `formatValue` 2 decimals + "%", `xAxisLabel` "Time (UTC)";
- `renderTooltip`: kit `ChartTooltip` with the title and 2 more rows "Earned" and "Network best" (interval credits), or "Counter reset or missing interval reference" when the percent is `null`;
- a caption below: "Compared with the highest credit gain over the same interval · Dashed line: 100% · Missing intervals break the line". `CreditChart` is removed.

### 7.8 `StakeForm.tsx`

Kit parts: `WalletPicker` (not connected), `Alert tone="warning"` for testnet and superminority, a `DetailList` (Balance, Commission, Est. APY), kit `AmountInput` (`decimals={9}`, `denom="SOL"`, `max` = balance − 0.01 SOL in lamports, label "Amount", description "Min {STAKE_RENT_EXEMPT} SOL"), the hints as the field description or error, `Alert tone="error"` for an error, `Button variant="accent"` with the step texts of today, `Button variant="tertiary"` "Cancel". Success: `Alert tone="success"` "Stake Successful!", the Solscan link, "Close". The transaction logic does not change (`buildStakeTransaction`, the double-submit ref, the reset on a network change). The amount goes to the logic as a number of SOL, as today.

### 7.9 Stake pools (`/[network]/pools`)

- `PageHeader` title "Stake pools" and the description. The mode is a kit `SegmentedControl` ("Catalogue", "Check a validator").
- Catalogue: loading `Skeleton` cards; error `Alert tone="error"` with "Try again"; `PoolCatalogueTable`: `SearchInput` (label "Search pools"), the count text, a grid of kit `Card`s (1 column, 2 from 640 px, 3 from 1024 px): logo (`img`, the wide and wordmark variants stay), title link, the eyebrow, the description, a `DetailList` TVL and Validators, the participation text, link `Button`s (`variant="text"`), "View pool profile", `Button variant="tertiary"` "{n} tracked criteria · View criteria", the footer review line (`Badge tone="warning"` "Needs review"). The criteria drawer is a kit `Sheet` (`side="right"`) with `SheetTitle` "Delegation criteria". Empty states as `EmptyState`.
- Operator mode: a `SearchInput` with the label and the placeholder of today, a result list of up to 6 `Button variant="tertiary"` rows (`aria-pressed`), the status texts, `Button variant="accent"` "Check eligibility" (`loading` "Checking…"), the error as the field error, the result line and `PoolVerdictTable`.
- `PoolVerdictTable`: kit `DataTable` (`cardsBelow="md"`) with the 4 columns of the inventory, `StatusChip` with a local map of the 5 statuses, the details as a list in the cell (`whitespace-normal` in `meta.cellClassName`), and `empty` `EmptyState` "No pool channels in the registry."

### 7.10 Stake pool profile (`/[network]/pools/[pool]`)

`Breadcrumb` (Stake pools › {label}) in `PageHeader`, title = the label, the eyebrow and the logo in `titleEnd` or above, the official links as `actions`, the description, the criteria summary as a grid of `Card`s, `Button` "Requirements" that opens a kit `Sheet` (`PoolRequirements.tsx`: the participation text, the mint link, the note, the requirements with a kit `Accordion` "Technical rule" and a `CodeBlock`), the meta line, and `PoolMembers`. `loading.tsx` uses `Skeleton`s with "Opening stake pool…" as hidden text.

### 7.11 `PoolMembers.tsx`

3 `StatCard`s; a `Panel` "Participating validators {n}" with the sort text, a `SearchInput` (placeholder "Name or address"), and a kit `DataTable` (`cardsBelow="md"`, sortable Validator / Active SOL / Transient SOL, default Active SOL desc as controlled sorting, the validator cell a `next/link` to the profile or Solana Explorer); `Button variant="tertiary"` "Show more validators (x of n)" adds 25; the footnote; `ErrorState` with "Retry"; the notices as `Alert tone="info"`.

### 7.12 Validator tools (`/[network]/tools`, `/tools/validator-lookup`)

- `tools/page.tsx`: `PageHeader` with the eyebrow as a `Badge`, the title, the description; the native tool as a `Card` with `Button asChild` "Open tool"; the disclaimer as `Alert tone="info"`; `OperatorToolDirectory`: a sticky filter bar (`sticky top-16 lg:top-14 z-[5] bg-background`) with a kit `SegmentedControl` (All tools and the 6 groups with `count`); sections with their headings and a grid of `Card`s (1, 2 from 640 px, 3 from 1024 px) with the tool texts and a `Button variant="text" asChild` "Source code".
- `ValidatorToolsClient.tsx`: `PageHeader` with `backHref` "All tools"; a `Panel` "Find a validator" with `SearchInput`, the messages, and a result list (`Button variant="tertiary"` rows with `aria-pressed`, at most 8); the selected validator as a `Panel` with 4 `StatCard`s, `Button asChild` "Open validator profile", and the pool check (`Button` "Check pool criteria", `PoolVerdictTable`); the mainnet-only footnote.

### 7.13 RPC & snapshots (`/[network]/rpc-snapshots`)

`PageHeader` with the eyebrow `Badge`, the title, and the description. `RpcDirectoryClient`: a `Panel` "Cluster RPC nodes" with the count, the disclaimer, a `SearchInput` (label "Find a node"), the meta line, `Alert tone="error"` with "Try again", loading `Skeleton`s, `EmptyState` "No matching RPC nodes.", and 1 `Card` for each node (a grid 1 → 2 → 3): the identity link, the stake, the version text, the RPC URL with a kit `CopyButton` ("Copy address"), the gossip note, and an `Accordion` item "Snapshot URLs (Availability not checked)" with the Full and Incremental URLs and `CopyButton`s ("Copy URL"). `Button variant="tertiary"` "Show more ({n} remaining)" adds 30. The source footnote.

## 8. Shared code

### 8.1 `src/lib/ui-format.ts` (pure, tested)

| Function | Result |
|---|---|
| `formatCompactStake(sol)` | "1.23M", "456.7K", "12.34" (the table rule of today) |
| `formatSol(sol, digits = 2)` | en-US with `digits` decimals ("1,234.57") |
| `truncateKey(key, head = 4, tail = 4)` | "Abcd…wxyz"; a key of `head + tail + 1` characters or less stays |
| `formatCompactNumber(n)` | `Intl` compact en (the credits rule) |
| `formatEpochEta(ms)` | the ETA text of `NetworkStatsBar` today |
| `formatUpdatedTime(timestamp)` | the "Updated" time text of today |

Each helper replaces the local copies that the inventory lists ("Local helpers that repeat"). The 2 `formatStake` functions become `formatCompactStake` (table) and `formatSol` (detail).

### 8.2 `src/lib/metric-tones.ts` (pure, tested)

`tvcTone(pct)`, `apyTone(pct)`, `commissionTone(pct)`, `skipRateTone(pct)`, `voteLagTone(slots)`, `epochTrendTone(pct)`, `identityBalanceTone(sol)`, `performanceScoreTone(score)`, and `isReviewStale(date, now, days = 90)`, with the rules of the inventory ("Shared thresholds"). Each tone function returns `'success' | 'warning' | 'error' | 'neutral'` (`null` input → `'neutral'`; "normal" in the inventory → `'neutral'`). `toneTextClass(tone)` returns `text-status-success`, `text-status-warning`, `text-status-error`, or `text-foreground`.

### 8.3 Data layer changes

- `useValidators(network, options?: { enabled?: boolean })`: with `enabled: false`, no request and no poll (default `true`).
- `batchPerformance` moves from `src/components/ValidatorCharts.tsx` to `src/lib/tvc-batches.ts`.

## 9. Removed or changed on purpose

| Item | Change | Reason |
|---|---|---|
| Light theme, `ThemeToggle`, inline theme script, `solstat-theme` | Removed | The Solana theme of the kit is dark only (user decision). |
| Top navigation, `AppHeader`, `NetworkSelector` | Sidebar and kit `NetworkSwitcher` | The kit shell (user decision). The network descriptions and colored dots are removed. |
| `RouteFrame` route animation, metric value flash, epoch progress pulse, carousel swipe and slide | Removed | No kit part. |
| `BrandLoader` | Skeletons and `loading` props | The kit loading look. |
| Table header that follows the scroll | Kit `DataTable stickyHeader` | The same feature in the kit. |
| Sticky first column (Validator) | Removed | No kit option. Below 768 px the table becomes cards. |
| Hidden columns on phones | Cards below 768 px, `hideBelow` above | The kit rule. |
| Sort: a new column starts descending | Ascending first | The kit rule. |
| Wallet menu "Stake ↗" opens the validator modal | A link to the NODERS profile page | The wallet button is in the TopBar, outside the dashboard. The profile page has "Stake SOL". |
| `EpochRibbon`, `CreditChart` | Removed with their test lines | Not used in the app. |
| "Page X of Y" with Previous / Next | Kit `Pagination` | The kit pager. |
| No empty state in the validator table | `EmptyState` with "Reset all filters" | A user must see why the table is empty. |

## 10. Accessibility

- The kit parts give the roles and the keyboard behavior. The local parts follow the kit rules: a name for each control, `aria-pressed` or `aria-expanded` where they toggle, `role="img"` with a value text for each bar, no color as the only signal (each tone value also shows its number).
- The page has 1 `h1` (the `PageHeader` title). Panels use `h2`.
- The sidebar nav has the name "Main". The footer links stay links.

## 11. Tests and checks

### 11.1 Unit tests (Vitest, Node)

- Change `vitest.config.ts` to include `tests/**/*.test.{ts,tsx}`.
- New: `tests/ui-format.test.ts`, `tests/metric-tones.test.ts`, `tests/validator-filters.test.ts` (each function, with the edge cases: an empty list, a `null` value, a missing `dataCenterKey`, the boundaries of each threshold).
- Changed: `tests/validator-charts.test.ts` (import from `@/lib/tvc-batches`), `tests/validator-insights.test.ts` (the `EpochRibbon` test is removed; the `StakeSources` assertions stay), `tests/epoch-carousel.test.ts` (the strings stay).
- New SSR smoke tests (`renderToStaticMarkup`) for `BarList`, `MetricBar`, `StackedBar`, and `ValidatorTable` with 3 fixture validators (the column headers and the caption show).

### 11.2 Checks for each task

`npm test`, `npm run lint` (0 errors), and `npx tsc --noEmit`. `npm run build` after the shell task and at the end.

### 11.3 Screenshots

`scripts/screenshots.mjs` (Playwright from the kit is not a SolStat dependency: use `npx playwright@1` with Chrome): it starts nothing; it visits a running server (`npm run dev` or `npm start`) at 375 px and 1440 px for `/mainnet`, `/mainnet/validator/<the nodePubkey of the first validator of /api/validators?network=mainnet>`, `/mainnet/pools`, `/mainnet/pools/<the pool id of the first entry of /api/pools>`, `/mainnet/tools`, `/mainnet/tools/validator-lookup`, `/mainnet/rpc-snapshots`, and `/testnet`. It saves the images in `screenshots/` (git-ignored) and prints `scrollWidth > innerWidth` problems. The data comes from the live public RPC, so a route can show an error state when the RPC is down; that is not a failure of the UI.

## 12. Not in scope

- New features, data changes, API changes, deploy changes.
- A light theme.
- Changes to the kit (the kit gaps of section 6 stay local).
- A merge or a push of the kit branch or of this branch.

## 13. Risks

| Risk | Action |
|---|---|
| The shadcn CLI cannot use the local registry | Section 3.3 (copy the files with a script). |
| A kit part breaks in Next.js (server render, `'use client'`) | The build of the shell task finds it early. The kit has `'use client'` on each part with state. |
| `renderToStaticMarkup` of Radix parts in the Node tests | Keep the tested parts (`StakeSources`, `EpochCarousel`) free of portals at render time. |
| The live RPC is slow or down during the screenshots | Section 11.3. Check the error states too. |
| The kit `feat/charts` branch is not on GitHub | `components.json` points to GitHub `main` for later updates. Until the kit branch merges, an update from GitHub has no LineChart, chart, chart-scale, or sticky header. The README of `src/components/ui/ui-kit/` says so. |
| Bundle size | Only the listed kit items are installed. Icons: `icons.tsx` is 1 file with all icons; the bundler keeps only the imported ones. |
