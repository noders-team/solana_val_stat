import type { Network } from "@/lib/networks";

/** The validators page of the network. */
export function validatorsHref(network: Network): string {
  return `/${network}/validators`;
}

/** The validators page with the search query of the dashboard, or with no query when it is empty. */
export function validatorsSearchHref(network: Network, query: string): string {
  const q = query.trim();
  return q ? `${validatorsHref(network)}?q=${encodeURIComponent(q)}` : validatorsHref(network);
}
