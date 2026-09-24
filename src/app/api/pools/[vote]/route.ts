import { NextResponse } from "next/server";
import type { ValidatorMetrics } from "solana-pool-fit";
import { getPoolIndex, verdictsFor } from "@/lib/pools";
import { NETWORKS, isValidNetwork } from "@/lib/networks";
import { loadPoolIndex, loadValidatorSnapshots } from "@/lib/db";
import type { Network, ValidatorData } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Solana vote accounts are base58-encoded Ed25519 public keys, which encode
// to 43 or 44 characters — narrower than the general 32-44 pubkey format
// accepted elsewhere, per the task-5 brief.
const VOTE_ACCOUNT_RE = /^[1-9A-HJ-NP-Za-km-z]{43,44}$/;

/**
 * Maps SolStat's ValidatorData onto solana-pool-fit's ValidatorMetrics.
 *
 * Only fields SolStat genuinely measures are populated; every other `auto`
 * criterion field is left `undefined` on purpose. Substituting a worst-case
 * value (e.g. commission: 100) would manufacture a false blocker, and
 * `undefined` is the only value evaluateRule() treats as "not measured"
 * rather than "measured and failed" (see solana-pool-fit's rules.ts) — so
 * `skipRate`, which SolStat types as nullable, must be coalesced to
 * `undefined` rather than passed through as `null`.
 *
 * `totalScore` (validators.app score) is never mapped to `wiz_score_30d_mean`
 * (Stakewiz Wiz Score, a different scale) and `creditEfficiency`/
 * `tvcPercent` are never mapped to `vote_success` — they are related but not
 * equal metrics. Both substitutions are forbidden by the task-5 brief.
 */
function toMetrics(validator: ValidatorData): ValidatorMetrics {
  return {
    voteAccount: validator.votePubkey,
    activated_stake: validator.activatedStake,
    commission: validator.commission,
    skip_rate: validator.skipRate ?? undefined,
    superminority: validator.inSuperminority,
    // Not available from SolStat's local data sources (see task-5 brief).
    mev_commission_bps: undefined,
    epochs_active: undefined,
    is_jito: undefined,
    vote_success: undefined,
    wiz_score_30d_mean: undefined,
  };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ vote: string }> },
) {
  try {
    const { vote } = await params;
    const { searchParams } = new URL(request.url);
    const network = (searchParams.get("network") || "mainnet") as Network;

    if (!isValidNetwork(network)) {
      return NextResponse.json({ error: "Invalid network" }, { status: 400 });
    }
    if (!NETWORKS[network].supportsPools) {
      return NextResponse.json({ error: "Stake pools exist on mainnet only" }, { status: 404 });
    }
    if (!VOTE_ACCOUNT_RE.test(vote)) {
      return NextResponse.json({ error: "Invalid vote account format" }, { status: 400 });
    }

    const validator = loadValidatorSnapshots(network)?.find((v) => v.votePubkey === vote);
    if (!validator) {
      return NextResponse.json({ error: "Validator not found" }, { status: 404 });
    }

    const index = await getPoolIndex(network);
    // getPoolIndex() has just ensured the cache row for this network reflects
    // the current epoch (fetching if it was stale); reading it back here is a
    // cheap SQLite read that avoids a second fetchEpoch RPC call.
    const cached = loadPoolIndex(network);
    if (!cached) {
      return NextResponse.json({ error: "Failed to determine current epoch" }, { status: 500 });
    }

    const verdicts = verdictsFor(index, toMetrics(validator));
    return NextResponse.json({ voteAccount: vote, epoch: cached.epoch, verdicts });
  } catch (error) {
    console.error("Failed to build pool verdicts:", error);
    return NextResponse.json({ error: "Failed to load pool verdicts" }, { status: 500 });
  }
}
