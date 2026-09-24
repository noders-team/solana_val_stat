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

- `src/app/page.tsx` — Main dashboard (validator table, analytics, network stats)
- `src/app/validator/[identity]/` — Individual validator pages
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

Hardcoded in two places that must stay in sync:
- `src/lib/solana.ts` — `RPC_URLS` (server-side data fetching)
- `src/app/api/rpc/route.ts` — `RPC_URLS` (client-side wallet proxy)

### Provider Hierarchy

`layout.tsx` → `Providers` → `NetworkProvider` → `SolanaWalletProvider` → page

### Component Relationships

- `ValidatorDetail` — shared between `ValidatorModal` (lightweight, no Trillium) and validator page (full, with Trillium)
- `ValidatorDetail` props: `{ validator, networkStats, epochInfo, serverEpochHistory?, showFullPageLink?, trilliumData?, trilliumLoading?, voteAccountBalance?, identityBalance? }`
- `epochInfo` threaded: `page.tsx` → `ValidatorTable` → `ValidatorModal`
- `StakeForm` receives `inSuperminority` prop for stake concentration warning

## Environment Variables

**Required:** `VALIDATORS_APP_TOKEN` — API token for validators.app identity data. Set in `.env.local`. Needed at both build time and runtime.

## Deployment

CI/CD via GitHub Actions (`.github/workflows/deploy.yml`), triggered by git tags matching `v*`. Deploys via rsync+SSH to a server running PM2 (`ecosystem.config.cjs`, port 5000) behind Nginx with SSL. The `data/` directory is excluded from rsync to preserve the SQLite database.

**GitHub Actions secrets needed:** `SSH_HOST`, `SSH_USER`, `SSH_PORT`, `SSH_KEY`, `VALIDATORS_APP_TOKEN`

## Path Alias

`@/*` maps to `./src/*` (configured in tsconfig.json).
