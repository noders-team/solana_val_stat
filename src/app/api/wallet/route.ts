import { NextResponse } from "next/server";
import { PublicKey, StakeProgram } from "@solana/web3.js";
import type { Network } from "@/lib/types";
import { isValidPubkey } from "@/lib/validation";
import { isValidNetwork } from "@/lib/networks";
import { rpcConnection, rpcFailureReason, withRpcFallback } from "@/lib/rpc-fallback";

export const dynamic = "force-dynamic";

const LAMPORTS_PER_SOL = 1_000_000_000;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address");
  const network = (searchParams.get("network") || "mainnet") as Network;

  if (!address) {
    return NextResponse.json({ error: "address required" }, { status: 400 });
  }
  if (!isValidPubkey(address)) {
    return NextResponse.json({ error: "invalid address format" }, { status: 400 });
  }
  if (!isValidNetwork(network)) {
    return NextResponse.json({ error: "invalid network" }, { status: 400 });
  }

  try {
    const pubkey = new PublicKey(address);
    // Fetch balance + stake accounts + epoch info in parallel, from one node
    const [lamports, stakeAccountsRaw, epochInfo] = await withRpcFallback(network, "wallet", (url) => {
      const connection = rpcConnection(url);
      return Promise.all([
        connection.getBalance(pubkey, "confirmed"),
        connection.getParsedProgramAccounts(StakeProgram.programId, {
          filters: [{ memcmp: { offset: 12, bytes: address } }],
        }),
        connection.getEpochInfo("confirmed"),
      ]);
    });

    const balance = lamports / LAMPORTS_PER_SOL;
    const currentEpoch = epochInfo.epoch;
    // u64::MAX sentinel meaning "not deactivating / not activated".
    const U64_MAX = 18446744073709551615;

    const stakeAccounts = stakeAccountsRaw.map((acc) => {
      const data = acc.account.data;
      let votePubkey: string | null = null;
      let status: "active" | "activating" | "deactivating" | "inactive" = "inactive";

      if ("parsed" in data) {
        const delegation = data.parsed?.info?.stake?.delegation;
        if (delegation) {
          votePubkey = delegation.voter ?? null;
          const deactivationEpoch = Number(delegation.deactivationEpoch);
          const activationEpoch = Number(delegation.activationEpoch);
          if (deactivationEpoch < Number.MAX_SAFE_INTEGER && deactivationEpoch !== U64_MAX) {
            status = "deactivating";
          } else if (activationEpoch >= currentEpoch) {
            // Stake delegated this epoch (or later) is still warming up.
            status = "activating";
          } else {
            status = "active";
          }
        }
      }

      return {
        pubkey: acc.pubkey.toBase58(),
        lamports: acc.account.lamports,
        votePubkey,
        status,
      };
    });

    stakeAccounts.sort((a, b) => b.lamports - a.lamports);

    return NextResponse.json({ balance, stakeAccounts });
  } catch (error) {
    console.error(`Wallet API error: ${rpcFailureReason(error)}`);
    return NextResponse.json({ error: "Failed to fetch wallet data" }, { status: 500 });
  }
}
