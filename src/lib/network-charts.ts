import type { BarListItem } from "@/components/local-ui/BarList";
import type { NetworkStats, ValidatorData } from "@/lib/types";

export type ChartData = { items: BarListItem[]; max: number; sub?: string };

function withMax(items: BarListItem[], sub?: string): ChartData {
  return { items, max: items.length > 0 ? Math.max(...items.map(item => item.value)) : 0, sub };
}

/** The top 20 active validators by stake share, and the rest as "Others (n)". */
export function stakeDistribution(validators: ValidatorData[]): ChartData {
  const sorted = validators.filter(v => !v.delinquent).sort((a, b) => b.activatedStake - a.activatedStake);
  const rest = sorted.slice(20);
  const items: BarListItem[] = sorted.slice(0, 20).map(v => ({
    label: v.name || `${v.votePubkey.slice(0, 8)}...`,
    value: v.stakePercent,
    sub: `${v.stakePercent.toFixed(2)}%`,
    tone: "chart",
  }));
  if (rest.length > 0) {
    const restStake = rest.reduce((sum, v) => sum + v.stakePercent, 0);
    items.push({ label: `Others (${rest.length})`, value: restStake, sub: `${restStake.toFixed(2)}%`, tone: "muted" });
  }
  return withMax(items, "Top 20 validators by stake share");
}

/** The top 15 locations of active validators, by count. */
export function dataCenterDistribution(validators: ValidatorData[]): ChartData {
  const byLocation = new Map<string, { count: number; stakePercent: number }>();
  for (const v of validators.filter(v => !v.delinquent)) {
    // The key has the format "ASN-Country-City".
    const parts = v.dataCenterKey ? v.dataCenterKey.split("-") : [];
    const location = !v.dataCenterKey ? "Unknown" : parts.length >= 2 ? parts.slice(1).join("-") : v.dataCenterKey;
    const existing = byLocation.get(location) ?? { count: 0, stakePercent: 0 };
    byLocation.set(location, { count: existing.count + 1, stakePercent: existing.stakePercent + v.stakePercent });
  }
  const items: BarListItem[] = [...byLocation.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 15)
    .map(([location, data]) => ({
      label: location,
      value: data.count,
      sub: `${data.count} (${data.stakePercent.toFixed(1)}% stake)`,
      tone: "chart",
    }));
  return withMax(items, "Validator locations by count and stake");
}

/** The top 12 software versions. The latest versions are marked with the chart tone. */
export function versionDistribution(networkStats: NetworkStats): ChartData {
  const items: BarListItem[] = Object.entries(networkStats.versionDistribution)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([version, count]) => ({
      label: version === "unknown" ? "Unknown" : `v${version}`,
      value: count,
      sub: `${count} (${(networkStats.totalValidators > 0 ? (count / networkStats.totalValidators) * 100 : 0).toFixed(1)}%)`,
      tone: networkStats.latestVersions.includes(version) ? "chart" : "muted",
    }));
  const latest = networkStats.latestVersions;
  return withMax(items, latest.length > 0 ? `Latest: ${latest.map(v => `v${v}`).join(", ")}` : undefined);
}

const COMMISSION_BUCKETS = [
  { label: "0%", min: 0, max: 0, tone: "chart" },
  { label: "1-5%", min: 1, max: 5, tone: "chart" },
  { label: "6-10%", min: 6, max: 10, tone: "muted" },
  { label: "11-20%", min: 11, max: 20, tone: "muted" },
  { label: "21-50%", min: 21, max: 50, tone: "muted" },
  { label: "51-100%", min: 51, max: 100, tone: "muted" },
] as const;

/** Active validators in 6 commission buckets. An empty bucket is left out. */
export function commissionDistribution(validators: ValidatorData[]): ChartData {
  const active = validators.filter(v => !v.delinquent);
  const items: BarListItem[] = COMMISSION_BUCKETS.map(bucket => {
    const count = active.filter(v => v.commission >= bucket.min && v.commission <= bucket.max).length;
    return {
      label: bucket.label,
      value: count,
      sub: `${count} (${active.length > 0 ? ((count / active.length) * 100).toFixed(1) : 0}%)`,
      tone: bucket.tone,
    };
  }).filter(item => item.value > 0);
  return withMax(items, "Active validators grouped by commission rate");
}
