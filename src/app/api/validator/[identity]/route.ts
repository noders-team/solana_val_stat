import { NextResponse } from "next/server";
import { Connection, PublicKey } from "@solana/web3.js";
import { fetchValidatorsData } from "@/lib/solana";
import * as db from "@/lib/db";
import type { Network, SingleValidatorResponse } from "@/lib/types";
import { isValidPubkey } from "@/lib/validation";

const RPC_URLS: Record<Network, string> = {
  testnet: "https://api.testnet.solana.com",
  mainnet: "https://api.mainnet-beta.solana.com",
};

const LAMPORTS_PER_SOL = 1_000_000_000;

async function fetchAccountBalances(
  network: Network,
  votePubkey: string,
  nodePubkey: string,
): Promise<{ voteAccountBalance: number | null; identityBalance: number | null }> {
  try {
    const connection = new Connection(RPC_URLS[network], "confirmed");
    const [voteBal, idBal] = await Promise.all([
      connection.getBalance(new PublicKey(votePubkey)).catch(() => null),
      connection.getBalance(new PublicKey(nodePubkey)).catch(() => null),
    ]);
    return {
      voteAccountBalance: voteBal !== null ? voteBal / LAMPORTS_PER_SOL : null,
      identityBalance: idBal !== null ? idBal / LAMPORTS_PER_SOL : null,
    };
  } catch {
    return { voteAccountBalance: null, identityBalance: null };
  }
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

// In-memory cache reference (same objects as solana.ts cache)
// We re-use fetchValidatorsData which has its own 60s cache

export async function GET(
  request: Request,
  { params }: { params: Promise<{ identity: string }> },
) {
  try {
    const { identity } = await params;
    const { searchParams } = new URL(request.url);
    const networkParam = searchParams.get("network") as Network | null;

    if (!isValidPubkey(identity)) {
      return NextResponse.json(
        { error: "Invalid validator identity format" },
        { status: 400 },
      );
    }

    if (networkParam && networkParam !== "testnet" && networkParam !== "mainnet") {
      return NextResponse.json(
        { error: "Invalid network. Use 'testnet' or 'mainnet'" },
        { status: 400 },
      );
    }

    // Strategy: try in-memory (via fetchValidatorsData) → SQLite → force fetch
    const networksToSearch: Network[] = networkParam
      ? [networkParam]
      : ["testnet", "mainnet"];

    for (const net of networksToSearch) {
      // Try from the live cache (triggers RPC if stale, falls back to SQLite)
      try {
        const data = await fetchValidatorsData(net);
        const validator = data.validators.find(
          (v) => v.nodePubkey === identity || v.votePubkey === identity,
        );
        if (validator) {
          const [epochHistory, balances] = await Promise.all([
            Promise.resolve(db.loadValidatorEpochHistory(validator.votePubkey, net)),
            fetchAccountBalances(net, validator.votePubkey, validator.nodePubkey),
          ]);
          const resp: SingleValidatorResponse = {
            validator,
            networkStats: data.networkStats,
            epochInfo: data.epochInfo,
            network: net,
            timestamp: data.timestamp,
            epochHistory: epochHistory.length > 0 ? epochHistory : undefined,
            isStale: data.isStale,
            ...balances,
          };
          return NextResponse.json(resp);
        }
      } catch {
        // fetchValidatorsData failed entirely for this network, try SQLite directly
      }

      // Try SQLite directly
      const dbResult = db.loadValidatorByNodePubkey(identity, net);
      if (dbResult) {
        const statsData = db.loadNetworkStats(net);
        const [epochHistory, balances] = await Promise.all([
          Promise.resolve(db.loadValidatorEpochHistory(dbResult.validator.votePubkey, net)),
          fetchAccountBalances(net, dbResult.validator.votePubkey, dbResult.validator.nodePubkey),
        ]);
        const resp: SingleValidatorResponse = {
          validator: dbResult.validator,
          networkStats: statsData?.stats ?? ({} as never),
          epochInfo: statsData?.epochInfo ?? ({} as never),
          network: net,
          timestamp: statsData?.timestamp ?? Date.now(),
          epochHistory: epochHistory.length > 0 ? epochHistory : undefined,
          isStale: true,
          ...balances,
        };
        return NextResponse.json(resp);
      }
    }

    return NextResponse.json(
      { error: "Validator not found" },
      { status: 404 },
    );
  } catch (error) {
    console.error("Failed to fetch validator:", error);
    return NextResponse.json(
      { error: "Failed to fetch validator data" },
      { status: 500 },
    );
  }
}
