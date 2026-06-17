import { NextResponse } from "next/server";
import { fetchAlpenglowLive } from "@/lib/trilliumAlpenglow";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await fetchAlpenglowLive();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Alpenglow API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Alpenglow live data" },
      { status: 500 },
    );
  }
}
