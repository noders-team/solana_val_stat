import { NextResponse } from "next/server";
import { poolSummary } from "@/lib/pool-members";
import { getPoolCatalogue, getPoolEntry, getPoolIndex } from "@/lib/pools";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const index = await getPoolIndex("mainnet");
    const stats = Object.fromEntries(getPoolCatalogue().map(({ pool }) => {
      const mint = getPoolEntry(pool)?.mint;
      return [pool, mint ? poolSummary(index, mint) : null];
    }));
    return NextResponse.json({ stats });
  } catch (error) {
    console.error("Failed to load pool statistics:", error);
    return NextResponse.json({ error: "Unable to load pool statistics" }, { status: 503 });
  }
}
