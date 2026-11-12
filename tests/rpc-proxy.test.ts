import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/rpc/route";
import { mustNotRetry, rpcUrls } from "@/lib/rpc-fallback";

const call = (method: string, id = 1) => ({ jsonrpc: "2.0", id, method, params: [] });

/** The primary answers 503; the fallback answers 200. Returns the URLs that were called. */
function primaryDown() {
  const urls: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input);
    urls.push(url);
    return url === rpcUrls("mainnet")[0]
      ? new Response("<html>busy</html>", { status: 503, statusText: "Service Unavailable" })
      : new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "ok" }), { status: 200 });
  });
  return urls;
}

let ip = 0;
function proxy(payload: unknown) {
  // A new client address for each call keeps the per-IP rate limit out of the way.
  ip += 1;
  return POST(new Request("http://localhost/api/rpc?network=mainnet", {
    method: "POST",
    headers: { "x-forwarded-for": `10.0.0.${ip}` },
    body: JSON.stringify(payload),
  }));
}

describe("RPC proxy fallback", () => {
  afterEach(() => vi.restoreAllMocks());

  it("finds sendTransaction and requestAirdrop in a single call and in a batch", () => {
    expect(mustNotRetry(call("sendTransaction"))).toBe(true);
    expect(mustNotRetry([call("getBalance"), call("sendTransaction", 2)])).toBe(true);
    expect(mustNotRetry(call("requestAirdrop"))).toBe(true);
    expect(mustNotRetry(call("simulateTransaction"))).toBe(false);
    expect(mustNotRetry([call("getBalance"), call("getSlot", 2)])).toBe(false);
    expect(mustNotRetry(null)).toBe(false);
  });

  it("retries a read on the fallback node", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const urls = primaryDown();
    const res = await proxy(call("getBalance"));
    expect(res.status).toBe(200);
    expect(urls).toEqual(rpcUrls("mainnet"));
  });

  it("sends a single sendTransaction to the primary only and returns its failure as a 502", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const urls = primaryDown();
    const res = await proxy(call("sendTransaction"));
    expect(res.status).toBe(502);
    expect(urls).toEqual([rpcUrls("mainnet")[0]]);
    expect(await res.text()).not.toContain("<html>");
  });

  it("sends a batch with sendTransaction to the primary only", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const urls = primaryDown();
    const res = await proxy([call("getLatestBlockhash"), call("sendTransaction", 2)]);
    expect(res.status).toBe(502);
    expect(urls).toEqual([rpcUrls("mainnet")[0]]);
  });

  it("still retries simulateTransaction", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const urls = primaryDown();
    const res = await proxy([call("simulateTransaction"), call("getBalance", 2)]);
    expect(res.status).toBe(200);
    expect(urls).toHaveLength(2);
  });
});
