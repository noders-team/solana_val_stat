import { NextResponse } from "next/server";
import { fetchValidatorsData } from "@/lib/solana";
import type { Network } from "@/lib/types";
import { isValidNetwork } from "@/lib/networks";
import { rpcFailureReason } from "@/lib/rpc-fallback";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const network = (searchParams.get("network") || "testnet") as Network;

    if (!isValidNetwork(network)) {
      return NextResponse.json(
        { error: "Invalid network" },
        { status: 400 }
      );
    }

    const data = await fetchValidatorsData(network);
    return NextResponse.json(data);
  } catch (error) {
    console.error(`Failed to fetch validators: ${rpcFailureReason(error)}`);
    return NextResponse.json(
      { error: "Failed to fetch validator data" },
      { status: 500 }
    );
  }
}
