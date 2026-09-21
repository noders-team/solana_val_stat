import { NextResponse } from "next/server";
import { getPoolCatalogue } from "@/lib/pools";
import { NETWORKS, isValidNetwork } from "@/lib/networks";
import type { Network } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const network = (searchParams.get("network") || "mainnet") as Network;

    if (!isValidNetwork(network)) {
      return NextResponse.json({ error: "Invalid network" }, { status: 400 });
    }
    if (!NETWORKS[network].supportsPools) {
      return NextResponse.json({ error: "Stake pools exist on mainnet only" }, { status: 404 });
    }

    return NextResponse.json({ catalogue: getPoolCatalogue() });
  } catch (error) {
    console.error("Failed to build pool catalogue:", error);
    return NextResponse.json({ error: "Failed to load pool catalogue" }, { status: 500 });
  }
}
