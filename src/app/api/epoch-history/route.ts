import { NextResponse } from "next/server";
import * as db from "@/lib/db";
import type { Network } from "@/lib/types";
import { isValidPubkey } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const network = (searchParams.get("network") || "testnet") as Network;
    const votePubkey = searchParams.get("votePubkey");

    if (network !== "testnet" && network !== "mainnet") {
      return NextResponse.json(
        { error: "Invalid network. Use 'testnet' or 'mainnet'" },
        { status: 400 },
      );
    }

    if (votePubkey) {
      if (!isValidPubkey(votePubkey)) {
        return NextResponse.json(
          { error: "Invalid votePubkey format" },
          { status: 400 },
        );
      }
      const history = db.loadValidatorEpochHistory(votePubkey, network);
      return NextResponse.json({ network, votePubkey, history });
    }

    const snapshots = db.loadEpochHistory(network);
    const summary = snapshots.map((s) => ({
      epoch: s.epoch,
      timestamp: s.timestamp,
      totalStake: s.totalStake,
      activeValidators: s.activeValidators,
      validatorCount: s.entries.length,
    }));

    return NextResponse.json({ network, epochs: summary });
  } catch (error) {
    console.error("Failed to fetch epoch history:", error);
    return NextResponse.json(
      { error: "Failed to fetch epoch history" },
      { status: 500 },
    );
  }
}
