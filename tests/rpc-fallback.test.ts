import { afterEach, describe, expect, it, vi } from "vitest";
import { NETWORKS } from "@/lib/networks";
import { isRetryableRpcError, rpcFailureReason, rpcUrls, withRpcFallback } from "@/lib/rpc-fallback";

const unreachable = () => Object.assign(new TypeError("fetch failed"), { cause: { code: "EHOSTUNREACH" } });

describe("RPC fallback", () => {
  afterEach(() => vi.restoreAllMocks());

  it("lists the primary first and publicnode fallbacks for mainnet and testnet only", () => {
    expect(rpcUrls("mainnet")).toEqual([NETWORKS.mainnet.rpcUrl, "https://solana-rpc.publicnode.com"]);
    expect(rpcUrls("testnet")).toEqual([NETWORKS.testnet.rpcUrl, "https://solana-testnet-rpc.publicnode.com"]);
    expect(rpcUrls("alpenglow")).toEqual([NETWORKS.alpenglow.rpcUrl]);
  });

  it("retries a transport failure once on the fallback and logs only hosts and a short reason", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const calls: string[] = [];
    const result = await withRpcFallback("mainnet", "validators", async (url) => {
      calls.push(url);
      if (calls.length === 1) throw new Error("502 Bad Gateway: <html><body>upstream down</body></html>");
      return "ok";
    });
    expect(result).toBe("ok");
    expect(calls).toEqual(rpcUrls("mainnet"));
    const logged = warn.mock.calls.flat().join("\n");
    expect(logged).toContain("solana-rpc.publicnode.com");
    expect(logged).toContain("HTTP 502");
    expect(logged).not.toContain("<html>");
  });

  it("does not retry JSON-RPC errors from a healthy node", async () => {
    const request = vi.fn(async () => { throw new Error("failed to get vote accounts: Invalid params"); });
    await expect(withRpcFallback("mainnet", "validators", request)).rejects.toThrow("Invalid params");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("rethrows on a network without fallbacks", async () => {
    const request = vi.fn(async () => { throw unreachable(); });
    await expect(withRpcFallback("alpenglow", "validators", request)).rejects.toThrow("fetch failed");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("classifies transport failures", () => {
    expect(isRetryableRpcError(unreachable())).toBe(true);
    expect(isRetryableRpcError(Object.assign(new TypeError("fetch failed"), { cause: { code: "UND_ERR_CONNECT_TIMEOUT" } }))).toBe(true);
    expect(isRetryableRpcError(new DOMException("timed out", "TimeoutError"))).toBe(true);
    expect(isRetryableRpcError(new Error("503 Service Unavailable: busy"))).toBe(true);
    expect(isRetryableRpcError(new Error("400 Bad Request: nope"))).toBe(false);
    expect(rpcFailureReason(unreachable())).toBe("EHOSTUNREACH");
  });
});
