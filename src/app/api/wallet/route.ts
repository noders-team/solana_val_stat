import { NextResponse } from "next/server";
import { Connection, PublicKey, StakeProgram } from "@solana/web3.js";
import type { Network } from "@/lib/types";

export const dynamic = "force-dynamic";

const RPC_URLS: Record<Network, string> = {
  testnet: "https://api.testnet.solana.com",
  mainnet: "https://api.mainnet-beta.solana.com",
};

const LAMPORTS_PER_SOL = 1_000_000_000;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address");
  const network = (searchParams.get("network") || "mainnet") as Network;

  if (!address) {
    return NextResponse.json({ error: "address required" }, { status: 400 });
  }
  if (network !== "testnet" && network !== "mainnet") {
    return NextResponse.json({ error: "invalid network" }, { status: 400 });
  }

  try {
    const pubkey = new PublicKey(address);
    const connection = new Connection(RPC_URLS[network], "confirmed");

    // Fetch balance + stake accounts in parallel
    const [lamports, stakeAccountsRaw] = await Promise.all([
      connection.getBalance(pubkey, "confirmed"),
      connection.getParsedProgramAccounts(StakeProgram.programId, {
        filters: [{ memcmp: { offset: 12, bytes: address } }],
      }),
    ]);

    const balance = lamports / LAMPORTS_PER_SOL;

    const stakeAccounts = stakeAccountsRaw.map((acc) => {
      const data = acc.account.data;
      let votePubkey: string | null = null;
      let status: "active" | "activating" | "deactivating" | "inactive" = "inactive";

      if ("parsed" in data) {
        const delegation = data.parsed?.info?.stake?.delegation;
        if (delegation) {
          votePubkey = delegation.voter ?? null;
          const deactivationEpoch = Number(delegation.deactivationEpoch);
          if (deactivationEpoch < Number.MAX_SAFE_INTEGER && deactivationEpoch !== 18446744073709551615) {
            status = "deactivating";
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
    console.error("Wallet API error:", error);
    return NextResponse.json({ error: "Failed to fetch wallet data" }, { status: 500 });
  }
}
