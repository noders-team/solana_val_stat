# Alpenglow Testnet Support — Design

**Date:** 2026-06-17
**Status:** Approved (design)
**Author:** code audit follow-up

## Goal

Add Solana's Alpenglow volunteer testnet as a third selectable network on the
dashboard, alongside Mainnet and Testnet, as a **view-only** monitoring view
(no staking). Reuse the existing unified board (validator table, analytics,
network stats, validator detail) with no separate route.

## Context & Findings

Alpenglow is a separate community/volunteer test cluster (live since 2026-05-11),
running a new consensus design. RPC endpoint: `https://rpc.ag.validblocks.com/`.

Probed 2026-06-17 — the cluster exposes **standard Solana JSON-RPC**:

- `getVoteAccounts` → 86 current + 10 delinquent, with standard `epochCredits`,
  `activatedStake`, `commission`, `nodePubkey`, `votePubkey`, `lastVote`.
- `getEpochInfo` → epoch 44, `slotsInEpoch: 54000` (smaller than mainnet).
- `getInflationRate` → `total ≈ 0.0796`.
- `getBlockProduction` → standard `byIdentity: [leaderSlots, blocksProduced]`.
- `getVersion` → `solana-core: "0.4.4"` (the Alpenglow client).

Therefore all existing metric computation (TVC%, stake %, commission, skip rate,
estimated APY, superminority, Nakamoto coefficient) works unchanged against
Alpenglow.

Three integration gaps require handling:

1. **No validator identities** — validators.app has no Alpenglow data. Must NOT
   fall back to testnet identities (would attach wrong/empty names). Validators
   render as shortened pubkeys (existing fallback).
2. **Version classification** — `getClientType("0.4.x")` currently returns
   `"firedancer"`. The Agave/Firedancer "latest version" detection is meaningless
   for Alpenglow and must be skipped; show the raw version distribution instead.
3. **No Trillium** — already gated to mainnet-only; Alpenglow inherits no Trillium.

## Chosen Approach: Centralized Network Config (Approach C)

Introduce a single source of truth for networks, replacing the `RPC_URLS`
constant currently duplicated across four files and the scattered
`network === "mainnet"` / `network !== "testnet" && network !== "mainnet"` checks.

This also resolves the RPC-URL duplication tech debt flagged in the 2026-06-16
audit (CLAUDE.md notes two copies that "must stay in sync").

### New module: `src/lib/networks.ts`

```ts
export type Network = "mainnet" | "testnet" | "alpenglow";

interface NetworkConfig {
  key: Network;
  label: string;
  rpcUrl: string;
  supportsIdentity: boolean;  // validators.app names/avatars/scores
  supportsStaking: boolean;   // wallet StakeForm
  supportsTrillium: boolean;  // Trillium rewards data
}

export const NETWORKS: Record<Network, NetworkConfig> = {
  mainnet:  { key: "mainnet",  label: "Mainnet",  rpcUrl: "https://api.mainnet-beta.solana.com", supportsIdentity: true,  supportsStaking: true,  supportsTrillium: true  },
  testnet:  { key: "testnet",  label: "Testnet",  rpcUrl: "https://api.testnet.solana.com",      supportsIdentity: true,  supportsStaking: true,  supportsTrillium: false },
  alpenglow:{ key: "alpenglow",label: "Alpenglow",rpcUrl: "https://rpc.ag.validblocks.com/",      supportsIdentity: false, supportsStaking: false, supportsTrillium: false },
};

export const NETWORK_LIST: NetworkConfig[] = [NETWORKS.mainnet, NETWORKS.testnet, NETWORKS.alpenglow];
export function isValidNetwork(x: unknown): x is Network { return typeof x === "string" && x in NETWORKS; }
export function getRpcUrl(n: Network): string { return NETWORKS[n].rpcUrl; }
```

The `Network` type moves here; `src/lib/types.ts` re-exports it (or imports from
here) so existing imports keep working.

> Note: today `testnet` has `supportsTrillium: false` even though current code
> gates Trillium on `network === "mainnet"`. The flag preserves that exact
> behavior; no testnet behavior changes.

## Component Changes

### `src/lib/networks.ts` (new)
As above. Single source of truth.

### `src/lib/types.ts`
Re-export `Network` from `networks.ts` to avoid breaking existing imports.

### `src/lib/solana.ts`
- Replace local `RPC_URLS` with `getRpcUrl(network)`.
- `fetchValidatorIdentities`: if `!NETWORKS[network].supportsIdentity`, return an
  empty `Map` immediately (no validators.app call, no SQLite identity fallback).
- Version distribution: per-validator `softwareVersion` is sourced from
  validators.app identity data (not from RPC). With identities skipped on
  Alpenglow, all validators have `softwareVersion: null` → `versionDistribution`
  naturally becomes `{ unknown: N }`, and `getClientType(null)` returns
  `"unknown"` (NOT firedancer — so the `0.4.x`→firedancer concern does not arise
  per-validator). The only remaining issue is that the RPC `getVersion` ("0.4.4")
  is pushed into `latestVersions` as the authoritative "latest Agave" — which is
  meaningless for Alpenglow. Fix: gate that push on `supportsIdentity`, so
  `latestVersions` stays empty for Alpenglow. Because version data is entirely
  identity-derived, `supportsIdentity` is the correct and sufficient gate.

### API routes (`rpc`, `wallet`, `validator/[identity]`, `validators`, `epoch-history`, `trillium`)
- Replace hardcoded `RPC_URLS` with `getRpcUrl()`.
- Replace `network !== "testnet" && network !== "mainnet"` validation with
  `!isValidNetwork(x)`.
- `rpc/route.ts`: network allowlist now includes alpenglow automatically via
  `isValidNetwork`. (Method allowlist / rate limit unchanged.)

### `src/context/NetworkContext.tsx`
No change needed (`setNetwork` already accepts any `Network`; default stays
`mainnet`).

### `src/app/page.tsx`
Replace the local `NETWORKS` array with `NETWORK_LIST` from the config. The tabs
render dynamically, so the Alpenglow tab appears automatically.

### Staking gate
`StakeForm` (and/or its parent `ValidatorDetail`): when
`!NETWORKS[network].supportsStaking`, render a short "Staking not available on
this network" note instead of the form. **Decision:** the header "Connect Wallet"
button stays visible app-wide for consistency (it is not per-network); only the
StakeForm is suppressed on non-staking networks.

### Trillium
`ValidatorPageClient` already gates Trillium on mainnet; switch the condition to
`NETWORKS[network].supportsTrillium` for clarity. Alpenglow shows no Trillium
sections.

## Data Flow

Unchanged from the existing pipeline; only the RPC URL and identity/version
handling vary by network:

```
useValidators(network) → /api/validators?network=alpenglow
  → fetchValidatorsData("alpenglow")
    → getRpcUrl("alpenglow") → https://rpc.ag.validblocks.com/
    → standard RPC (vote accounts, epoch, block production, inflation)
    → identities skipped (supportsIdentity:false) → pubkey fallback
  → metrics computed identically → 60s cache (per-network key "alpenglow")
```

## Edge Cases

- Missing names → shortened-pubkey fallback already exists in table/detail/modal.
- `slotsInEpoch` read dynamically from RPC (54000 for Alpenglow); nothing hardcoded.
- Per-network SQLite caches/epoch-history keyed by `"alpenglow"` — isolation already present.
- Commission 100% common on the test cluster → APY computes to ~0 for those; correct.
- If the Alpenglow RPC is unreachable, existing stale-cache fallback applies.

## Testing

No test framework configured (per CLAUDE.md). Verification via:
- `tsc --noEmit` — clean.
- `npm run lint` — no new errors.
- `npm run build` — succeeds.
- Manual: switch to Alpenglow tab, confirm validator table populates (pubkeys,
  TVC, stake, skip rate), analytics/network stats render, no staking form, no
  Trillium on detail page.

## Out of Scope

- Staking on Alpenglow (view-only by decision).
- Validator names/avatars for Alpenglow (no upstream source).
- Trillium for Alpenglow.
