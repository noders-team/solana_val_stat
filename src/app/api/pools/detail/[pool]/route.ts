import { NextResponse } from "next/server";
import { getPoolEntry, getPoolIndex } from "@/lib/pools";
import { loadValidatorSnapshots } from "@/lib/db";
import { poolMembers } from "@/lib/pool-members";
import { warmValidatorLogos } from "@/lib/validator-logo-cache";

export async function GET(_request: Request, { params }: { params: Promise<{ pool: string }> }) {
  const entry = getPoolEntry((await params).pool);
  if (!entry) return NextResponse.json({ error: "Pool not found" }, { status: 404 });
  if (!entry.mint) return NextResponse.json({ status: "unsupported" });
  try {
    const index = await getPoolIndex("mainnet");
    const result = poolMembers(index, entry.mint, loadValidatorSnapshots("mainnet") ?? []);
    if (result) warmValidatorLogos([...result.members]
      .sort((a, b) => b.activeSol - a.activeSol)
      .slice(0, 25)
      .map(member => member.avatarUrl));
    return NextResponse.json(result ? { status: "available", ...result } : { status: "unavailable" });
  } catch {
    return NextResponse.json({ error: "Unable to load pool membership. Please retry." }, { status: 503 });
  }
}
