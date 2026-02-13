import { NextResponse } from "next/server";
import type { Network } from "@/lib/types";

export const dynamic = "force-dynamic";

const RPC_URLS: Record<Network, string> = {
  testnet: "https://api.testnet.solana.com",
  mainnet: "https://api.mainnet-beta.solana.com",
};

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const network = (searchParams.get("network") || "mainnet") as Network;

  if (network !== "testnet" && network !== "mainnet") {
    return NextResponse.json({ error: "invalid network" }, { status: 400 });
  }

  try {
    const body = await request.text();

    const res = await fetch(RPC_URLS[network], {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });

    const data = await res.text();

    return new NextResponse(data, {
      status: res.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("RPC proxy error:", error);
    return NextResponse.json(
      { jsonrpc: "2.0", error: { code: -32000, message: "RPC proxy error" }, id: null },
      { status: 502 },
    );
  }
}
