import type { Network } from "@/lib/networks";

/**
 * The same page on another network. A validator profile, the validators page, and the tools and RPC pages stay;
 * the other pages (the dashboard, the pools of mainnet) go to the dashboard of the new network.
 */
export function switchNetworkPath(pathname: string | null, network: Network): string {
  const profile = pathname?.match(/^\/[^/]+\/validator\/([^/?#]+)/);
  if (profile) return `/${network}/validator/${profile[1]}`;
  const kept = pathname?.match(/^\/[^/]+(\/(?:validators|tools|rpc-snapshots)(?:\/.*)?)$/);
  return kept ? `/${network}${kept[1]}` : `/${network}`;
}
