import type { TrilliumData, TrilliumEpochReward } from "./types";
import { saveTrilliumCache, loadTrilliumCache } from "./db";

// --- In-memory cache (5min TTL) ---

const CACHE_TTL = 5 * 60 * 1000;
const memoryCache = new Map<string, { data: TrilliumData; expiry: number }>();

// --- Client type names ---

const CLIENT_TYPE_NAMES: Record<number, string> = {
  0: "Solana Labs",
  1: "Jito Labs",
  2: "Frankendancer",
  3: "Agave",
  4: "Paladin",
  5: "Sig",
  6: "Jito BAM",
  7: "Firedancer",
};

export function getClientTypeName(clientType: number | string | null | undefined): string {
  if (clientType === null || clientType === undefined) return "Unknown";
  const num = typeof clientType === "string" ? parseInt(clientType, 10) : clientType;
  if (isNaN(num)) return String(clientType);
  return CLIENT_TYPE_NAMES[num] ?? `Type ${num}`;
}

// --- Fetch ---

export async function fetchTrilliumData(identityPubkey: string): Promise<TrilliumData> {
  // 1. Check memory cache
  const cached = memoryCache.get(identityPubkey);
  if (cached && Date.now() < cached.expiry) {
    return cached.data;
  }

  // 2. Try fetching from Trillium API
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    const res = await fetch(
      `https://api.trillium.so/validator_rewards/${identityPubkey}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Trillium API ${res.status}`);
    }

    const raw = await res.json();

    // The API returns an array of epoch reward objects
    const epochRewards: TrilliumEpochReward[] = Array.isArray(raw) ? raw : [];

    const data: TrilliumData = {
      epochRewards,
      fetchedAt: Date.now(),
    };

    // Update caches
    memoryCache.set(identityPubkey, { data, expiry: Date.now() + CACHE_TTL });
    saveTrilliumCache(identityPubkey, data);

    return data;
  } catch (err) {
    console.error("[trillium] fetch error:", err);
  }

  // 3. Stale memory cache
  if (cached) {
    return cached.data;
  }

  // 4. SQLite fallback
  const dbData = loadTrilliumCache(identityPubkey);
  if (dbData) {
    memoryCache.set(identityPubkey, { data: dbData, expiry: Date.now() + CACHE_TTL });
    return dbData;
  }

  // 5. Empty result
  return { epochRewards: [], fetchedAt: Date.now() };
}
