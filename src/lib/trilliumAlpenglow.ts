import type {
  AlpenglowLiveData,
  AlpenglowValidatorLive,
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
    const sMetrics =
      (stats as { metrics?: Record<string, unknown> }).metrics ?? {};
    const data: AlpenglowLiveData = {
      validators: (
        (top as { rows?: Record<string, unknown>[] }).rows ?? []
      ).map(normValidator),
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
        tipDeposits: toNum(sMetrics.tip_deposits) ?? 0,
        totalCu: toNum(sMetrics.total_cu) ?? 0,
        userTx: toNum(sMetrics.user_tx) ?? 0,
      },
      anomalies: (
        (anomalies as { rows?: Record<string, unknown>[] }).rows ?? []
      ).map((a) => ({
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
