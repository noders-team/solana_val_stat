import { Connection } from "@solana/web3.js";
import { NETWORKS, type Network } from "./networks";

/** Upper bound for one server-side RPC request; a hung socket must not stall the collector. */
const RPC_TIMEOUT_MS = 30_000;

const TRANSIENT_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "EPIPE",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_SOCKET",
]);

/** Primary RPC first, then the configured fallbacks, in order. */
export function rpcUrls(network: Network): string[] {
  return [NETWORKS[network].rpcUrl, ...NETWORKS[network].fallbackRpcUrls];
}

function errorCode(error: unknown): string | null {
  for (let current: unknown = error, depth = 0; current && depth < 4; depth++) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string") return code;
    current = (current as { cause?: unknown }).cause;
  }
  return null;
}

/** web3.js reports HTTP failures as "<status> <statusText>: <body>". */
function httpStatus(error: unknown): number | null {
  const message = error instanceof Error ? error.message : "";
  const match = /^(\d{3}) /.exec(message);
  return match ? Number(match[1]) : null;
}

/**
 * Transport failures (unreachable host, timeout, 5xx, exhausted 429 retries)
 * are worth retrying on another node. JSON-RPC errors are answers from a
 * working node and would come back the same from any other.
 */
export function isRetryableRpcError(error: unknown): boolean {
  const status = httpStatus(error);
  if (status !== null) return status >= 500 || status === 429;
  const code = errorCode(error);
  if (code && TRANSIENT_CODES.has(code)) return true;
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) return true;
  return error instanceof TypeError && error.message === "fetch failed";
}

/** Short, body-free reason for logs: never echo upstream HTML error pages. */
export function rpcFailureReason(error: unknown): string {
  const status = httpStatus(error);
  if (status !== null) return `HTTP ${status}`;
  const code = errorCode(error);
  if (code) return code;
  return error instanceof Error ? error.name : "unknown error";
}

const host = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return "invalid-url";
  }
};

export interface RpcFallbackOptions {
  /**
   * Try the fallback nodes after a transport failure. Default true. Set it to false for writes that must not
   * run twice (sendTransaction, requestAirdrop): a timeout or 5xx does not prove the primary did not act on them.
   */
  retry?: boolean;
}

/**
 * Runs `request` against the primary RPC and, on a transport failure, once
 * against each fallback. The last error is rethrown when every URL fails.
 * With `retry: false` only the primary is tried.
 */
export async function withRpcFallback<T>(
  network: Network,
  label: string,
  request: (url: string) => Promise<T>,
  { retry = true }: RpcFallbackOptions = {},
): Promise<T> {
  const urls = retry ? rpcUrls(network) : rpcUrls(network).slice(0, 1);
  let lastError: unknown;
  for (const [index, url] of urls.entries()) {
    try {
      const result = await request(url);
      if (index > 0) console.warn(`[rpc] ${network} ${label}: served by fallback ${host(url)}`);
      return result;
    } catch (error) {
      lastError = error;
      if (!isRetryableRpcError(error) || index === urls.length - 1) break;
      console.warn(`[rpc] ${network} ${label}: ${host(url)} failed (${rpcFailureReason(error)}); trying ${host(urls[index + 1])}`);
    }
  }
  throw lastError;
}

const timedFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(RPC_TIMEOUT_MS) });

export function rpcConnection(url: string): Connection {
  return new Connection(url, { commitment: "confirmed", fetch: timedFetch });
}

export interface PostRpcOptions extends RpcFallbackOptions {
  timeoutMs?: number;
}

/**
 * Raw JSON-RPC POST with the same fallback policy; a 5xx/429 response counts
 * as a failure so the next URL is tried, other responses are returned as is.
 */
export function postRpc(network: Network, label: string, body: string, { timeoutMs = RPC_TIMEOUT_MS, retry = true }: PostRpcOptions = {}): Promise<Response> {
  return withRpcFallback(network, label, async (url) => {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (response.status >= 500 || response.status === 429) {
      await response.body?.cancel();
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response;
  }, { retry });
}

// Writes that must reach one node only: after a timeout or a 5xx the primary may still have acted on them, and a
// second node would broadcast the transaction again. simulateTransaction and the reads are safe to retry.
const NO_RETRY_METHODS = new Set<string>(["sendTransaction", "requestAirdrop"]);

/** True when the payload (1 call or a batch) has a call that must not go to a fallback node. */
export function mustNotRetry(payload: unknown): boolean {
  const calls = Array.isArray(payload) ? payload : [payload];
  return calls.some(call => NO_RETRY_METHODS.has((call as { method?: unknown } | null)?.method as string));
}
