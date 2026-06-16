import { NextResponse } from "next/server";
import type { Network } from "@/lib/types";

export const dynamic = "force-dynamic";

const RPC_URLS: Record<Network, string> = {
  testnet: "https://api.testnet.solana.com",
  mainnet: "https://api.mainnet-beta.solana.com",
};

// Default-deny: only the JSON-RPC methods the in-browser wallet flow needs are
// proxied. Everything else (e.g. getProgramAccounts) is rejected so the proxy
// cannot be abused as a free relay for heavy upstream queries.
const ALLOWED_METHODS = new Set<string>([
  "sendTransaction",
  "simulateTransaction",
  "getBalance",
  "getLatestBlockhash",
  "isBlockhashValid",
  "getSignatureStatuses",
  "getBlockHeight",
  "getSlot",
  "getEpochInfo",
  "getVersion",
  "getGenesisHash",
  "getAccountInfo",
  "getMultipleAccounts",
  "getMinimumBalanceForRentExemption",
  "getFeeForMessage",
  "getRecentPrioritizationFees",
]);

const MAX_BODY_BYTES = 64 * 1024; // 64 KB
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 120; // requests per IP per window

// Best-effort in-memory per-IP rate limiter (per server instance).
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX;
}

function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") || "unknown";
}

function methodsAllowed(payload: unknown): boolean {
  // Accept either a single JSON-RPC call or a batch array; every entry's
  // method must be allowlisted.
  const calls = Array.isArray(payload) ? payload : [payload];
  if (calls.length === 0 || calls.length > 10) return false;
  return calls.every(
    (call) =>
      call &&
      typeof call === "object" &&
      typeof (call as { method?: unknown }).method === "string" &&
      ALLOWED_METHODS.has((call as { method: string }).method),
  );
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const network = (searchParams.get("network") || "mainnet") as Network;

  if (network !== "testnet" && network !== "mainnet") {
    return NextResponse.json({ error: "invalid network" }, { status: 400 });
  }

  if (isRateLimited(getClientIp(request))) {
    return NextResponse.json({ error: "rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await request.text();

    if (body.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "request too large" }, { status: 413 });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(body);
    } catch {
      return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }

    if (!methodsAllowed(payload)) {
      return NextResponse.json({ error: "method not allowed" }, { status: 403 });
    }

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
