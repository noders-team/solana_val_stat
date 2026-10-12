# SolStat dashboard and validators page

- Date: 2026-10-06
- Status: approved design (the user asked for the `super-app` `/explorer/dashboard` structure and icons for each metric, and chose "Kit parts + SolStat", "Largest + top performers", "Intro with a search", and "Spec + plan, then no stops" in chat on 2026-10-06)
- Base: `2026-10-05-solstat-ui-kit-design.md`. Its rules stay: kit parts first, kit tokens only, no change by hand in `src/components/ui/ui-kit/`.
- Kit parts: `ui-kit/docs/superpowers/specs/2026-10-06-dashboard-parts-design.md` (the StatCard `icon` prop and DashboardList), on the kit branch `feat/dashboard-parts`.

## 1. Purpose

The `super-app` explorer has a dashboard with the open data and the metrics of the network, and a separate "Validators" page with the full list. SolStat must have the same structure:

- `/{network}` is the dashboard: the intro with a search, 12 metric cards with icons, the 2 short validator lists, and the network charts.
- `/{network}/validators` is the full validator table with its search and filters.

### Success criteria

1. The sidebar has "Dashboard" and "Validators". Each page marks its link as active.
2. The dashboard shows no validator table. The validators page shows the table and no metric cards.
3. Each of the 12 metric cards has an icon.
4. A search in the intro opens the validators page with the query in the table search.
5. "View all" on a dashboard list opens the validators page.
6. The tests, lint, the type check, and the build pass. The screenshot script finds no sideways scroll at 375 px and 1440 px on all routes, with `/mainnet/validators` in the route list.

## 2. Routes and navigation

| Route | Page | `h1` |
|---|---|---|
| `/{network}` | Dashboard | The intro heading: "Validator performance and pool criteria, together." |
| `/{network}/validators` | Validators | "Solana validators" |
| `/{network}/validator/{identity}` | Validator profile (no change, except the back link) | The validator name |

- Sidebar "Explore" group and footer "Explore" column, in this order: Dashboard (`DashboardIcon`, `/{network}`), Validators (`StakingIcon`, `/{network}/validators`), Stake pools (mainnet only), Validator tools, RPC & snapshots.
- Active link: Dashboard when the path is `/{network}` only. Validators when the path starts with `/{network}/validators` or `/{network}/validator/`. The other links keep their rules.
- The validator profile: the back link and the "Back to …" button go to `/{network}/validators`, with the text "Validators" and "Back to validators".
- A network change on `/{network}/validators` goes to `/{new}/validators`. The network change keeps a validator profile, `/tools…`, `/rpc-snapshots…`, and `/validators`. It goes to `/{new}` from other paths. A pure function `switchNetworkPath(pathname, network)` in `src/lib/network-path.ts` holds this rule, and `NetworkContext` uses it.
- Metadata: the dashboard title is "Solana {Label} Dashboard — NODERS", with the description "Solana {Label} network dashboard: epoch, stake, skip rate, decentralization, top validators and distributions." The validators page gets the old title and description: "Solana {Label} Validators — NODERS" and "Real-time Solana {Label} validator statistics: TVC%, skip rate, APY, stake distribution and more."

## 3. Dashboard (`/{network}`)

Order, with `flex flex-col gap-2 sm:gap-4`:

1. **DashboardHero** (replaces DashboardIntro). The kit Panel with `aria-labelledby`: the logo, the overline "SolStat by NODERS", the `h1`, the text (no change), and a search form below the text.
2. **Overview header.** The kit PageHeader with `headingLevel={2}`, the title "Network overview", the description "Live data of the Solana {Label} cluster.", and the actions: `DataStatus` (section 5).
3. **Error.** The kit Alert with "Failed to load data: …" and "Try again", as now.
4. **NetworkMetrics** (replaces NetworkStatsBar): 12 StatCards with icons (section 4).
5. **AlpenglowClusterPanel**, on the `alpenglow` network with live cluster data, as now.
6. **TopValidatorLists**: 2 kit DashboardLists in `grid grid-cols-1 gap-2 sm:gap-4 xl:grid-cols-2` (section 6).
7. **NetworkCharts** (replaces AnalyticsDashboard): an `h2` "Network distribution" and the 4 chart panels (Stake, Data center, Software version, Commission distribution) in `grid grid-cols-1 gap-2 sm:gap-4 md:grid-cols-2`. They always show: no "Show network charts" button.
8. **DataSource** line, as now: "Data source: Solana {Label} RPC ({host})" and "Auto-refresh every 60s".

During the first load: the hero, the header, 12 loading metric cards (icons and labels), and 2 loading lists. No charts until the data comes.

### 3.1 Hero search

- `<form role="search" aria-label="Search validators" action="/{network}/validators" method="get">`. Without JavaScript, the browser opens `/{network}/validators?q=…`.
- In the form: a hidden label "Search validators" (`sr-only`), the kit SearchInput with `name="q"` and the placeholder "Name, vote key, identity, or location", and a submit Button `variant="primary"` "Search". A row from 640 px (`sm:flex-row`), a column below. The input is at most 560 px wide (`sm:max-w-[560px]`), the `super-app` search width.
- On submit, the client stops the browser submit and calls `router.push(validatorsSearchHref(network, value))`.
- `validatorsSearchHref(network, query)` in `src/lib/validators-search.ts`: the trimmed query; `/{network}/validators` when it is empty, else `/{network}/validators?q={encodeURIComponent(query)}`.

## 4. Metric cards (NetworkMetrics)

Grid: `grid grid-cols-1 gap-2 min-[23rem]:grid-cols-2 sm:gap-4 lg:grid-cols-4`, in this order. Each card has the kit StatCard `icon` with the kit icon, `aria-hidden="true"`.

| # | Label | Icon | Value | Footer |
|---|---|---|---|---|
| 1 | Epoch | `TimerIcon` | `number(epoch)` | "{progress}% · {eta} left" and the Progress bar, as now |
| 2 | Active validators | `AccountsIcon` | `number(activeValidators)` | "{n} delinquent" |
| 3 | Total stake | `CoinIcon` | `{totalStake/1e6 .toFixed(2)}M`, unit "SOL" | "{number(totalStake)} SOL" (was in the title attribute) |
| 4 | Average skip rate | `UptimeIcon` | `{avgSkipRate.toFixed(2)}%` | "Median {medianSkipRate.toFixed(2)}%" |
| 5 | Average commission | `ComissionIcon` | `{avgCommission.toFixed(1)}%` | "Median {medianCommission.toFixed(1)}%" |
| 6 | Block height | `BlocksIcon` | `number(blockHeight)` | "Blocks since genesis" |
| 7 | Slot | `BlocktimeIcon` | `number(absoluteSlot)` | "Slots since genesis" |
| 8 | Epoch slot | `AccessTimeIcon` | `number(slotIndex)` | "of {number(slotsInEpoch)} · {number(remaining)} remaining" |
| 9 | Current software | `DevtoolsIcon` | `{share}%`, or "—" with no version data | "Of validators on current versions", or "No version data" |
| 10 | Top 10 stake share | `TrophyStarIcon` | `{top10StakePercent.toFixed(1)}%` | "Of total network stake" |
| 11 | Nakamoto coefficient | `ConsensusIcon` | `nakamotoCoefficient` | "Validators controlling one third of stake" |
| 12 | Inflation | `BarChartIcon` | `{inflationRate.toFixed(2)}%` | "Annual inflation rate" |

`number()` is `toLocaleString("en-US")`. The share of card 9 is the current calculation (`latestVersions` against `versionDistribution`). Loading: 12 StatCards with `loading`, the same labels and icons. From 368 px there are 2 columns, so 12 cards are 6 rows on a phone.

## 5. DataStatus and DataSource

`src/components/DataStatus.tsx` exports:

- `DataStatus({ data, loading, onRefresh })`: the row of actions of both pages, `flex flex-wrap items-center gap-2 sm:gap-4`: "Updated {formatUpdatedTime(timestamp)}" (`caption text-subtle-foreground`) when there is data, the warning Badge "Cached — RPC unreachable" when `data.isStale`, and the tertiary Button "Refresh" with `loading`.
- `DataSource({ network })`: the bottom line of both pages (section 3, item 8).

## 6. Validator lists (TopValidatorLists)

`src/lib/top-validators.ts`:

- `largestValidators(validators, n = 10)`: sorted by `activatedStake` from high to low; equal stake by `votePubkey` from A to Z; the first `n`.
- `topPerformers(validators, n = 10)`: only validators with `delinquent === false` and a finite `tvcPercent`; sorted by `tvcPercent` at the shown precision (2 decimals) from high to low; equal: `skipRate` from low to high, with no skip rate last; equal: `activatedStake` from high to low, then `votePubkey`; the first `n`.
  Changed on 2026-10-06 after the final review: about 88 mainnet validators show TVC 100.00%, so a sort on hidden decimals gave an order that the user cannot see.
- The functions do not change the input array.

The 2 kit DashboardLists, each with `renderViewAll` as a Next `Link` to `/{network}/validators`:

| List | Title | Empty label | Item |
|---|---|---|---|
| 1 | "Largest validators" | "No validators" | media: `ValidatorAvatar` 48 px; title: a Next `Link` to `/{network}/validator/{nodePubkey}` with `validatorDisplayName(v)`; tag: "SM" when `inSuperminority`; summary: "#{rank} · Commission {commission}%"; value: "{formatCompactStake(activatedStake)} SOL"; caption: "{stakePercent.toFixed(2)}% of stake" |
| 2 | "Top performers" | "No performance data" | media, title, and tag as list 1; summary: "#{rank} · Skip rate {skipRate.toFixed(2)}%", or "#{rank} · Skip rate —" with no skip rate; value: "TVC {tvcPercent.toFixed(2)}%"; caption: "{formatCompactStake(activatedStake)} SOL" |

The title link and "View all" are Next `Link` elements, so they navigate on the client. With `loading`, each list shows its loading rows.

## 7. Validators page (`/{network}/validators`)

- `src/app/[network]/validators/page.tsx` (server): `generateStaticParams`, the metadata of section 2, `notFound()` for a bad network, and `<Suspense fallback={<ValidatorsPage initialSearch="" />}><ValidatorsSearchPage /></Suspense>`. `ValidatorsSearchPage` reads `q` with `useSearchParams()` and renders `<ValidatorsPage initialSearch={q} />`. The Suspense boundary keeps the page static. Both are client components in `src/app/[network]/validators/ValidatorsPage.tsx`.
- `ValidatorsPage` (client): the kit PageHeader (`h1` "Solana validators", the description "Performance, participation and the people securing the network.", the actions `DataStatus`), the error Alert, the ValidatorTable in `<div id="validator-directory">` with the key `{network}:{initialSearch}`, and `DataSource`.
- `useEpochHistory(data)` runs on the dashboard and on the validators page.
- `ValidatorTable` gets `initialSearch?: string`. The first filter state is `{ ...DEFAULT_FILTERS, search: initialSearch ?? "" }`.

## 8. Removed

- `NetworkStatsBar.tsx` and its `MoreNetworkMetrics` export: replaced by `NetworkMetrics.tsx`.
- `DashboardIntro.tsx`: replaced by `DashboardHero.tsx`.
- `AnalyticsDashboard.tsx`: replaced by `NetworkCharts.tsx` (no toggle).
- The "Find a validator" button: the hero search and the sidebar replace it.

## 9. Kit install

Copy the kit files of `feat/dashboard-parts` that change: `components/stat-card.tsx` and the new `components/dashboard-list.tsx`. The SolStat copies are byte copies of the kit source (the shadcn install gives the same bytes). The README in `src/components/ui/ui-kit/` names the new branch and commit.

## 10. Tests

All tests are Vitest in Node with `renderToStaticMarkup`, as now.

| Test | Checks |
|---|---|
| `tests/top-validators.test.ts` | The order, the tie rules, `n`, delinquent and null TVC out, the input array unchanged |
| `tests/network-path.test.ts` | Profile, tools, rpc-snapshots, validators, pools, and root paths |
| `tests/validators-search.test.ts` | Empty and space-only queries, trim, and encoding (`a b&c`) |
| `tests/dashboard-parts.test.tsx` | NetworkMetrics: 12 cards, 12 icons, the labels in order, the values and footers, no "NaN", "—" with no version data, loading with 12 icons. DashboardHero: the `h1`, the search form `action`, the input `name="q"`. NetworkCharts: the `h2` and 4 panels, no toggle. TopValidatorLists: the order, the profile links, the "View all" links, the tag, and the loading rows. |
| `tests/dashboard-page.test.tsx` | The dashboard order: hero `h1`, "Network overview" `h2`, no "Validator directory". The validators page: `h1` "Solana validators", the table, and `initialSearch` in the search input value. |
| `tests/site-shell.test.tsx` | The 5 links in order with their `href`, and the active link for `/mainnet`, `/mainnet/validators`, and `/mainnet/validator/x` |
| `tests/validator-table.test.tsx` | `initialSearch` sets the search input value and filters the rows |
| `tests/validator-detail.test.tsx` or the profile test | The back link to `/mainnet/validators` |
| `tests/kit-install.test.ts` | `dashboard-list.tsx` starts with `'use client';` |

## 11. Docs

`AGENTS.md`: the routes (dashboard and validators), the new parts, and the screenshot route list.
