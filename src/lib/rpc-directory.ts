import type { ValidatorData } from "@/lib/types";

export interface RpcDirectoryNode {
  identity: string;
  name: string | null;
  votePubkey: string | null;
  stake: number | null;
  version: string | null;
  rpcUrl: string;
  fullSnapshotUrl: string;
  incrementalSnapshotUrl: string;
}

interface ClusterNode {
  pubkey?: unknown;
  rpc?: unknown;
  version?: unknown;
}

export function displayRpcVersion(value: unknown): string {
  return typeof value === "string" && /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(value)
    ? value
    : "Version unverified";
}

// Gossip addresses are untrusted. Only turn globally routable IPv4 addresses
// into links; this also keeps browsers from opening private-network URLs.
export function rpcLinks(address: unknown) {
  if (typeof address !== "string") return null;
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3}):(\d{1,5})$/.exec(address);
  if (!match) return null;
  const [a, b, c, d] = match.slice(1, 5).map(Number);
  const port = Number(match[5]);
  if ([a, b, c, d].some((part) => part > 255) || port < 1 || port > 65535) return null;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return null;
  if (a === 100 && b >= 64 && b <= 127) return null;
  if (a === 169 && b === 254) return null;
  if (a === 172 && b >= 16 && b <= 31) return null;
  if (a === 192 && (b === 0 || (b === 168) || (b === 88 && c === 99))) return null;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return null;
  if (a === 203 && b === 0 && c === 113) return null;
  const base = `http://${a}.${b}.${c}.${d}:${port}`;
  return {
    rpcUrl: base,
    fullSnapshotUrl: `${base}/snapshot.tar.bz2`,
    incrementalSnapshotUrl: `${base}/incremental-snapshot.tar.bz2`,
  };
}

export function buildRpcDirectory(clusterNodes: unknown, validators: ValidatorData[]): RpcDirectoryNode[] {
  if (!Array.isArray(clusterNodes)) throw new Error("Invalid cluster node response");
  const byIdentity = new Map<string, ValidatorData>();
  for (const validator of validators) {
    if (!validator.nodePubkey) continue;
    const previous = byIdentity.get(validator.nodePubkey);
    if (!previous || validator.activatedStake > previous.activatedStake) byIdentity.set(validator.nodePubkey, validator);
  }
  const seen = new Set<string>();
  const nodes: RpcDirectoryNode[] = [];
  for (const raw of clusterNodes as ClusterNode[]) {
    if (!raw || typeof raw.pubkey !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw.pubkey)) continue;
    const links = rpcLinks(raw.rpc);
    if (!links || seen.has(raw.pubkey)) continue;
    seen.add(raw.pubkey);
    const validator = byIdentity.get(raw.pubkey);
    nodes.push({
      identity: raw.pubkey,
      name: validator?.name ?? null,
      votePubkey: validator?.votePubkey ?? null,
      stake: validator?.activatedStake ?? null,
      version: displayRpcVersion(raw.version),
      ...links,
    });
  }
  return nodes.sort((a, b) => (b.stake ?? -1) - (a.stake ?? -1) || (a.name ?? a.identity).localeCompare(b.name ?? b.identity));
}
