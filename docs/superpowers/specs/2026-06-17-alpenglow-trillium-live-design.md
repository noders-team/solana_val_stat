# Alpenglow Trillium Live Integration — Design

**Date:** 2026-06-17
**Status:** Approved (design)

## Goal

Surface Trillium's Alpenglow data on the dashboard. Trillium tracks Alpenglow via
a **different API** than mainnet (`alpenglow-api.trillium.so/live/*`, live cluster
monitoring) — not the per-validator historical `validator_rewards/{id}` endpoint.
Integrate it as Alpenglow-specific sections + table enrichment.

## Findings (verified 2026-06-17)

- Mainnet endpoint `api.trillium.so/validator_rewards/{id}` returns "Validator not
  found" for Alpenglow validators. Alpenglow data lives at
  `https://alpenglow-api.trillium.so/live/*`.
- **Access:** requires a token from `GET /live/init` (`{token, ttl:3600}`) passed
  as `?_t=<urlencoded token>` on other endpoints, AND request headers
  `Origin: https://alpenglow.trillium.so` + `Referer: https://alpenglow.trillium.so/`.
  Without the token → 401; without the headers → "forbidden". Server-side fetch
  with these headers works (verified end to end).
- It is **live cluster monitoring**, not historical epoch rewards. No per-epoch
  reward history is available, so the existing 6 mainnet Trillium sections (built
  on `TrilliumData.epochRewards`) cannot be reused for Alpenglow.

### Endpoints used

| Endpoint | Shape (key fields) |
|---|---|
| `GET /live/init` | `{ token: "ts:hash", ttl: 3600 }` |
| `GET /live/top?window=15m&limit=1500&min_blocks=1&_t=` | `{ count, rows: [...] }` — per-validator |
| `GET /live/cluster?_t=` | `consensus_type`, `alpenglow_feature_active`, `finality_lag_p50_ms_5m/1h`, `finality_lag_p95_ms_5m/1h`, `epoch`, `block_height`, `absolute_slot` |
| `GET /live/epoch?_t=` | `blocks_this_epoch`, `pct_complete`, `recent_slot_ms`, `recent_tps`, `slot_in_epoch`, `slots_per_epoch` |
| `GET /live/stats?window=15m&_t=` | `{ metrics: { blocks, avg_slot_ms, total_rev, priority_fees, tip_deposits, total_cu, user_tx, ... }, window }` |
| `GET /live/anomalies?_t=` | `{ count, rows: [{ detected_at, kind, severity, message, leader_name, leader_pubkey, payload }] }` |

`/live/top` row fields: `identity_pubkey`, `vote_account`, `name`, `icon_url`,
`version`, `client_type`, `activated_stake`, `current_epoch_credits`,
`epoch_skip_rate`, `votes_cast`, `vote_tx`, `user_tx`, `blocks`,
`leader_slots_seen`, `total_rev`, `priority_fees`, `tip_deposits`, `rev_per_block`,
`rev_per_cu`, `total_cu`, `avg_latency`, `avg_slot_ms`, `median_slot_ms`,
`avg_vote_pct_first_third`, `asname`, `metro`, `is_dz`, `is_bam`,
`modal_scheduler_type`, `delinquent`.

## Architecture

### New module `src/lib/trilliumAlpenglow.ts`
Server-side client for the live API.

- **Token cache:** module-level `{ token, expiresAt }`. `getToken()` returns the
  cached token if `Date.now() < expiresAt - 60_000`; otherwise calls `/live/init`
  and caches with `expiresAt = now + ttl*1000`. On any endpoint returning 401,
  invalidate and refetch once.
- **Headers helper:** every request sends `Origin`, `Referer`, and a desktop
  `User-Agent`.
- **`fetchAlpenglowLive(): Promise<AlpenglowLiveData>`** — fetch `/live/top`,
  `/live/cluster`, `/live/epoch`, `/live/stats?window=15m`, `/live/anomalies` in
  parallel, normalize (snake_case → camelCase, parse numeric strings), return
  typed data. 10s timeout per request (AbortController).
- **Caching:** in-memory 60s TTL (matches board poll cadence). On fetch error,
  return last good data marked `stale: true` (mirror `trillium.ts` fallback). No
  SQLite layer in v1 (live data, low value to persist).

### New API route `src/app/api/alpenglow/route.ts`
`GET /api/alpenglow` → `fetchAlpenglowLive()` wrapped in try/catch (500 on hard
failure). `export const dynamic = "force-dynamic"`. Keeps the token + referer
trick server-side only.

### Types (`src/lib/types.ts`)
```ts
export interface AlpenglowValidatorLive {
  identityPubkey: string; voteAccount: string | null;
  name: string | null; iconUrl: string | null;
  version: string | null; clientType: string | null;
  activatedStake: number; currentEpochCredits: number;
  epochSkipRate: number | null; blocks: number; votesCast: number;
  totalRev: number; priorityFees: number; tipDeposits: number;
  revPerBlock: number; avgLatency: number | null; avgSlotMs: number | null;
  asName: string | null; metro: string | null; isBam: boolean; delinquent: boolean;
}
export interface AlpenglowCluster {
  consensusType: string; alpenglowFeatureActive: boolean;
  finalityP50Ms5m: number | null; finalityP95Ms5m: number | null;
  finalityP50Ms1h: number | null; finalityP95Ms1h: number | null;
  epoch: number; blockHeight: number;
}
export interface AlpenglowEpoch { blocksThisEpoch: number; pctComplete: number; recentSlotMs: number | null; recentTps: number | null; }
export interface AlpenglowStats { blocks: number; avgSlotMs: number | null; totalRev: number; priorityFees: number; totalCu: number; userTx: number; }
export interface AlpenglowAnomaly { id: number; detectedAt: string; kind: string; severity: string; message: string; leaderName: string | null; }
export interface AlpenglowLiveData {
  validators: AlpenglowValidatorLive[];
  cluster: AlpenglowCluster | null;
  epoch: AlpenglowEpoch | null;
  stats: AlpenglowStats | null;
  anomalies: AlpenglowAnomaly[];
  fetchedAt: number;
  stale?: boolean;
}
```

### Hook `src/hooks/useAlpenglowLive.ts`
`useAlpenglowLive(enabled: boolean)` — polls `/api/alpenglow` every 60s when
`enabled`. AbortController + request-id guard (same pattern as the audited
`useValidators`). Returns `{ data, loading, error }`.

### Capability flag (`src/lib/networks.ts`)
Add `alpenglowLive: boolean` to `NetworkConfig`; `true` only for alpenglow,
`false` for mainnet/testnet. `supportsTrillium` stays as-is (mainnet rewards).

## UI

### Validator detail page (Alpenglow only)
`ValidatorPageClient` calls `useAlpenglowLive(NETWORKS[network].alpenglowLive)`.
The matching validator row (by `identityPubkey === validator.nodePubkey`) and the
cluster object are passed into `ValidatorDetail` as new optional props
(`alpenglowLive?: AlpenglowValidatorLive`, `alpenglowCluster?: AlpenglowCluster`).
When present, render three new sections:
- **Revenue (live):** totalRev, priorityFees, tipDeposits, revPerBlock.
- **Performance & Latency:** avgLatency, avgSlotMs, epochSkipRate, blocks,
  votesCast, finality lag (from cluster: p50/p95 5m).
- **Infrastructure:** asName, metro, version, clientType, isBam.

These sections are independent of the existing 6 mainnet Trillium sections (which
remain gated on `supportsTrillium` and the `epochRewards` model).

### Main board (Alpenglow only)
- `page.tsx` calls `useAlpenglowLive` when network is alpenglow and renders a
  compact **cluster panel**: consensus type, finality lag p50/p95, epoch progress
  (pctComplete), recent TPS, and an anomalies count/list (severity-colored).
- **Table enrichment:** when on alpenglow, merge `name` / `iconUrl` / `version`
  from the live data into the displayed validators (matched by node pubkey), so
  the table shows names + icons instead of bare pubkeys. Implementation: the page
  builds a `Map<identityPubkey, AlpenglowValidatorLive>` and the table prefers
  live name/icon when the validator's own name is null.

## Error Handling
- Token 401 → invalidate + retry once; persistent failure → endpoint throws →
  route returns 500 → hook sets error; sections simply don't render.
- Live fetch error with prior cache → stale data returned (`stale: true`); UI may
  show a subtle "live data delayed" hint (reuse existing stale styling).
- All numeric fields arrive as strings or numbers from the API — normalize with a
  `toNum(x): number | null` helper; never render `NaN`.

## Testing
No test framework. Verify with `tsc --noEmit`, `npm run lint`, `npm run build`,
and manual: `curl localhost:3000/api/alpenglow` returns validators+cluster; the
Alpenglow board shows names/icons + cluster panel; an Alpenglow validator page
shows the 3 live sections; mainnet/testnet unaffected.

## Out of Scope
- Historical Alpenglow epoch rewards (API is live-only).
- `/live/schedule`, `/live/trend`, `/live/health` (future).
- Persisting live data to SQLite.
