import { NextResponse } from "next/server";
import { loadValidatorSnapshots } from "@/lib/db";
import { isValidNetwork, type Network } from "@/lib/networks";
import { postRpc, rpcFailureReason } from "@/lib/rpc-fallback";
import { buildRpcDirectory, type RpcDirectoryNode } from "@/lib/rpc-directory";

export const dynamic = "force-dynamic";

interface DirectoryResponse {
  nodes: RpcDirectoryNode[];
  updatedAt: number;
  stale: boolean;
}

const TTL_MS = 60_000;
const cache: Partial<Record<Network, DirectoryResponse>> = {};
const pending: Partial<Record<Network, Promise<DirectoryResponse>>> = {};

async function fetchDirectory(network: Network): Promise<DirectoryResponse> {
  const response = await postRpc(network, "cluster nodes", JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getClusterNodes" }), { timeoutMs: 12_000 });
  if (!response.ok) throw new Error(`Cluster RPC returned ${response.status}`);
  const payload = await response.json();
  if (!Array.isArray(payload?.result)) throw new Error("Cluster RPC did not return nodes");
  return {
    nodes: buildRpcDirectory(payload.result, loadValidatorSnapshots(network) ?? []),
    updatedAt: Date.now(),
    stale: false,
  };
}

export async function GET(request: Request) {
  const network = new URL(request.url).searchParams.get("network");
  if (!isValidNetwork(network)) return NextResponse.json({ error: "Invalid network" }, { status: 400 });
  const previous = cache[network];
  if (previous && Date.now() - previous.updatedAt < TTL_MS) return NextResponse.json(previous);

  pending[network] ??= fetchDirectory(network);
  try {
    const result = await pending[network];
    cache[network] = result;
    return NextResponse.json(result);
  } catch (error) {
    console.error(`RPC directory fetch failed: ${rpcFailureReason(error)}`);
    if (previous) return NextResponse.json({ ...previous, stale: true });
    return NextResponse.json({ error: "RPC directory is temporarily unavailable" }, { status: 502 });
  } finally {
    delete pending[network];
  }
}
