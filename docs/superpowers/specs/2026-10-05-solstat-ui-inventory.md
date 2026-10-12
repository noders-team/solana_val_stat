# SolStat UI inventory (before the kit rewrite)

- Date: 2026-10-05
- Use: the feature parity checklist of `2026-10-05-solstat-ui-kit-design.md`. Each item here must exist after the rewrite, or the design must name it as removed or changed.
- Source: a read of the code at commit `9d45335`. Paths are relative to the repository root.

## Global state

- The only URL query parameter is `?vote=` on `/pools`. Sort, filters, and paging are in `useState` only.
- localStorage keys: `solstat-theme` (theme, removed by the rewrite), `solana_epoch_history_<network>` (written by `useEpochHistory`, not read by the UI), and the wallet-adapter `walletName` (`autoConnect`).

## Layout, header, footer

- `src/app/layout.tsx`: Geist fonts, inline theme script (`html[data-theme]`), body `min-h-screen flex flex-col`, `Providers` > `AppHeader` + `RouteFrame` + `AppFooter`. Metadata: title "Solana Validator Statistic — NODERS", description, icons `/noders-logo.png`, OpenGraph, Twitter.
- `src/app/providers.tsx`: `Suspense` > `NetworkProvider` > `SolanaWalletProvider` (Phantom and Solflare adapters, RPC through `/api/rpc`, `autoConnect`).
- `AppHeader.tsx`: sticky header. A ResizeObserver sets `--app-header-height` (the sticky tool filter bar uses it). Nav links: Validators, Stake pools (only when `supportsPools`), Validator Tools, RPC & Snapshots. The active link has `aria-current` from the pathname. Then `NetworkSelector` and `ThemeToggle`.
- `AppFooter.tsx`: logo, "SolStat", tagline "Validator performance, stake-pool criteria and operator resources for the Solana network."; "Explore" links (the same set as the header); "Resources": NODERS (https://noders.team), Source code (https://github.com/noders-team/solana_val_stat), Solana documentation (https://solana.com/docs); bottom line "© {year} NODERS LLC" and "Network metrics from Solana RPC · Pool criteria from published sources".
- `RouteFrame.tsx`: a wrapper with the key of the pathname that plays a route animation (not on `/validator/*`).
- `NetworkSelector.tsx`: Mainnet (green dot, "Solana main network"), Testnet (blue, "Validator testing"), Alpenglow (purple, "Alpenglow cluster"). `setNetwork` keeps the validator, tools, and rpc-snapshots routes; other routes go to `/{network}`.
- `ThemeToggle.tsx`: light and dark theme (removed by the rewrite).

## Route `/[network]` (`page.tsx` → `Dashboard.tsx`)

`page.tsx`: `generateStaticParams` for the 3 networks, metadata ("Solana {label} Validators — NODERS"), `notFound` for a network that is not valid.

Render order of `Dashboard.tsx`:
1. Header: h1 "Solana validators", subtitle "Performance, participation and the people securing the network." Actions: "Find a validator" (link to `#validator-directory`), "Updated {time}", the chip "Cached — RPC unreachable" when `data.isStale`, the Refresh button ("Loading..." while loading), `ConnectWalletButton`.
2. Error: "Failed to load data: {error}" with "Try again".
3. Initial loading: "Loading validator data from Solana {label}…".
4. `NetworkStatsBar`.
5. `AnalyticsDashboard` (contains `DashboardIntro`).
6. Alpenglow cluster panel (Alpenglow only, needs `agLive.cluster`): title "Alpenglow Cluster", the consensusType badge, the chip "live data delayed" when stale, the "Fueled by Trillium" logo link (https://trillium.so, image https://trillium.so/images/fueled-by-trillium.png). 5 tiles: "Finality p50 (5m)" ms, "Finality p95 (5m)" ms, "Epoch Progress" %, "Recent TPS", "Anomalies" (warning color when more than 0). Up to 3 anomaly rows: severity pill (critical or high: error; medium or warning: warning; else neutral), message, "· {leaderName}".
7. `ValidatorTable` in `#validator-directory`.
8. Footer line: "Data source: Solana {label} RPC ({host})" and "Auto-refresh every 60s".
9. `ValidatorModal`, opened from the wallet menu.

Hooks: `useValidators` (60 s poll, resets data on a network change), `useEpochHistory`, `useAlpenglowLive` (60 s).

### `ValidatorTable.tsx`

- State: sort `activatedStake` desc (default), `search`, `showDelinquent` (true), `page`, filters commission, stakeSize, version, dc (country), superminority, `showFilters`, `selectedValidator`. `PAGE_SIZE` 50. A change of a filter or of the search resets the page.
- Toolbar: h2 "Validator directory", "{n} validators ({named} named)". In the stake-weighted mode (`creditMode`), a note about vote efficiency. Search: label "Search validators", placeholder "Name, vote key, or location", clear button. It matches the vote key, the node key, the name, or `dataCenterKey`. Checkbox "Include delinquent". Button "Show filters" / "Hide filters" with a count of the active filters.
- Filter groups: Commission: All, 0%, 0-5%, 5-10%, 10%+. Stake Size: All, Whale (1M+), Mid (100K-1M), Small (10K-100K), Micro (<10K). Superminority: All, In superminority, Outside superminority. Version: All and the top 8 versions "v{ver} ({count})". Country: All and the top 12 countries "{cc} ({count})" (country = `dataCenterKey.split("-")[1]`). Button "Reset all filters".
- Columns (all sortable except Version and Status; a new column starts desc):

  | Header | Cell | Hidden below |
  |---|---|---|
  | `#` (sorts by voteCreditsRank) | the index on the page (`page*50+idx+1`) | sm |
  | Validator (sorts by name, then vote key) | sticky left; avatar 28, name or `truncateKey`, "SM" warning badge in superminority, score badge when totalScore ≥ 8, `truncateKey(vote)` mono, data center badge | – |
  | Stake | `formatStake` (M/K/2 dp) | sm |
  | Stake % | `toFixed(3)%` | md |
  | Comm. | `{n}%`, warning when more than 10 | sm |
  | Est. APY | `toFixed(2)%`; success ≥ 6, normal ≥ 4, else warning; "-" for null. Not shown in the stake-weighted mode | sm |
  | TVC % / "Vote efficiency" | `toFixed(1)%`; success ≥ 95, warning ≥ 80, else error; "-" with a tooltip in the weighted mode | md |
  | Credits / "Reward credits" | full number, or compact in the weighted mode (exact value in the title); delta of the last vs the previous completed epoch, "+x%" success or "-x%" error | lg |
  | Skip Rate | a 64 px bar: success ≤ 10, warning > 10, error > 30, and `x.x%`; "N/A" for null | md |
  | Version | mono; warning when outdated (`isValidatorVersionOutdated`), brand when it is the reference version, else muted | lg |
  | Status | pill "delinquent" (error) or "active" (success) | – |

- Rows: click, Enter, or Space opens `ValidatorModal`. Delinquent rows have opacity 60 %.
- A header row that follows the page scroll (`useFollowingHeader`).
- Pagination: "Page X of Y" with Previous and Next, only with more than 1 page.
- No empty state today.

## Route `/[network]/validator/[identity]`

- `page.tsx`: metadata from `/api/validator/{id}` on the server (TVC, skip, stake, commission in the description). Renders `ValidatorPageClient` with the key network + identity. `loading.tsx`: "Loading validator profile…".
- `ValidatorPageClient.tsx`: fetches `/api/validator/{identity}` every 60 s; `useTrillium` only when `supportsTrillium` (5 min); `useAlpenglowLive` (matches by `identityPubkey`). Toolbar: "← Dashboard" link, label "Validator profile". Actions: "Check stake pools" → `/{net}/pools?vote=` (mainnet only), "Updated {time}", chip "Cached data", Refresh. Error: "Validator not found" (404) or "Failed to load validator data", with "Back to dashboard".

### `ValidatorDetail.tsx`

Props: `validator, networkStats, epochInfo, serverEpochHistory?, showFullPageLink?, trilliumData?, trilliumLoading?, voteAccountBalance?, identityBalance?, alpenglowLive?, alpenglowCluster?`.

Local parts: `CLIENT_TYPE_NAMES` (0 Solana Labs, 1 Jito Labs, 2 Frankendancer, 3 Agave, 4 Paladin, 5 Sig, 6 Jito BAM, 7 Firedancer), `InlineAddress` (click to copy), `StatBlock` (label, "?" help tooltip, value with a color, `sub`, `comparison`), `ProgressBar`, `TrilliumBadge`, `WarningBadge` (warning, danger, info), `ExplorerLinks` (Solscan, Solana.fm, Beach, Val.app; all use `nodePubkey`), `formatStake` (2 decimals, a different output than the table helper).

Render order:
1. Identity: avatar 48, h2 name (or the first 12 characters of the vote key + "..."), status pill, "superminority" pill, `v{version}` (warning when outdated), website link (protocol removed), dataCenterKey, `InlineAddress` Vote and Identity, `ExplorerLinks`, "Full Details →" (modal only), "Stake SOL" / "Cancel" (when `supportsStaking`).
2. Anchor nav (page only, with Trillium data): Overview, Rewards, Delegation programs.
3. Warnings: delinquent (danger), outdated version (warning), commission > 10 (warning), skip rate > 30 (danger) or > 10 (warning), vote lag > 150 (warning), credits change < −10 % (info).
4. Primary metrics: Activated Stake (+ % of network); Commission (warning > 10; "Network median" comparison); Estimated APY (not in the weighted mode; sub "Inflation"); TVC % / Vote efficiency (sub "earned · missed"); Projected Credits (not weighted; "Max possible: slots × 16"); Skip Rate ("{produced}/{leader} blocks"; median comparison); Vote Credits Rank / Efficiency rank ("Score: x/10"); Vote Lag (warning > 150, normal > 50, else success); Epoch Trend (error < −5, success > 0); Last Vote / Root; Vote Acc Balance; Identity Balance (error < 0.5).
5. Trillium stale banner: "Trillium data may be outdated — last updated …".
6. Compact loader "Loading extended statistics…".
7. `NetworkComparison` (page only).
8. A. Revenue & APY: chip "Trillium · E{n}". Overall APY (success ≥ 6), Inflation APY, MEV APY, Block Rewards APY, Block Rewards (4 dp), MEV Earned ("To stakers"), Priority Fees, MEV Commission.
9. B. Jito & Programs: badges Jito Eligible / Ineligible, Jito Blacklisted, SFDP (state), DoubleZero, "Ineligible: reason"; stats Jito Rank, JIP-25 Rank, Priority Fee Commission, Client Type ("Scheduler: …").
10. C. Performance Scores: Build Time, Vote Packing, Non-Vote Packing, IBRL, each a score and a bar (success ≥ 80, warning ≥ 50, else error).
11. D. Stake Pool Distribution: `StakeSources`.
12. E. Infrastructure (disclosure): Location (city, region, country), Provider, Voter and Withdrawer addresses.
13. F. Trillium Epoch History (disclosure, more than 1 epoch): Epoch, Rewards (4 dp), MEV (4 dp), APY %, Client; newest first.
14. Alpenglow (page only): Revenue (live): Total Revenue, Priority Fees, Tip Deposits, Rev / Block. Performance & Latency: Avg Latency, Avg Slot Time, Skip Rate, Blocks, Votes Cast, Finality p50, Finality p95. Infrastructure: ASN, Metro, Version, Client, BAM.
15. "Epoch statistics": `EpochCarousel`.
16. "TVC Batch Performance" (not weighted, 2 or more batches): chip "{n} batches · 5min intervals", `TvcBatchChart`.
17. "Epoch Performance History" (disclosure, chip "{n} epochs tracked"): Epoch, Credits, Stake (SOL), Skip Rate, Commission; newest first.
18. Leader Slots: produced, skipped (warning when more than 0), "% success".
19. Inline `StakeForm`.

Modal (`showFullPageLink`) vs page: the modal shows "Full Details", has no anchor nav, no `NetworkComparison`, and no Alpenglow sections. It fetches the balances and the epoch history itself.

### `ValidatorModal.tsx`

Props `validator, networkStats, epochInfo, onClose`. Fetches `/api/validator/{nodePubkey}` (abortable) and `useTrillium`. Esc closes, body scroll locks, a backdrop click closes. Max width 5xl, max height 90vh, a bottom sheet on a phone.

## Route `/[network]/pools` (`page.tsx` → `PoolsClient.tsx`)

- `page.tsx`: static params for mainnet only; `?vote=` checked with a base58 rule and passed as `initialVote`; `notFound` without pools.
- h1 "Stake pools" + description. Mode toggle: "Catalogue" / "Check a validator" (`aria-pressed`); operator mode when `initialVote` is set.
- Catalogue: loading "Loading stake pools…", error box with "Try again", `PoolCatalogueTable`.
- Operator mode: label "Find by validator name, identity or vote account", placeholder "Search validators or paste a vote account"; up to 6 matches from `findValidators`; submit "Check eligibility" / "Checking…"; status texts "Loading validator names… You can still paste a vote account." and "Name search is unavailable. Paste a vote account to continue."; error "Select a validator from the results or enter a valid vote account address."; result line "Epoch {n} — {k} channels evaluated for {vote}" and `PoolVerdictTable`. Runs at once when `initialVote` is set.

### `PoolCatalogueTable.tsx` (a card grid)

- Toolbar: "{n} pools & delegation programs", search (label "Search pools", placeholder "Name or description", clear).
- Grid 3 → 2 (below 1050 px) → 1 (below 640 px). Each card: logo (wide and wordmark variants for firedancer and doublezero), title link to `/mainnet/pools/{pool}`, "{symbol} · Delegation program | Stake pool", description, TVL (compact SOL, exact value in the title) and Validators ("…" while loading, "—" on failure, from `/api/pools/stats`), "Validator participation": Application process / By invitation / See delegation criteria; links Website, Documentation, Participation details (https only, no duplicates); "View pool profile"; "{n} tracked criteria · View criteria"; footer "Criteria reviewed {date}", " · Needs review" (warning) after 90 days, an "unverified" notice.
- Criteria drawer (right side): "Delegation criteria" + label + close; intro; numbered list (01…) with source links; footer counts of automated / attested / manually reviewed and the review date.
- Empty states: "No pools in the catalogue." / "No matching pools. Try another name."

### `PoolVerdictTable.tsx`

Columns Pool; Status chip (`in` "Listed in pool" brand + "{sol} SOL active"; `eligible` "Potentially eligible" info; `blocked` "Criteria not met" error; `closed` "Closed" neutral; `unknown` "Needs review" neutral); Details (failed criteria "{title}: required {…}; current {x} source", "Not measured ({n}): …", "Requires application — apply", "—"); Verified (date; warning + "stale" after 90 days). Empty: "No pool channels in the registry."

## Route `/[network]/pools/[pool]` (server)

`loading.tsx` "Opening stake pool…". Mainnet only, entry and profile must exist. Link "All stake pools"; header: logo, eyebrow "{symbol} · Delegation program/Stake pool", h1 label, official links; description; "Validator criteria" summary grid (title + rule, or "Reviewed by the pool" / "Confirmed by the pool"); `PoolRequirements` button "Requirements" → right drawer: "Validator participation" text, "Pool token mint" explorer link, note, requirements list (h4, rule, note, "Technical rule" disclosure with code, "Automated check / Manual review / Attested requirement · Reviewed {date}", "Read source"); meta line "Solana Mainnet · Application process / By invitation / Pool selection"; `PoolMembers`.

### `PoolMembers.tsx`

Fetches `/api/pools/detail/{pool}` (retry counter). Loading "Loading on-chain membership…"; error with "Retry"; `unsupported` / `unavailable` notices. Stats: Listed validators, Total pool SOL, Pool update epoch. Toolbar: h2 "Participating validators {n}", "Sorted by active delegation" or "{n} matching validators", search (placeholder "Name or address"). Sortable table: Validator (avatar, name or identity, vote key small), Active SOL, Transient SOL; default activeSol desc; name starts asc. Row link to `/mainnet/validator/{identity}`, or Solana Explorer without identity. "Show more validators (x of n)" adds 25. Footnote. Empty: "No matching validators." / "No validators listed in this pool account."

## Route `/[network]/tools` and `/tools/validator-lookup`

- `tools/page.tsx`: eyebrow "Operator resources", h1 "Validator Tools", description; "01 / SOLSTAT — Use here": "Validator workspace" with "Open tool"; disclaimer note; `OperatorToolDirectory`: sticky filter bar "All tools {n}" + 6 groups with counts (`aria-pressed`): deployment, continuity, monitoring, clients, streaming, recovery; sections "0N / OPEN SOURCE", title, description; rows: maker · kind, name, description, purpose, "Source code" link; grid 3 → 2 → 1.
- `ValidatorToolsClient.tsx`: "All tools" back link, h1 "Validator workspace", description. "Find a validator": count, search (clear; an edit clears the selection), "Loading validator snapshot…", "Could not load validators. Retry", "Enter at least two characters to search.", "{n} matching validators · showing first 8" or "No validators found"; each result: name or `node 8…6`, vote key, "{stake} SOL" (stake hidden below 480 px), `aria-pressed`. Selected: h2 name, "Vote account: …", "Open validator profile", 4 metrics (Activated stake, Commission, TVC / Vote efficiency, Skip rate); mainnet: "Stake-pool eligibility" with "Check pool criteria" / "Checking…", error, "Epoch X · N pools and programs evaluated", `PoolVerdictTable`; other networks: "Stake-pool criteria are available on Mainnet only."

## Route `/[network]/rpc-snapshots`

`page.tsx`: eyebrow "Network infrastructure / {label}", h1 "RPC & Snapshots", description, `RpcDirectoryClient`, source footnote. `RpcDirectoryClient.tsx`: header "Cluster RPC nodes" + disclaimer, "{n} nodes" or "Live directory"; search (label "Find a node", placeholder "Validator, identity or IP"); error with "Try again"; loader "Loading cluster nodes…"; meta "Gossip response" or "Last available response" (stale) · `updatedAt` · notes; empty "No matching RPC nodes."; each node: identity link to the validator page, "{stake} SOL stake"; "Gossip version: x" or "Version unverified"; `rpcUrl` code; "Announced in gossip · Not health-checked"; "Copy address" → "Copied" and a failure message; disclosure "Snapshot URLs (Availability not checked)" with Full and Incremental URLs and "Copy URL"; "Show more ({n} remaining)" adds 30.

## Other parts

- `NetworkStatsBar` `({stats, epochInfo})`: Epoch ("x% · ETA left", progress line), Active validators ("n delinquent"), Total stake ("x.xxM SOL", exact in the title, "Inflation"), Average skip rate ("Median"). Disclosure "More network metrics": Average commission, Block height / Slot, Epoch slots "a / b, n remaining", Latest software "%".
- `DashboardIntro` `({networkStats})`: logo, "SolStat by NODERS", h2 "Validator performance and pool criteria, together.", copy; facts Top 10 stake share %, Nakamoto coefficient.
- `AnalyticsDashboard` `({validators, networkStats})`: `DashboardIntro`; toggle "Show network charts" / "Hide network charts"; 4 bar lists ("#i", label, value or sub, a bar): Stake Distribution (top 20 not delinquent + "Others (n)"), Data Center Distribution (top 15, "count (x% stake)", empty "No data center information available"), Software Version Distribution (top 12; latest versions in the chart color; sub "Latest: …"), Commission Distribution (0 / 1-5 / 6-10 / 11-20 / 21-50 / 51-100%).
- `EpochCarousel` `({validator, currentEpoch, bestCredits, history?, rewards?, weightedCredits?})`: `selectEpochs` (the last 5, default the latest completed); "{n} available epochs", ← → buttons; tab list "E{id} In progress/Completed" (arrows, Home, End); swipe; heading "Epoch N", "Live…" or "Completed epoch"; metrics with "±delta vs E{n-1}": TVC / Vote efficiency, Vote / Reward credits, Credits below network best (not weighted), Skip rate, Active stake, Commission, and with reward data Overall APY, Block rewards, MEV earned; "Not recorded" for a missing value; a caption with the sources.
- `ValidatorCharts`: `batchPerformance` (pure, tested); `TvcBatchChart({batches})` (zoomed y axis, dashed 100 % line, gaps, keyboard readout "x% TVC · time" and "earned/reference interval credits"); `CreditChart` (not used).
- `ValidatorInsights`: `NetworkComparison` (Commission and Skip rate bars with a median marker, "x pp above/below", note); `StakeSources` (stacked bar + legend: direct delegation, top 4 pools, "Other pools"; "<0.01" / "<0.1" for small values; a note when direct delegation is missing); `EpochRibbon` (not used in the app).
- `StakeForm` `{votePubkey, validatorName, commission, estimatedAPY, inSuperminority?, onClose}`: `useWallet` / `useConnection`; not connected: "Connect your wallet…" and wallet buttons (`select(name)`), or "No wallets detected. Install Phantom"; connected: testnet warning, superminority warning, Balance, Commission, Est. APY, amount input "Min {STAKE_RENT_EXEMPT} SOL" with MAX (balance − 0.01), minimum and maximum hints, error box, submit "Building Transaction..." → "Approve in Wallet..." → "Confirming..." → "Stake x SOL" (a ref blocks a double submit; `buildStakeTransaction`), Cancel; success "Stake Successful!", "View on Solscan ↗" (`?cluster=testnet` on testnet), Close; resets on a network change.
- `ConnectWalletButton` `{validators?, onSelectValidator?}`: "Connect Wallet" / "Connecting..." with a wallet list, or "No wallets found. Install Phantom"; connected: dot, address 4…4, "{bal} SOL"; menu: Wallet Balance (4 dp, full address), Active Stakes "(x SOL total)" (status dot, validator name, SOL, status: active, activating, deactivating, inactive; empty "No active stake accounts"), Recommended Validator (NODERS card, "x% comm. · y% APY", "Stake ↗", when not already staked with NODERS), Copy Address ("Copied!"), Disconnect. `/api/wallet` on connect, every 30 s, and when the menu opens.
- `ValidatorAvatar` `{url, name, size?: 28|36|48, eager?}`: https upgrade, `/api/validator-logo/{id}` proxy when `validatorLogoId` matches, the initial letter until the image loads and on error.
- `BrandLoader` `{label?, compact?}`: NODERS logo + text, `role=status`.

## Tests that touch UI

All run under Vitest with `environment: "node"`, so components render with `renderToStaticMarkup`.
- `tests/epoch-carousel.test.ts`: `selectEpochs`; HTML contains "Epoch 10", "Not recorded", not "987,654"; "0.25%", "1,000 SOL", "Data: Trillium"; weighted: "Vote efficiency", "89.5%", not "Credits below network best", and "historical efficiency needs stake from the same epoch".
- `tests/validator-charts.test.ts`: `batchPerformance` from `@/components/ValidatorCharts`.
- `tests/validator-insights.test.ts`: `StakeSources` HTML contains "Shares below cover reported pools only", "100.0", "Direct delegation", "Other pools", "50.0", and exactly 5 `width:10%`; `EpochRibbon` shows "No reference", "not recorded", no "NaN".
- `tests/pages-pools.test.ts`: `generateStaticParams` of the pools page is `[{network:"mainnet"}]`.

## Shared thresholds

| Metric | Rule |
|---|---|
| TVC | success ≥ 95, warning ≥ 80, else error |
| Est. APY | success ≥ 6, normal ≥ 4, else warning |
| Commission | warning > 10 |
| Skip rate | success ≤ 10, warning > 10, error > 30 |
| Vote lag | warning > 150, normal > 50, else success |
| Epoch trend | error < −5, success > 0 |
| Identity balance | error < 0.5 SOL |
| Trillium performance scores | success ≥ 80, warning ≥ 50, else error |
| Score badge | shown when ≥ 8 |
| Pool and criteria review | stale after 90 days |

## Local helpers that repeat

`formatStake` (2 versions with 1 name: ValidatorTable.tsx:109, ValidatorDetail.tsx:225), `truncateKey` (4…4), 4…4 and 6…4 shortening (ConnectWalletButton), 8…6 shortening (ValidatorToolsClient, RpcDirectoryClient), `compactCredits`, `compactStake` and `epochEta` (NetworkStatsBar), `compact` / `exact` / `time` (ValidatorCharts), `format` "Not recorded" (EpochCarousel), `compactSol` / `exactSol` / `external` (PoolCatalogueTable), `formatSol` / `isStale` / `readableRequired` / `STATUS_STYLES` / `STATUS_LABELS` (PoolVerdictTable), `getClientTypeName` (ValidatorDetail), data center and country parsing (ValidatorTable, AnalyticsDashboard), `CHART_COLORS` (AnalyticsDashboard).
