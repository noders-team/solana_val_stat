/** Compact SOL amount of the validator table: "2.35M", "456.7K", "12.35". */
export function formatCompactStake(sol: number): string {
  if (sol >= 1_000_000) return `${(sol / 1_000_000).toFixed(2)}M`;
  if (sol >= 1_000) return `${(sol / 1_000).toFixed(1)}K`;
  return sol.toFixed(2);
}

/** SOL with en-US separators and a fixed number of decimals: "1,234.57". */
export function formatSol(sol: number, digits = 2): string {
  return sol.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** "Abcd…wxyz". A key that is not longer than head + tail + 1 characters stays. */
export function truncateKey(key: string, head = 4, tail = 4): string {
  if (key.length <= head + tail + 1) return key;
  return `${key.slice(0, head)}…${key.slice(-tail)}`;
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

/** "1.23M", "950". */
export function formatCompactNumber(value: number): string {
  return compact.format(value);
}

/** The time left in an epoch: "3h 25m", or "1d 2h" from 24 h. */
export function formatEpochEta(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  return hours >= 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h` : `${hours}h ${Math.floor((seconds % 3600) / 60)}m`;
}

/** The "Updated" time of a client-side refresh, in the local time of the user (client components only). */
export function formatUpdatedTime(timestamp: number | string): string {
  return new Date(timestamp).toLocaleTimeString();
}
