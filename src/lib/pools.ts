import {
  SPL_STAKE_POOL_PROGRAM_ID,
  buildPoolIndex,
  bundledRegistryDir,
  evaluatePool,
  fetchEpoch,
  fetchPoolAccounts,
  findMemberships,
  loadRegistry,
  type PoolEntry,
  type PoolIndex,
  type PoolVerdict,
  type ValidatorMetrics,
} from "solana-pool-fit";
import { loadPoolIndex, savePoolIndex } from "./db";
import { getRpcUrl } from "./networks";
import { currentPoolUrl, poolApplicationUrl } from "./pool-links";
import type { Network } from "./types";

export interface PoolCatalogueEntry {
  pool: string;
  label: string;
  kind: "pool" | "program";
  application: "none" | "form" | "invite";
  applicationUrl?: string;
  criteria?: { id: string; sourceUrl: string }[];
  criteriaTotal: number;
  criteriaCounts: { auto: number; attested: number; human: number };
  oldestVerifiedAt: string;
}

// The registry is a dozen small YAML files that never change at runtime, so it is
// parsed once per process rather than on every request.
let registryCache: PoolEntry[] | null = null;

function registry(): PoolEntry[] {
  if (!registryCache) registryCache = loadRegistry(bundledRegistryDir());
  return registryCache;
}

export function getPoolCatalogue(): PoolCatalogueEntry[] {
  return registry().map((entry) => {
    const counts = { auto: 0, attested: 0, human: 0 };
    for (const c of entry.criteria) counts[c.kind] += 1;
    return {
      pool: entry.pool,
      label: entry.label,
      kind: entry.kind,
      application: entry.application,
      applicationUrl: poolApplicationUrl(entry.pool, entry.application_url),
      criteria: entry.criteria.map((criterion) => ({ id: criterion.id, sourceUrl: currentPoolUrl(criterion.source_url) })),
      criteriaTotal: entry.criteria.length,
      criteriaCounts: counts,
      oldestVerifiedAt: entry.criteria.map((c) => c.verified_at).sort()[0] ?? "1970-01-01",
    };
  });
}

/** Pure: verdicts for an already-loaded index, so tests need no network. */
export function verdictsFor(index: PoolIndex, metrics: ValidatorMetrics): PoolVerdict[] {
  const memberships = findMemberships(index, metrics.voteAccount);
  const byMint = new Map(memberships.map((m) => [m.poolMint, m]));
  return registry().map((entry) => {
    const verdict = evaluatePool(entry, metrics, entry.mint ? byMint.get(entry.mint) : undefined);
    return {
      ...verdict,
      applicationUrl: poolApplicationUrl(entry.pool, verdict.applicationUrl),
      failed: verdict.failed.map((criterion) => ({ ...criterion, sourceUrl: currentPoolUrl(criterion.sourceUrl) })),
    };
  });
}

const BIGINT_TAG = "__bigint__";

/**
 * solana-pool-fit's PoolIndex carries raw `bigint` fields straight off the
 * decoded account bytes (ValidatorStakeInfo.activeStakeLamports and friends).
 * `bigint` has no JSON representation, and db.ts's cache is a plain
 * JSON.stringify/JSON.parse round trip — handing it a PoolIndex directly
 * makes JSON.stringify throw, which db.ts swallows and logs, so the write
 * silently never happens. The cache would then look empty on every request,
 * forcing a full getProgramAccounts call every time: exactly what the
 * per-epoch cache exists to prevent. The walk below is schema-agnostic (no
 * hardcoded field names) so it survives the package adding more bigint
 * fields later.
 */
function toJsonSafe(value: unknown): unknown {
  if (typeof value === "bigint") return { [BIGINT_TAG]: value.toString() };
  if (Array.isArray(value)) return value.map(toJsonSafe);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toJsonSafe(v)]));
  }
  return value;
}

/** Inverse of toJsonSafe: restores real bigint values from tagged objects. */
function fromJsonSafe(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(fromJsonSafe);
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (typeof obj[BIGINT_TAG] === "string") return BigInt(obj[BIGINT_TAG]);
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, fromJsonSafe(v)]));
  }
  return value;
}

// Coalesces concurrent cold-cache refreshes onto a single in-flight fetch per
// network — the same idiom as inFlightIdentities in solana.ts. Without this,
// every concurrent visitor misses the cache at the same instant on every
// epoch rollover (roughly every 2.5 days, since the cache key is the epoch)
// and each runs the ~17.5MB getProgramAccounts call: a stampede against the
// RPC endpoint at exactly the moment the page is already slowest.
const inFlightPoolIndex: Partial<Record<Network, Promise<PoolIndex>>> = {};

/**
 * Runs the fetch/build/cache-write, coalescing concurrent callers for the
 * same network onto one in-flight promise. Keyed on network only, not epoch,
 * which is safe: the promise is cleared the instant it settles (success or
 * failure, via .finally — a rejection must not poison the network forever),
 * so it never survives past the request(s) that started it. If an epoch
 * rollover happens mid-fetch, a caller who joins the in-flight fetch after
 * the rollover receives the epoch-N result instead of triggering a second
 * concurrent fetch — harmless, since the cache row is honestly tagged epoch
 * N and adjacent-epoch pool membership rarely differs, but it is a stale
 * result served across the boundary. The next call to getPoolIndex (after
 * this promise settles) sees the epoch mismatch and refetches, so the
 * staleness cannot outlive a single in-flight fetch.
 */
function fetchAndCacheIndex(network: Network, rpc: string, epoch: number): Promise<PoolIndex> {
  const existing = inFlightPoolIndex[network];
  if (existing) return existing;

  const promise = (async () => {
    const accounts = await fetchPoolAccounts(rpc, SPL_STAKE_POOL_PROGRAM_ID);
    const index = buildPoolIndex(accounts);
    savePoolIndex(network, epoch, toJsonSafe(index));
    return index;
  })().finally(() => {
    delete inFlightPoolIndex[network];
  });
  inFlightPoolIndex[network] = promise;
  return promise;
}

/**
 * Reads the pool index from cache, refetching only when the cached epoch is
 * behind the chain. getProgramAccounts on this program returns ~17.5MB in about
 * 3.6s, and membership changes at most once per epoch, so calling it per request
 * would be indefensible.
 */
export async function getPoolIndex(network: Network): Promise<PoolIndex> {
  const rpc = getRpcUrl(network);
  const epoch = await fetchEpoch(rpc);
  const cached = loadPoolIndex(network);
  if (cached && cached.epoch === epoch) return fromJsonSafe(cached.payload) as PoolIndex;

  return fetchAndCacheIndex(network, rpc, epoch);
}

export function getPoolEntry(slug: string) {
  return registry().find(entry => entry.pool === slug);
}
