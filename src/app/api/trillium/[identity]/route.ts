import { NextResponse } from "next/server";
import { fetchTrilliumData } from "@/lib/trillium";
import { isValidPubkey } from "@/lib/validation";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ identity: string }> }
) {
  const { identity } = await params;

  if (!isValidPubkey(identity)) {
    return NextResponse.json({ error: "Invalid identity" }, { status: 400 });
  }

  try {
    const data = await fetchTrilliumData(identity);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Trillium API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Trillium data" },
      { status: 500 },
    );
  }
}
