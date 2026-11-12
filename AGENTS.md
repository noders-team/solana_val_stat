# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex) when working with code in this repository.

## Project Overview

Solana Validator Statistics Dashboard — a real-time monitoring dashboard for Solana network validators built by NODERS LLC. Shows validator performance metrics, network health, and supports SOL staking via wallet integration.

## Commands

```bash
npm run dev       # Start dev server on :3000
npm run build     # Production build (requires VALIDATORS_APP_TOKEN env var)
npm run start     # Start production server
npm run lint      # ESLint
```

No test framework is configured.

## Architecture

**Stack:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + @solana/web3.js

### Routes

- `src/app/[network]/page.tsx` → `Dashboard.tsx` — Network dashboard: `DashboardHero` (intro and validator search), `NetworkMetrics` (12 kit StatCards with icons), `TopValidatorLists` (kit DashboardList: largest validators, top performers), `NetworkCharts`
- `src/app/[network]/validators/` — Validators page: the full `ValidatorTable`; `?q=` sets the first search
- `src/app/[network]/validator/[identity]/` — Individual validator pages
  - `page.tsx` (server) → `ValidatorPageClient.tsx` (client) → `ValidatorDetail` component
  - Trillium data fetched client-side via `useTrillium` hook (mainnet only)

### Data Flow

```
useValidators hook (60s polling) → /api/validators?network=mainnet|testnet
  → fetchValidatorsData() in src/lib/solana.ts
    → Solana RPC (vote accounts, epoch info, block production, inflation)
    → validators.app API (names, avatars, versions — paginated, 10min cache)
  → In-memory cache (60s TTL per network)
  → Response with computed metrics (TVC%, APY, skip rate, superminority, etc.)

Trillium flow (validator detail pages, mainnet only):
  useTrillium hook (5min polling) → /api/trillium/[identity]
    → fetchTrilliumData() in src/lib/trillium.ts
      → api.trillium.so (10s timeout)
    → In-memory cache (5min TTL) → SQLite fallback (1hr stale threshold)
    → Response includes stale indicator when serving cached data
```

### Key Files

- `src/lib/solana.ts` — Core data fetching and metric computation (the most complex file)
- `src/lib/trillium.ts` — Trillium API client with multi-layer caching and staleness tracking
- `src/lib/db.ts` — SQLite persistence layer (WAL mode, singleton connection)
- `src/lib/staking.ts` — Stake transaction builders using Solana StakeProgram
- `src/lib/types.ts` — All TypeScript interfaces (`ValidatorData`, `NetworkStats`, `TrilliumEpochReward`, etc.)

### API Routes

- `validators/route.ts` — Main data endpoint, calls `fetchValidatorsData()`
- `validator/[identity]/route.ts` — Single validator data with account balances
- `trillium/[identity]/route.ts` — Trillium proxy endpoint
- `epoch-history/route.ts` — Historical epoch snapshots
- `rpc/route.ts` — JSON-RPC proxy to Solana nodes (CORS bypass for wallet adapter)
- `wallet/route.ts` — Wallet balance and stake account queries

### Caching Strategy (4 layers)

1. **Response cache:** In-memory, 60s TTL per network (`cache` object in `solana.ts`)
2. **Identity cache:** In-memory, 10min TTL per network (validators.app rate limit protection)
3. **Trillium cache:** In-memory 5min TTL → SQLite fallback with `updated_at` tracking. Data older than 1 hour marked `stale: true`. On API failure, stale data returned rather than empty.
4. **SQLite persistent store** (`data/validators.db`): validator_snapshots, network_stats, epoch_history, identity_cache, batch_buffer (TVC 5-min ring buffer), trillium_cache

On fetch failure, stale cache is returned as fallback at every layer.

### Key Metrics Computation

- **TVC%:** `credits / bestValidatorCredits * 100` (relative to best, not theoretical max)
- **Estimated APY:** `inflationRate * (tvc% / 100) * (1 - commission%)`
- Color thresholds for TVC%: green >=95%, yellow >=80%, red <80%

### Trillium Integration

- **Mainnet only** — gated on `network === "mainnet"` in ValidatorPageClient
- Trillium API returns epochs in **descending order** (newest first) — `tLatest` must use `reduce()` to find max epoch, not `array[length-1]`
- 6 sections in ValidatorDetail: Revenue & APY, Jito & Programs, Performance Scores, Stake Pool Distribution, Infrastructure, Epoch History

### RPC Endpoints

Single source: `src/lib/networks.ts` (`rpcUrl` + `fallbackRpcUrls`). Server-side RPC
reads (`src/lib/solana.ts`, API routes incl. the `rpc/route.ts` wallet proxy) go through
`src/lib/rpc-fallback.ts`, which retries transport failures (unreachable, timeout, 5xx,
429) on the fallbacks in order. `src/lib/pools.ts` still uses the primary only.

### Provider Hierarchy

`layout.tsx` (`<html data-network="solana">`, dark only) → `Providers` → `NetworkProvider` → `SolanaWalletProvider` → `SiteShell` (kit `AppShell`: sidebar nav, network switcher, wallet button, footer) → page

There is no theme toggle: the Solana theme is dark only.

### Component Relationships

- `ValidatorDetail` — the content of the validator page (`ValidatorPageClient`). There is no validator modal.
- `ValidatorDetail` props: `{ validator, networkStats, epochInfo, serverEpochHistory?, trilliumData?, trilliumLoading?, voteAccountBalance?, identityBalance?, alpenglowLive?, alpenglowCluster?, renderName? }`
- `ValidatorTable` — a row click opens the validator page (`validatorProfileHref` in `src/lib/validators-search.ts`). The name in each row is also a link, for a new tab. `src/lib/validator-table-view.ts` keeps the filters, the sort, and the page of each table (by network and first search), so the way back shows the same view.
- `StakeForm` receives `inSuperminority` prop for stake concentration warning

## UI kit

- The UI is built with the Noders UI kit (a shadcn registry, `@noders`), installed into `src/components/ui/ui-kit/` (`components/`, `lib/`, `styles/`). These files are generated: do not edit them by hand. Install and update steps, and the kit source commit, are in `src/components/ui/ui-kit/README.md` (`npx shadcn@latest add @noders/<item> --overwrite` with `GITHUB_TOKEN`; see `components.json`).
- Theme: `src/app/globals.css` imports `ui-kit/styles/theme.css`, the opt-in `ui-kit/styles/typography-base.css` (the super-app default text for `body`, `b`, and `h1`–`h5`), and `networks/solana.css`; `layout.tsx` sets `data-network="solana"` and loads the Inter, Space Grotesk, and JetBrains Mono fonts. Use kit tokens (`text-foreground`, `text-muted-foreground`, `bg-card`, `border-border`, `bg-status-success`, ...), never the old classes (`tests/no-old-classes.test.ts` guards `src`).
- Typography: use the kit type utilities (`headline-1`…`5`, `subtitle-1`/`2`, `body-lg`, `body-article`, `body-base`, `body-sm`, `body-sm-medium`, `body-xs`, `caption`, `overline-text`, `button-*`, `table-link`, `table-header`, `chip-text`, `code-text`, `gradient-text`), not plain Tailwind sizes or weights (`tests/kit-typography.test.ts` guards `src`). `font-mono` (JetBrains Mono) sets only the font family.
- Shell: `src/components/SiteShell.tsx` wraps every page in the kit `AppShell` (sidebar with Dashboard, Validators, Stake pools, Validator tools, RPC & snapshots, and resource links; the network switcher; `ConnectWalletButton`; the footer).
- Local parts for kit gaps: `src/components/local-ui/` (`BarList`, `ComparisonBar`, `MetricBar`, `StackedBar`, `tones.ts`) and `src/components/wallet/` (`WalletPicker`).
- Validator detail is split into section files in `src/components/validator-detail/` (`IdentitySection`, `MetricsSection`, `WarningsSection`, `AlpenglowSections`, `TrilliumSections`, `InfrastructureSection`, `HistorySections`, `surfaces.ts`).
- Shared UI libs: `src/lib/ui-format.ts` (number and text formatting), `src/lib/metric-tones.ts` (metric to tone), `src/lib/validator-filters.ts` (table filters), `src/lib/network-charts.ts` (chart series), `src/lib/client-types.ts` (types safe for client components), `src/lib/top-validators.ts` (dashboard lists), `src/lib/network-path.ts` (network change path), `src/lib/validators-search.ts` (validators links).
- Screenshots: with a server running, `npx -y -p playwright@1 node scripts/screenshots.mjs http://localhost:3100` saves `screenshots/<route>-<width>.png` (git-ignored) at 375 px and 1440 px and prints routes with horizontal scroll. Needs Google Chrome.

## Environment Variables

**Required:** `VALIDATORS_APP_TOKEN` — API token for validators.app identity data. Set in `.env.local`. Needed at both build time and runtime.

## Deployment

CI/CD via GitHub Actions (`.github/workflows/deploy.yml`), triggered by git tags matching `v*`. Deploys via rsync+SSH to a server running PM2 (`ecosystem.config.cjs`, port 5000) behind Nginx with SSL. The `data/` directory is excluded from rsync to preserve the SQLite database.

**GitHub Actions secrets needed:** `SSH_HOST`, `SSH_USER`, `SSH_PORT`, `SSH_KEY`, `VALIDATORS_APP_TOKEN`

## Path Alias

`@/*` maps to `./src/*` (configured in tsconfig.json).
