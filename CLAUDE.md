# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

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

**Single-page app** with one route (`src/app/page.tsx`). All server logic lives in API routes.

### Data Flow

```
useValidators hook (60s polling) → /api/validators?network=mainnet|testnet
  → fetchValidatorsData() in src/lib/solana.ts
    → Solana RPC (vote accounts, epoch info, block production, inflation)
    → validators.app API (names, avatars, versions — paginated, 10min cache)
  → In-memory cache (60s TTL per network)
  → Response with computed metrics (TVC%, APY, skip rate, superminority, etc.)
```

### Key Directories

- `src/lib/solana.ts` — Core data fetching and metric computation (the most complex file)
- `src/lib/staking.ts` — Stake transaction builders using Solana StakeProgram
- `src/lib/types.ts` — All TypeScript interfaces (`ValidatorData`, `NetworkStats`, `EpochInfo`, etc.)
- `src/app/api/` — Three API routes:
  - `validators/route.ts` — Main data endpoint, calls `fetchValidatorsData()`
  - `rpc/route.ts` — JSON-RPC proxy to Solana nodes (CORS bypass for wallet adapter)
  - `wallet/route.ts` — Wallet balance and stake account queries
- `src/components/` — Six components: ValidatorTable (filterable/sortable/paginated), AnalyticsDashboard, ValidatorModal, ConnectWalletButton, StakeForm, NetworkStatsBar
- `src/context/` — NetworkContext (mainnet/testnet toggle) and WalletContext (Solana wallet adapter wrapping)
- `src/hooks/` — `useValidators` (data fetching + auto-refresh), `useEpochHistory` (localStorage epoch snapshots)

### Caching Strategy

- **Response cache:** In-memory, 60s TTL per network (`cache` object in `solana.ts`)
- **Identity cache:** In-memory, 10min TTL per network (validators.app rate limit protection)
- **Epoch history:** Client-side localStorage, max 10 epochs
- On fetch failure, stale cache is returned as fallback

### RPC Endpoints

Hardcoded in two places that must stay in sync:
- `src/lib/solana.ts` — `RPC_URLS` (server-side data fetching)
- `src/app/api/rpc/route.ts` — `RPC_URLS` (client-side wallet proxy)

### Provider Hierarchy

`layout.tsx` → `Providers` → `NetworkProvider` → `SolanaWalletProvider` → page

## Environment Variables

**Required:** `VALIDATORS_APP_TOKEN` — API token for validators.app identity data. Set in `.env.local`. Needed at both build time and runtime.

## Deployment

CI/CD via GitHub Actions (`.github/workflows/deploy.yml`), triggered by git tags matching `v*`. Deploys via rsync+SSH to a server running PM2 (`ecosystem.config.cjs`, port 5000) behind Nginx with SSL.

**GitHub Actions secrets needed:** `SSH_HOST`, `SSH_USER`, `SSH_PORT`, `SSH_KEY`, `VALIDATORS_APP_TOKEN`

## Path Alias

`@/*` maps to `./src/*` (configured in tsconfig.json).
