import { NextResponse } from "next/server";
import { getPoolEntry, getPoolIndex } from "@/lib/pools";
import { loadValidatorSnapshots } from "@/lib/db";
import { poolMembers } from "@/lib/pool-members";

export async function GET(_request: Request, { params }: { params: Promise<{ pool: string }> }) {
  const entry = getPoolEntry((await params).pool);
  if (!entry) return NextResponse.json({ error: "Pool not found" }, { status: 404 });
  if (!entry.mint) return NextResponse.json({ status: "unsupported" });
  try {
    const index = await getPoolIndex("mainnet");
    const result = poolMembers(index, entry.mint, loadValidatorSnapshots("mainnet") ?? []);
    return NextResponse.json(result ? { status: "available", ...result } : { status: "unavailable" });
  } catch {
    return NextResponse.json({ error: "Unable to load pool membership. Please retry." }, { status: 503 });
  }
}
