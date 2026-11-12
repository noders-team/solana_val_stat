import type { ValidatorData, EpochInfo, NetworkStats, ValidatorsResponse, Network, EpochSnapshot } from "./types";
import * as db from "./db";
import { NETWORKS } from "./networks";
import type { Connection } from "@solana/web3.js";
import { rpcConnection, rpcFailureReason, withRpcFallback } from "./rpc-fallback";
import { fetchAlpenglowLive } from "./trilliumAlpenglow";
import { warmValidatorLogos } from "./validator-logo-cache";
import { estimatedInflationApy, parseEpochCredits, stakeWeightedCredits, weightedCreditReference } from "./vote-credits";
import { compareValidatorVersions, validatorClientFamily } from "./validator-versions";
import { bestIntervalCredits } from "./tvc-batches";
import { slotSeconds } from "./slot-time";

const VALIDATORS_APP_BASE = "https://www.validators.app/api/v1/validators";
const LAMPORTS_PER_SOL = 1_000_000_000;

// Per-network caches
const cache: Record<Network, { data: ValidatorsResponse | null; timestamp: number }> = {
  testnet: { data: null, timestamp: 0 },
  mainnet: { data: null, timestamp: 0 },
  alpenglow: { data: null, timestamp: 0 },
};
const CACHE_TTL = 60_000;

const identityCache: Record<Network, { data: Map<string, ValidatorIdentity> | null; timestamp: number }> = {
  testnet: { data: null, timestamp: 0 },
  mainnet: { data: null, timestamp: 0 },
  alpenglow: { data: null, timestamp: 0 },
};
const IDENTITY_CACHE_TTL = 10 * 60_000; // 10 minutes (avoid rate limits)
// Deduplicates concurrent identity refreshes per network so two simultaneous
// requests don't both launch the multi-page validators.app fetch (which would
// double the request volume and risk tripping the rate limit it tries to avoid).
const inFlightIdentities: Partial<Record<Network, Promise<Map<string, ValidatorIdentity>>>> = {};

// TVC batch tracking — 5-minute credit snapshots, 2-hour ring buffer
const BATCH_INTERVAL_MS = 5 * 60_000;
const BATCH_MAX_SNAPSHOTS = 24;

interface BatchSnapshot {
  timestamp: number;
  epoch: number;
  maxCredits: number;
  entries: Map<string, number>; // votePubkey → currentEpochCredits
}

const batchBuffer: Record<Network, {
  snapshots: BatchSnapshot[];
  lastSnapshotTimestamp: number;
  lastEpoch: number;
}> = {
  testnet: { snapshots: [], lastSnapshotTimestamp: 0, lastEpoch: 0 },
  mainnet: { snapshots: [], lastSnapshotTimestamp: 0, lastEpoch: 0 },
  alpenglow: { snapshots: [], lastSnapshotTimestamp: 0, lastEpoch: 0 },
};

function maybeRecordBatch(
  network: Network,
  epoch: number,
  validators: ValidatorData[],
): void {
  const buf = batchBuffer[network];
  const now = Date.now();

  // Epoch changed — credits reset, old deltas are meaningless
  if (buf.lastEpoch !== 0 && epoch !== buf.lastEpoch) {
    buf.snapshots = [];
    buf.lastSnapshotTimestamp = 0;
  }
  buf.lastEpoch = epoch;

  // Too soon since last snapshot
  if (now - buf.lastSnapshotTimestamp < BATCH_INTERVAL_MS) return;

  // Max credits among active (non-delinquent) validators
  const activeCredits = validators
    .filter((v) => !v.delinquent)
    .map((v) => v.currentEpochCredits);
  const maxCredits = activeCredits.length > 0 ? Math.max(...activeCredits) : 0;

  const entries = new Map<string, number>();
  for (const v of validators) {
    entries.set(v.votePubkey, v.currentEpochCredits);
  }

  buf.snapshots.push({ timestamp: now, epoch, maxCredits, entries });

  // Persist to SQLite
  db.saveBatchSnapshot(network, epoch, now, maxCredits, entries);

  // Ring buffer cap
  if (buf.snapshots.length > BATCH_MAX_SNAPSHOTS) {
    buf.snapshots = buf.snapshots.slice(-BATCH_MAX_SNAPSHOTS);
  }

  buf.lastSnapshotTimestamp = now;
}

interface ValidatorIdentity {
  name: string | null;
  avatarUrl: string | null;
  website: string | null;
  details: string | null;
  softwareVersion: string | null;
  dataCenterKey: string | null;
  totalScore: number | null;
}

interface ValidatorsAppEntry {
  account: string;
  vote_account: string;
  name: string | null;
  avatar_url: string | null;
  avatar_file_url: string | null;
  www_url: string | null;
  details: string | null;
  software_version: string | null;
  data_center_key: string | null;
  total_score: number | null;
}

/**
 * Identity data for Alpenglow comes from Trillium's live API (name, icon,
 * software version) since validators.app does not index that cluster.
 * fetchAlpenglowLive has its own 60s cache and stale fallback; on a hard
 * failure the table simply shows pubkeys, same as before this source existed.
 */
async function fetchAlpenglowIdentities(): Promise<Map<string, ValidatorIdentity>> {
  try {
    const live = await fetchAlpenglowLive();
    return new Map(
      live.validators.map((v) => [
        v.identityPubkey,
        {
          name: v.name,
          avatarUrl: v.iconUrl,
          website: null,
          details: null,
          softwareVersion: v.version,
          dataCenterKey: null,
          totalScore: null,
        },
      ]),
    );
  } catch (err) {
    console.error("Failed to fetch Alpenglow identities from Trillium:", err);
    return new Map();
  }
}

async function fetchValidatorIdentities(network: Network): Promise<Map<string, ValidatorIdentity>> {
  // Networks without validators.app coverage: use the Alpenglow live source
  // when available, otherwise no names/avatars. Returning early also prevents
  // falling back to another network's data.
  if (!NETWORKS[network].supportsIdentity) {
    return NETWORKS[network].alpenglowLive ? fetchAlpenglowIdentities() : new Map();
  }
  const now = Date.now();
  const cached = identityCache[network];
  if (cached.data && now - cached.timestamp < IDENTITY_CACHE_TTL) {
    return cached.data;
  }

  // Coalesce concurrent refreshes onto a single in-flight fetch per network.
  const existing = inFlightIdentities[network];
  if (existing) return existing;

  const promise = fetchIdentitiesUncached(network, cached.data, now).finally(() => {
    delete inFlightIdentities[network];
  });
  inFlightIdentities[network] = promise;
  return promise;
}

async function fetchIdentitiesUncached(
  network: Network,
  staleData: Map<string, ValidatorIdentity> | null,
  now: number,
): Promise<Map<string, ValidatorIdentity>> {
  const token = process.env.VALIDATORS_APP_TOKEN;
  if (!token) {
    console.warn("VALIDATORS_APP_TOKEN not set, using cached identities");
    return staleData ?? db.loadIdentities(network) ?? new Map();
  }

  // Only reached when supportsIdentity is true. validators.app supports only
  // mainnet/testnet today; any future identity-bearing network must map here.
  const appNetwork = network === "mainnet" ? "mainnet" : "testnet";
  const baseUrl = `${VALIDATORS_APP_BASE}/${appNetwork}.json`;
  const identityMap = new Map<string, ValidatorIdentity>();

  try {
    // The list endpoint supports up to 9,999 entries in one response. Fetching
    // pages separately could hit a rate limit midway and cache a partial list.
    const res = await fetch(`${baseUrl}?limit=9999`, {
      headers: { Token: token, "User-Agent": "SolStat/1.0" },
    });
    if (!res.ok) {
      throw new Error(`validators.app API error (${network}): ${res.status}`);
    }

    const entries: ValidatorsAppEntry[] = await res.json();
    if (!Array.isArray(entries) || entries.length === 0) {
      throw new Error(`validators.app returned no identities for ${network}`);
    }

    for (const entry of entries) {
      const identity: ValidatorIdentity = {
        name: entry.name || null,
        avatarUrl: entry.avatar_file_url || entry.avatar_url || null,
        website: entry.www_url || null,
        details: entry.details || null,
        softwareVersion: entry.software_version || null,
        dataCenterKey: entry.data_center_key || null,
        totalScore: entry.total_score ?? null,
      };

      // Index by identity (node) account only — vote_account can be
      // reassigned and causes mismatches when used as a lookup key.
      if (entry.account) identityMap.set(entry.account, identity);
    }

    console.log(`Fetched ${identityMap.size} validator identities for ${network} from validators.app`);
  } catch (err) {
    console.error(`Failed to fetch validator identities (${network}):`, err);
  }

  // Only cache if we got results; on error, return stale cache or empty map
  if (identityMap.size > 0) {
    identityCache[network] = { data: identityMap, timestamp: now };
    // Persist to SQLite
    db.saveIdentities(network, identityMap);
  } else if (staleData && staleData.size > 0) {
    console.log(`Keeping stale identity cache for ${network} (${staleData.size} entries)`);
    return staleData;
  } else {
    // Try loading from SQLite as last resort
    const dbIdentities = db.loadIdentities(network);
    if (dbIdentities && dbIdentities.size > 0) {
      console.log(`Loaded ${dbIdentities.size} identities from SQLite for ${network}`);
      identityCache[network] = { data: dbIdentities, timestamp: now - IDENTITY_CACHE_TTL + 60_000 }; // expire in 1min
      return dbIdentities;
    }
  }

  return identityMap;
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function computeSuperminority(validators: { stakePercent: number }[]): {
  superminoritySet: Set<number>;
  nakamotoCoefficient: number;
  superminorityStakePercent: number;
} {
  // Sort by stake descending
  const indexed = validators.map((v, i) => ({ index: i, stake: v.stakePercent }));
  indexed.sort((a, b) => b.stake - a.stake);

  let cumulative = 0;
  const superminoritySet = new Set<number>();
  let nakamotoCoefficient = 0;

  for (const item of indexed) {
    cumulative += item.stake;
    superminoritySet.add(item.index);
    if (cumulative >= 33.33 && nakamotoCoefficient === 0) {
      nakamotoCoefficient = superminoritySet.size;
      break;
    }
  }

  return {
    superminoritySet,
    nakamotoCoefficient,
    superminorityStakePercent: cumulative,
  };
}

function computeTopNStakePercent(validators: { stakePercent: number }[], n: number): number {
  const sorted = [...validators].sort((a, b) => b.stakePercent - a.stakePercent);
  return sorted.slice(0, n).reduce((sum, v) => sum + v.stakePercent, 0);
}

function computeVersionDistribution(
  validators: { softwareVersion: string | null; delinquent: boolean }[],
  rpcVersion: string | null,
): {
  distribution: Record<string, number>;
  latestVersions: string[];
} {
  const distribution: Record<string, number> = {};
  for (const v of validators) {
    const ver = v.softwareVersion || "unknown";
    distribution[ver] = (distribution[ver] || 0) + 1;
  }

  // Agave latest: use Solana Foundation RPC version (authoritative source)
  // Use a separate observed reference for native Firedancer and Frankendancer.
  const latestVersions: string[] = [];

  if (rpcVersion) {
    latestVersions.push(rpcVersion);
  }

  // Firedancer: Foundation RPC doesn't run FD, so use validator consensus
  const clientVersions: Record<"firedancer" | "frankendancer", Record<string, number>> = {
    firedancer: {},
    frankendancer: {},
  };
  for (const v of validators.filter((v) => !v.delinquent)) {
    const ver = v.softwareVersion || "unknown";
    if (ver === "unknown") continue;
    const family = validatorClientFamily(ver);
    if (family === "firedancer" || family === "frankendancer") {
      clientVersions[family][ver] = (clientVersions[family][ver] || 0) + 1;
    }
  }
  for (const family of ["firedancer", "frankendancer"] as const) {
    const credible = Object.entries(clientVersions[family]).filter(([, count]) => count >= 2);
    if (credible.length > 0) {
      const best = credible.reduce((a, b) => compareValidatorVersions(a[0], b[0]) >= 0 ? a : b)[0];
      latestVersions.push(best);
    }
  }

  return { distribution, latestVersions };
}

// One refresh per network at a time: concurrent callers (the API routes, the collector and page metadata) after the
// cache expires share it instead of each starting the whole RPC and validators.app fetch.
const inFlightValidators: Partial<Record<Network, Promise<ValidatorsResponse>>> = {};

export async function fetchValidatorsData(network: Network = "testnet"): Promise<ValidatorsResponse> {
  const cached = cache[network];
  if (cached.data && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  const pending = inFlightValidators[network];
  if (pending) return pending;
  const refresh = refreshValidatorsData(network).finally(() => {
    delete inFlightValidators[network];
  });
  inFlightValidators[network] = refresh;
  return refresh;
}

async function refreshValidatorsData(network: Network): Promise<ValidatorsResponse> {
  const cached = cache[network];

  // Hydrate batch buffer from SQLite on first call (after restart)
  const buf = batchBuffer[network];
  if (buf.snapshots.length === 0 && buf.lastEpoch === 0) {
    // We need a rough epoch number — try loading from SQLite network stats
    const dbStats = db.loadNetworkStats(network);
    if (dbStats) {
      const dbBatches = db.loadBatchSnapshots(network, dbStats.epochInfo.epoch, BATCH_MAX_SNAPSHOTS);
      if (dbBatches.length > 0) {
        buf.snapshots = dbBatches;
        buf.lastEpoch = dbStats.epochInfo.epoch;
        buf.lastSnapshotTimestamp = dbBatches[dbBatches.length - 1].timestamp;
        console.log(`[db] Hydrated ${dbBatches.length} batch snapshots for ${network} from SQLite`);
      }
    }
  }

  try {
    return await fetchFromRpc(network);
  } catch (err) {
    console.error(`[rpc] Failed to fetch from RPC for ${network}: ${rpcFailureReason(err)}`);

    // Return stale in-memory cache if available
    if (cached.data) {
      console.log(`[cache] Returning stale in-memory cache for ${network}`);
      return { ...cached.data, isStale: true };
    }

    // Fall back to SQLite
    return loadFromSqlite(network);
  }
}

function loadFromSqlite(network: Network): ValidatorsResponse {
  const validators = db.loadValidatorSnapshots(network);
  const statsData = db.loadNetworkStats(network);

  if (!validators || !statsData) {
    throw new Error(`No cached data available for ${network}`);
  }

  console.log(`[db] Serving ${validators.length} validators from SQLite for ${network}`);
  return {
    validators,
    networkStats: statsData.stats,
    epochInfo: statsData.epochInfo,
    network,
    timestamp: statsData.timestamp,
    isStale: true,
  };
}

// Total supply moves by inflation only, so one read per hour is plenty; it is
// the slowest call in the RPC set (5-10s on public mainnet).
const SUPPLY_CACHE_TTL = 60 * 60_000;
const supplyCache: Partial<Record<Network, { value: number; timestamp: number }>> = {};

async function cachedTotalSupply(network: Network, connection: Connection): Promise<number | null> {
  const cached = supplyCache[network];
  if (cached && Date.now() - cached.timestamp < SUPPLY_CACHE_TTL) return cached.value;
  try {
    const supply = await connection.getSupply({ excludeNonCirculatingAccountsList: true });
    const value = supply.value.total / LAMPORTS_PER_SOL;
    supplyCache[network] = { value, timestamp: Date.now() };
    return value;
  } catch (err) {
    console.warn(`[rpc] ${network} getSupply failed (${rpcFailureReason(err)}); APY uses the last known supply`);
    return cached?.value ?? null;
  }
}

async function fetchFromRpc(network: Network): Promise<ValidatorsResponse> {
  const now = Date.now();
  const identitiesPromise = fetchValidatorIdentities(network);
  // All RPC reads come from one node so vote accounts, epoch and block
  // production describe the same moment; a transport failure retries the set.
  const [voteAccountsResult, epochInfoResult, blockProductionResult, inflationResult, rpcVersionResult, totalSupply, performanceSamples] =
    await withRpcFallback(network, "validators", (url) => {
      const connection = rpcConnection(url);
      return Promise.all([
        connection.getVoteAccounts(),
        connection.getEpochInfo(),
        connection.getBlockProduction().catch(() => null),
        connection.getInflationRate().catch(() => null),
        connection.getVersion().catch(() => null),
        cachedTotalSupply(network, connection),
        connection.getRecentPerformanceSamples(10).catch(() => null),
      ]);
    });
  const identities = await identitiesPromise;

  const epochInfo: EpochInfo = {
    epoch: epochInfoResult.epoch,
    slotIndex: epochInfoResult.slotIndex,
    slotsInEpoch: epochInfoResult.slotsInEpoch,
    absoluteSlot: epochInfoResult.absoluteSlot,
    blockHeight: epochInfoResult.blockHeight ?? 0,
    transactionCount: epochInfoResult.transactionCount ?? null,
  };

  const blockProduction = blockProductionResult?.value?.byIdentity ?? {};

  const allAccounts = [
    ...voteAccountsResult.current.map((v) => ({ ...v, delinquent: false })),
    ...voteAccountsResult.delinquent.map((v) => ({ ...v, delinquent: true })),
  ];

  // Sum lamports as BigInt: total network stake (~4e17 lamports on mainnet)
  // exceeds Number.MAX_SAFE_INTEGER (9e15), so a plain number sum accumulates
  // rounding error that skews stakePercent.
  const totalStakeLamportsBig = allAccounts.reduce(
    (sum, v) => sum + BigInt(Math.round(v.activatedStake)),
    BigInt(0)
  );
  const totalStakeLamports = Number(totalStakeLamportsBig);
  const totalStake = totalStakeLamports / LAMPORTS_PER_SOL;

  // Inflation rate: use from RPC or fallback
  const inflationRate = inflationResult?.total
    ? inflationResult.total * 100
    : 5.5; // fallback ~5.5%

  const validators: ValidatorData[] = allAccounts.map((account) => {
    const stakeSOL = account.activatedStake / LAMPORTS_PER_SOL;
    const stakePercent =
      totalStakeLamports > 0
        ? (account.activatedStake / totalStakeLamports) * 100
        : 0;

    // epochCredits array: [epoch, cumulativeCredits, previousCumulativeCredits]
    const credits = parseEpochCredits(account.epochCredits, epochInfo.epoch);
    const currentEpochCredits = credits.current;
    const epochCredits = credits.last;
    const previousEpochCredits = credits.previous;
    const epochCreditsHistory = credits.history;

    const bp = blockProduction[account.nodePubkey];
    const leaderSlots = bp ? bp[0] : 0;
    const blocksProduced = bp ? bp[1] : 0;
    const skipRate =
      leaderSlots > 0
        ? ((leaderSlots - blocksProduced) / leaderSlots) * 100
        : null;

    // Credit efficiency: % of epoch slots the validator voted on.
    // Uses slotIndex + 1 (slots are 0-indexed) to match projectedEpochCredits,
    // and clamps to 100 since a validator votes at most once per slot.
    const creditEfficiency =
      epochInfo.slotIndex > 0
        ? Math.min((currentEpochCredits / (epochInfo.slotIndex + 1)) * 100, 100)
        : null;

    // Vote lag: how many slots behind the validator's last vote is
    const voteLagSlots = epochInfo.absoluteSlot - account.lastVote;

    const identity = identities.get(account.nodePubkey);

    return {
      votePubkey: account.votePubkey,
      nodePubkey: account.nodePubkey,
      activatedStake: stakeSOL,
      commission: account.commission,
      lastVote: account.lastVote,
      rootSlot: (account as unknown as { rootSlot: number }).rootSlot ?? 0,
      currentEpochCredits,
      epochCredits,
      previousEpochCredits,
      epochVoteAccount: account.epochVoteAccount,
      delinquent: account.delinquent,
      tvcPercent: null, // computed below
      missedCredits: null, // computed below
      projectedEpochCredits: null, // computed below
      skipRate,
      leaderSlots,
      blocksProduced,
      voteCreditsRank: 0,
      stakePercent,
      estimatedAPY: null, // computed below
      creditEfficiency,
      voteLagSlots,
      inSuperminority: false, // computed below
      epochCreditsHistory,
      tvcBatches: null,
      name: identity?.name ?? null,
      avatarUrl: identity?.avatarUrl ?? null,
      website: identity?.website ?? null,
      details: identity?.details ?? null,
      softwareVersion: identity?.softwareVersion ?? null,
      dataCenterKey: identity?.dataCenterKey ?? null,
      totalScore: identity?.totalScore ?? null,
    };
  });

  // Raw credits are only comparable on classic per-slot clusters. On clusters
  // reporting stake-proportional rewards, compare credits per SOL instead.
  // The current format is detected from RPC data because test clusters change.
  const stakeWeighted = stakeWeightedCredits(
    validators,
    epochInfo.slotIndex,
    allAccounts.some(account => account.epochCredits.some(([epoch]) => !Number.isSafeInteger(epoch))),
  );
  // Early in a weighted epoch, reward posting is uneven and the ratio is not
  // yet representative. Keep the score unavailable until 5% of slots pass.
  const weightedReady = epochInfo.slotsInEpoch > 0 && epochInfo.slotIndex / epochInfo.slotsInEpoch >= 0.05;
  const weightedReference = stakeWeighted && weightedReady ? weightedCreditReference(validators) : 0;
  const creditBasis = (v: ValidatorData): number => {
    if (!stakeWeighted) return v.currentEpochCredits;
    return v.activatedStake > 0 ? v.currentEpochCredits / v.activatedStake : 0;
  };
  const activeBasis = validators
    .filter((v) => !v.delinquent)
    .map(creditBasis);
  const maxBasis = stakeWeighted ? weightedReference : activeBasis.length > 0 ? Math.max(...activeBasis) : 0;
  const activeCredits = validators
    .filter((v) => !v.delinquent)
    .map((v) => v.currentEpochCredits);
  const maxCredits = activeCredits.length > 0 ? Math.max(...activeCredits) : 0;
  for (const v of validators) {
    v.tvcPercent =
      maxBasis > 0 && !(stakeWeighted && v.delinquent)
        ? Math.min((creditBasis(v) / maxBasis) * 100, 100)
        : null;
    if (stakeWeighted) v.creditEfficiency = null;
    // "Missed credits" (max - credits) is meaningless on stake-weighted networks
    // (it would just reflect the stake gap to the largest validator).
    v.missedCredits =
      stakeWeighted
        ? null
        : maxCredits > 0
          ? Math.max(maxCredits - v.currentEpochCredits, 0)
          : null;
    v.projectedEpochCredits =
      !stakeWeighted && epochInfo.slotIndex > 0
        ? Math.round((v.currentEpochCredits / (epochInfo.slotIndex + 1)) * epochInfo.slotsInEpoch)
        : null;
  }

  // Rank by the same basis as the displayed score, not by total stake.
  const sortedByCredits = [...validators]
    .filter((v) => !v.delinquent)
    .sort((a, b) => creditBasis(b) - creditBasis(a));
  sortedByCredits.forEach((v, i) => {
    v.voteCreditsRank = i + 1;
  });
  validators
    .filter((v) => v.delinquent)
    .forEach((v) => {
      v.voteCreditsRank = sortedByCredits.length + 1;
    });

  // Estimated inflation APY. tvcPercent is TVC on per-slot clusters and the
  // stake-normalized vote efficiency on stake-weighted ones; it stays null
  // until efficiency is measurable, which leaves the estimate unavailable too.
  // The 5.5% inflation fallback above is a display default, never an APY input.
  const measuredInflation = inflationResult?.total ? inflationResult.total * 100 : null;
  for (const v of validators) {
    v.estimatedAPY = estimatedInflationApy(measuredInflation, totalSupply, totalStake, v.tvcPercent, v.commission);
  }

  // Compute superminority. superminoritySet holds indices into `validators`,
  // so it is the single source of truth for both the flags and the count.
  const { superminoritySet, nakamotoCoefficient, superminorityStakePercent } =
    computeSuperminority(validators);
  for (const idx of superminoritySet) {
    validators[idx].inSuperminority = true;
  }

  // Network stats
  const activeValidators = validators.filter((v) => !v.delinquent);
  const skipRates = activeValidators
    .map((v) => v.skipRate)
    .filter((s): s is number => s !== null);
  const avgSkipRate =
    skipRates.length > 0
      ? skipRates.reduce((a, b) => a + b, 0) / skipRates.length
      : 0;
  const medianSkipRate = computeMedian(skipRates);

  const commissions = activeValidators.map((v) => v.commission);
  const avgCommission =
    commissions.length > 0
      ? commissions.reduce((a, b) => a + b, 0) / commissions.length
      : 0;
  const medianCommission = computeMedian(commissions);

  const top10StakePercent = computeTopNStakePercent(validators, 10);
  const top20StakePercent = computeTopNStakePercent(validators, 20);

  // getVersion() returns { "solana-core": "3.1.10", "feature-set": ... }
  const rpcVersion = rpcVersionResult?.["solana-core"] ?? null;

  // Only treat the RPC version as "latest" when validators actually report
  // versions; otherwise it would be a latest version nobody is on.
  const hasVersionData = validators.some((v) => v.softwareVersion !== null);
  const { distribution: versionDistribution, latestVersions } =
    computeVersionDistribution(validators, hasVersionData ? rpcVersion : null);

  // Epoch ETA
  const remainingSlots = epochInfo.slotsInEpoch - epochInfo.slotIndex;
  const secondsPerSlot = slotSeconds(performanceSamples, NETWORKS[network].fallbackSlotSeconds);
  const epochEtaSeconds = secondsPerSlot !== null ? remainingSlots * secondsPerSlot : null;

  // Compute max credits per epoch across all active validators
  const maxEpochCredits: Record<number, number> = {};
  for (const v of activeValidators) {
    for (const [epoch, credits] of v.epochCreditsHistory) {
      if (!maxEpochCredits[epoch] || credits > maxEpochCredits[epoch]) {
        maxEpochCredits[epoch] = credits;
      }
    }
  }

  const networkStats: NetworkStats = {
    creditMode: stakeWeighted ? "stake-weighted" : "per-slot",
    totalValidators: validators.length,
    activeValidators: activeValidators.length,
    delinquentValidators: validators.filter((v) => v.delinquent).length,
    totalStake,
    epoch: epochInfo.epoch,
    epochProgress:
      epochInfo.slotsInEpoch > 0
        ? (epochInfo.slotIndex / epochInfo.slotsInEpoch) * 100
        : 0,
    avgSkipRate,
    avgCommission,
    epochEtaSeconds,
    nakamotoCoefficient,
    medianSkipRate,
    medianCommission,
    top10StakePercent,
    top20StakePercent,
    superminorityCount: superminoritySet.size,
    superminorityStakePercent,
    versionDistribution,
    latestVersions,
    inflationRate,
    maxEpochCredits,
  };

  // Record TVC batch snapshot and attach batch history to each validator
  maybeRecordBatch(network, epochInfo.epoch, validators);
  const buf = batchBuffer[network];
  if (buf.snapshots.length > 0) {
    const intervalReferences = buf.snapshots.map((snap, index) =>
      index === 0 ? null : bestIntervalCredits(buf.snapshots[index - 1].entries, snap.entries)
    );
    for (const v of validators) {
      v.tvcBatches = buf.snapshots.map((snap, index) => ({
        timestamp: snap.timestamp,
        credits: snap.entries.get(v.votePubkey) ?? 0,
        maxCredits: snap.maxCredits,
        bestIntervalCredits: intervalReferences[index],
      }));
    }
  }

  const result: ValidatorsResponse = {
    validators,
    networkStats,
    epochInfo,
    network,
    timestamp: now,
  };

  cache[network] = { data: result, timestamp: now };

  // Persist to SQLite for crash recovery / fallback
  db.saveValidatorSnapshots(network, validators);
  db.saveNetworkStats(network, networkStats, epochInfo);

  // A small bounded warmup makes the next visit use locally cached logos.
  // It must never delay the validator data response.
  warmValidatorLogos([...validators]
    .sort((a, b) => b.activatedStake - a.activatedStake)
    .slice(0, 48)
    .map(v => v.avatarUrl));

  // Record server-side epoch snapshot
  const epochSnapshot: EpochSnapshot = {
    epoch: epochInfo.epoch,
    network,
    timestamp: now,
    totalStake: networkStats.totalStake,
    activeValidators: networkStats.activeValidators,
    creditMode: networkStats.creditMode,
    slotIndex: epochInfo.slotIndex,
    slotsInEpoch: epochInfo.slotsInEpoch,
    entries: validators.map((v) => ({
      votePubkey: v.votePubkey,
      credits: v.currentEpochCredits,
      stake: v.activatedStake,
      skipRate: v.skipRate,
      commission: v.commission,
      delinquent: v.delinquent,
    })),
  };
  db.saveEpochSnapshot(network, epochSnapshot);

  // Clean old batch snapshots from previous epochs
  db.cleanOldBatches(network, epochInfo.epoch);

  return result;
}
