import { NextResponse } from "next/server";
import { fetchValidatorsData } from "@/lib/solana";
import type { Network } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const network = (searchParams.get("network") || "testnet") as Network;

    if (network !== "testnet" && network !== "mainnet") {
      return NextResponse.json(
        { error: "Invalid network. Use 'testnet' or 'mainnet'" },
        { status: 400 }
      );
    }

    const data = await fetchValidatorsData(network);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch validators:", error);
    return NextResponse.json(
      { error: "Failed to fetch validator data" },
      { status: 500 }
    );
  }
}
