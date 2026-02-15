import { NextResponse } from "next/server";
import { fetchTrilliumData } from "@/lib/trillium";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ identity: string }> }
) {
  const { identity } = await params;

  if (!identity || identity.length < 32) {
    return NextResponse.json({ error: "Invalid identity" }, { status: 400 });
  }

  const data = await fetchTrilliumData(identity);
  return NextResponse.json(data);
}
