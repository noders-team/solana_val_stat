# Alpenglow Trillium Live Integration — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Surface Trillium's Alpenglow live-cluster data (different API from mainnet) as Alpenglow-specific validator-detail sections + a cluster panel + table name/icon enrichment.

**Architecture:** New server-side client `src/lib/trilliumAlpenglow.ts` (token flow + Origin/Referer headers), new route `/api/alpenglow`, new hook `useAlpenglowLive`, wired into `page.tsx` (cluster panel + table enrichment) and `ValidatorPageClient`/`ValidatorDetail` (3 new sections). Gated on a new `alpenglowLive` capability flag.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript.

> **Reference the spec** `docs/superpowers/specs/2026-06-17-alpenglow-trillium-live-design.md` for full endpoint shapes, the complete field list, and UI placement. This plan gives the task order + the non-obvious code (token flow, header requirements, normalization). Match existing code style.

> **Testing note:** no test framework. Gate each task with `node_modules/.bin/tsc --noEmit` (deps installed). Final task runs lint + build + manual curl. Commit after each task.

---

## Task 1: Types + capability flag

**Files:** Modify `src/lib/networks.ts`, `src/lib/types.ts`

- [ ] **Step 1:** In `src/lib/networks.ts`, add `alpenglowLive: boolean;` to the `NetworkConfig` interface. Set `alpenglowLive: false` on mainnet and testnet, `alpenglowLive: true` on alpenglow. Leave `supportsTrillium` values unchanged.

- [ ] **Step 2:** In `src/lib/types.ts`, add the interfaces exactly as defined in the spec's "Types" section: `AlpenglowValidatorLive`, `AlpenglowCluster`, `AlpenglowEpoch`, `AlpenglowStats`, `AlpenglowAnomaly`, `AlpenglowLiveData`.

- [ ] **Step 3:** Run `node_modules/.bin/tsc --noEmit` — expect clean.

- [ ] **Step 4:** Commit: `git commit -am "feat: add alpenglowLive flag and live data types"`

---

## Task 2: Live API client

**Files:** Create `src/lib/trilliumAlpenglow.ts`

- [ ] **Step 1:** Create the client. Key requirements (do NOT omit headers — without them the API returns "forbidden"; without the token, 401):

```ts
import type {
  AlpenglowLiveData, AlpenglowValidatorLive, AlpenglowCluster,
  AlpenglowEpoch, AlpenglowStats, AlpenglowAnomaly,
} from "./types";

const API_BASE = "https://alpenglow-api.trillium.so/live";
const ORIGIN = "https://alpenglow.trillium.so";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const CACHE_TTL = 60_000;

let tokenCache: { token: string; expiresAt: number } | null = null;
let dataCache: { data: AlpenglowLiveData; expiry: number } | null = null;

function headers(): HeadersInit {
  return { Origin: ORIGIN, Referer: `${ORIGIN}/`, "User-Agent": UA };
}

function toNum(x: unknown): number | null {
  if (x === null || x === undefined) return null;
  const n = typeof x === "number" ? x : parseFloat(String(x));
  return Number.isFinite(n) ? n : null;
}

async function getToken(force = false): Promise<string> {
  const now = Date.now();
  if (!force && tokenCache && now < tokenCache.expiresAt - 60_000) {
    return tokenCache.token;
  }
  const res = await fetch(`${API_BASE}/init`, { headers: headers() });
  if (!res.ok) throw new Error(`Alpenglow init ${res.status}`);
  const json = (await res.json()) as { token: string; ttl: number };
  tokenCache = { token: json.token, expiresAt: now + json.ttl * 1000 };
  return json.token;
}

async function getJson(path: string): Promise<unknown> {
  const fetchOnce = async () => {
    const token = await getToken();
    const sep = path.includes("?") ? "&" : "?";
    const url = `${API_BASE}/${path}${sep}_t=${encodeURIComponent(token)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      return await fetch(url, { headers: headers(), signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
  let res = await fetchOnce();
  if (res.status === 401) {
    await getToken(true); // token expired — refresh once
    res = await fetchOnce();
  }
  if (!res.ok) throw new Error(`Alpenglow ${path} ${res.status}`);
  return res.json();
}
```

Then add normalizers and the public fetch (map snake_case → the camelCase types from the spec; use `toNum` for every numeric, `Boolean()` for `is_bam`, `?? null` for nullable strings):

```ts
function normValidator(r: Record<string, unknown>): AlpenglowValidatorLive {
  return {
    identityPubkey: String(r.identity_pubkey),
    voteAccount: (r.vote_account as string) ?? null,
    name: (r.name as string) ?? null,
    iconUrl: (r.icon_url as string) ?? null,
    version: (r.version as string) ?? null,
    clientType: (r.client_type as string) ?? null,
    activatedStake: toNum(r.activated_stake) ?? 0,
    currentEpochCredits: toNum(r.current_epoch_credits) ?? 0,
    epochSkipRate: toNum(r.epoch_skip_rate),
    blocks: toNum(r.blocks) ?? 0,
    votesCast: toNum(r.votes_cast) ?? 0,
    totalRev: toNum(r.total_rev) ?? 0,
    priorityFees: toNum(r.priority_fees) ?? 0,
    tipDeposits: toNum(r.tip_deposits) ?? 0,
    revPerBlock: toNum(r.rev_per_block) ?? 0,
    avgLatency: toNum(r.avg_latency),
    avgSlotMs: toNum(r.avg_slot_ms),
    asName: (r.asname as string) ?? null,
    metro: (r.metro as string) ?? null,
    isBam: Boolean(r.is_bam),
    delinquent: Boolean(r.delinquent),
  };
}

export async function fetchAlpenglowLive(): Promise<AlpenglowLiveData> {
  const now = Date.now();
  if (dataCache && now < dataCache.expiry) return dataCache.data;

  try {
    const [top, cluster, epoch, stats, anomalies] = await Promise.all([
      getJson("top?window=15m&limit=1500&min_blocks=1"),
      getJson("cluster"),
      getJson("epoch"),
      getJson("stats?window=15m"),
      getJson("anomalies"),
    ]);

    const c = cluster as Record<string, unknown>;
    const e = epoch as Record<string, unknown>;
    const sMetrics = (stats as { metrics?: Record<string, unknown> }).metrics ?? {};
    const data: AlpenglowLiveData = {
      validators: ((top as { rows?: Record<string, unknown>[] }).rows ?? []).map(normValidator),
      cluster: {
        consensusType: String(c.consensus_type ?? ""),
        alpenglowFeatureActive: Boolean(c.alpenglow_feature_active),
        finalityP50Ms5m: toNum(c.finality_lag_p50_ms_5m),
        finalityP95Ms5m: toNum(c.finality_lag_p95_ms_5m),
        finalityP50Ms1h: toNum(c.finality_lag_p50_ms_1h),
        finalityP95Ms1h: toNum(c.finality_lag_p95_ms_1h),
        epoch: toNum(c.epoch) ?? 0,
        blockHeight: toNum(c.block_height) ?? 0,
      },
      epoch: {
        blocksThisEpoch: toNum(e.blocks_this_epoch) ?? 0,
        pctComplete: toNum(e.pct_complete) ?? 0,
        recentSlotMs: toNum(e.recent_slot_ms),
        recentTps: toNum(e.recent_tps),
      },
      stats: {
        blocks: toNum(sMetrics.blocks) ?? 0,
        avgSlotMs: toNum(sMetrics.avg_slot_ms),
        totalRev: toNum(sMetrics.total_rev) ?? 0,
        priorityFees: toNum(sMetrics.priority_fees) ?? 0,
        totalCu: toNum(sMetrics.total_cu) ?? 0,
        userTx: toNum(sMetrics.user_tx) ?? 0,
      },
      anomalies: ((anomalies as { rows?: Record<string, unknown>[] }).rows ?? []).map((a) => ({
        id: toNum(a.id) ?? 0,
        detectedAt: String(a.detected_at ?? ""),
        kind: String(a.kind ?? ""),
        severity: String(a.severity ?? ""),
        message: String(a.message ?? ""),
        leaderName: (a.leader_name as string) ?? null,
      })),
      fetchedAt: now,
    };
    dataCache = { data, expiry: now + CACHE_TTL };
    return data;
  } catch (err) {
    console.error("[alpenglow] fetch error:", err);
    if (dataCache) return { ...dataCache.data, stale: true };
    throw err;
  }
}
```

- [ ] **Step 2:** `node_modules/.bin/tsc --noEmit` — clean.
- [ ] **Step 3:** Commit: `git add src/lib/trilliumAlpenglow.ts && git commit -m "feat: add Alpenglow live Trillium API client"`

---

## Task 3: API route

**Files:** Create `src/app/api/alpenglow/route.ts`

- [ ] **Step 1:**

```ts
import { NextResponse } from "next/server";
import { fetchAlpenglowLive } from "@/lib/trilliumAlpenglow";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await fetchAlpenglowLive();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Alpenglow API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Alpenglow live data" },
      { status: 500 },
    );
  }
}
```

- [ ] **Step 2:** `node_modules/.bin/tsc --noEmit` — clean.
- [ ] **Step 3:** Commit: `git add src/app/api/alpenglow/route.ts && git commit -m "feat: add /api/alpenglow live data route"`

---

## Task 4: Hook

**Files:** Create `src/hooks/useAlpenglowLive.ts`

- [ ] **Step 1:** Mirror the request-id guard pattern from `src/hooks/useValidators.ts`:

```ts
"use client";

import { useState, useEffect, useRef } from "react";
import type { AlpenglowLiveData } from "@/lib/types";

export function useAlpenglowLive(enabled: boolean) {
  const [data, setData] = useState<AlpenglowLiveData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestReqId = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setData(null);
      return;
    }
    const fetchData = async () => {
      const reqId = ++latestReqId.current;
      try {
        const res = await fetch("/api/alpenglow");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: AlpenglowLiveData = await res.json();
        if (reqId !== latestReqId.current) return;
        setData(json);
        setError(null);
      } catch (err) {
        if (reqId !== latestReqId.current) return;
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (reqId === latestReqId.current) setLoading(false);
      }
    };
    setLoading(true);
    fetchData();
    const interval = setInterval(fetchData, 60_000);
    return () => clearInterval(interval);
  }, [enabled]);

  return { data, loading, error };
}
```

- [ ] **Step 2:** `node_modules/.bin/tsc --noEmit` — clean.
- [ ] **Step 3:** Commit: `git add src/hooks/useAlpenglowLive.ts && git commit -m "feat: add useAlpenglowLive polling hook"`

---

## Task 5: Validator detail — 3 Alpenglow live sections

**Files:** Modify `src/app/validator/[identity]/ValidatorPageClient.tsx`, `src/components/ValidatorDetail.tsx`

- [ ] **Step 1:** In `ValidatorPageClient.tsx`, import `useAlpenglowLive` and `NETWORKS`. Call:

```ts
const { data: agLive } = useAlpenglowLive(NETWORKS[network].alpenglowLive);
const agValidator = agLive?.validators.find(
  (v) => v.identityPubkey === data?.validator.nodePubkey,
) ?? undefined;
```

Pass two new props to `<ValidatorDetail>`: `alpenglowLive={agValidator}` and `alpenglowCluster={agLive?.cluster ?? undefined}`.

- [ ] **Step 2:** In `ValidatorDetail.tsx`, extend the props interface with optional
`alpenglowLive?: AlpenglowValidatorLive` and `alpenglowCluster?: AlpenglowCluster | null` (import the types). Destructure them.

- [ ] **Step 3:** Where the existing Trillium sections render, add (after them) three new sections that render only when `alpenglowLive` is present. Follow the existing section/stat-card markup in the file for visual consistency. Content per the spec:
  - **Revenue (live):** `totalRev`, `priorityFees`, `tipDeposits`, `revPerBlock`.
  - **Performance & Latency:** `avgLatency` (ms), `avgSlotMs` (ms), `epochSkipRate` (%), `blocks`, `votesCast`, and finality `alpenglowCluster?.finalityP50Ms5m` / `finalityP95Ms5m` (ms).
  - **Infrastructure:** `asName`, `metro`, `version`, `clientType`, `isBam` (Yes/No).
  Guard every numeric with a null check (show "—" when null). Reuse the file's existing number-formatting helpers.

- [ ] **Step 4:** `node_modules/.bin/tsc --noEmit` — clean.
- [ ] **Step 5:** Commit: `git add -A && git commit -m "feat: render Alpenglow live sections on validator detail"`

---

## Task 6: Main board — cluster panel + table name/icon enrichment

**Files:** Modify `src/app/page.tsx`

- [ ] **Step 1:** Import `useAlpenglowLive` and `NETWORKS`. Call `const { data: agLive } = useAlpenglowLive(NETWORKS[network].alpenglowLive);`

- [ ] **Step 2:** When `network` is alpenglow and `agLive` is present, render a compact cluster panel above the table: consensus type, finality lag p50/p95 (5m), epoch `pctComplete` %, `recentTps`, and anomalies (count + the few most recent with severity color). Match existing card styling (`bg-[#1a1f2e] rounded-xl ...`).

- [ ] **Step 3:** Table name/icon enrichment. Build `const agByPubkey = new Map(agLive?.validators.map((v) => [v.identityPubkey, v]) ?? []);` Before passing `data.validators` to the table, when on alpenglow map each validator to fill missing display fields from the live row:

```ts
const validatorsForTable =
  network === "alpenglow" && agLive
    ? data.validators.map((v) => {
        const live = agByPubkey.get(v.nodePubkey);
        return live && (!v.name || !v.avatarUrl)
          ? { ...v, name: v.name ?? live.name, avatarUrl: v.avatarUrl ?? live.iconUrl }
          : v;
      })
    : data.validators;
```

Pass `validatorsForTable` to the table component instead of `data.validators`. (Confirm the actual prop names `name` / `avatarUrl` against `ValidatorData` in `types.ts`; adjust if different.)

- [ ] **Step 4:** `node_modules/.bin/tsc --noEmit` — clean.
- [ ] **Step 5:** Commit: `git add src/app/page.tsx && git commit -m "feat: Alpenglow cluster panel and table name/icon enrichment"`

---

## Task 7: Verification

- [ ] **Step 1:** `node_modules/.bin/tsc --noEmit` — clean.
- [ ] **Step 2:** `npm run lint` — 0 errors (pre-existing warnings OK).
- [ ] **Step 3:** `VALIDATORS_APP_TOKEN=dummy_build_token npm run build` — succeeds.
- [ ] **Step 4:** Manual (dev server): `curl -s localhost:3000/api/alpenglow | python3 -c "import sys,json;d=json.load(sys.stdin);print('validators',len(d['validators']),'consensus',d['cluster']['consensusType'],'anomalies',len(d['anomalies']))"` — expect non-zero validators, `consensus alpenglow`.
- [ ] **Step 5:** Manual visual: Alpenglow tab shows cluster panel + validator names/icons; an Alpenglow validator page shows the 3 live sections; mainnet/testnet unchanged.
