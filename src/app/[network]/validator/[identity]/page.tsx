import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidNetwork, NETWORKS } from "@/lib/networks";
import * as db from "@/lib/db";
import { fetchValidatorsData } from "@/lib/solana";
import type { Network, NetworkStats, ValidatorData } from "@/lib/types";
import { isValidPubkey } from "@/lib/validation";
import ValidatorPageClient from "./ValidatorPageClient";

// The wait for the live data. After the 60s cache expires, fetchValidatorsData refetches from RPC (seconds), and
// crawlers and link previews wait for the metadata, so a slow refetch falls back to SQLite instead.
const METADATA_TIMEOUT_MS = 1_500;

type FoundValidator = { validator: ValidatorData; creditMode?: NetworkStats["creditMode"] };

/** Resolves to null after ms; the promise itself is not cancelled (a refetch goes on and warms the cache). */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** The validator by identity or vote key in the live data (the 60s cache the /api/validator route uses). null on failure. */
async function findLive(network: Network, identity: string): Promise<FoundValidator | null> {
  try {
    const data = await fetchValidatorsData(network);
    const validator = data.validators.find(v => v.nodePubkey === identity || v.votePubkey === identity);
    return validator ? { validator, creditMode: data.networkStats.creditMode } : null;
  } catch {
    return null;
  }
}

/** The live data if it answers within METADATA_TIMEOUT_MS, else the last SQLite snapshot of the validator (identity or vote key). */
async function findValidator(network: Network, identity: string): Promise<FoundValidator | null> {
  const live = await withTimeout(findLive(network, identity), METADATA_TIMEOUT_MS);
  if (live) return live;
  const stored = db.loadValidatorByKey(identity, network);
  return stored ? { validator: stored, creditMode: db.loadNetworkStats(network)?.stats.creditMode } : null;
}

interface PageProps {
  params: Promise<{ network: string; identity: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { network, identity } = await params;
  if (!isValidNetwork(network)) return {};
  const label = NETWORKS[network].label;
  const shortId = identity.slice(0, 8) + "..." + identity.slice(-4);
  if (!isValidPubkey(identity)) return { title: `Validator ${shortId} — Solana ${label} — NODERS` };

  // Richer metadata from the same in-process data the /api/validator route uses: no HTTP call to our own API,
  // since prod has no base URL for it. Any failure falls back to the short-key title below.
  try {
    const found = await findValidator(network, identity);
    if (found) {
      const { validator: v, creditMode } = found;
      const name = v.name || shortId;
      const description = [
        v.tvcPercent !== null
          ? `${creditMode === "stake-weighted" ? "Vote efficiency" : "TVC"}: ${v.tvcPercent.toFixed(1)}%`
          : null,
        v.skipRate !== null ? `Skip: ${v.skipRate.toFixed(1)}%` : null,
        `Stake: ${v.activatedStake.toLocaleString("en-US")} SOL`,
        `Commission: ${v.commission}%`,
      ].filter(Boolean).join(" | ");

      return {
        title: `${name} — Solana ${label} Validator — NODERS`,
        description: `Solana ${label} validator ${name}: ${description}`,
        openGraph: {
          title: `${name} — Solana ${label} Validator`,
          description,
        },
      };
    }
  } catch {
    // Fall through to default metadata
  }

  return {
    title: `Validator ${shortId} — Solana ${label} — NODERS`,
    description: `Solana ${label} validator statistics for ${shortId}`,
  };
}

export default async function ValidatorPage({ params }: PageProps) {
  const { network, identity } = await params;
  if (!isValidNetwork(network)) notFound();
  return <ValidatorPageClient key={`${network}-${identity}`} identity={identity} />;
}
