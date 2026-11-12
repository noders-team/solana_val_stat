import type { ReactNode } from "react";
import { Progress } from "@/components/ui/ui-kit/components/progress";
import { StatCard, type StatCardProps } from "@/components/ui/ui-kit/components/stat-card";
import {
  AccessTimeIcon, AccountsIcon, BarChartIcon, BlocksIcon, BlocktimeIcon, CoinIcon,
  ComissionIcon, ConsensusIcon, DevtoolsIcon, TimerIcon, TrophyStarIcon, UptimeIcon,
} from "@/components/ui/ui-kit/components/icons";
import { formatEpochEta } from "@/lib/ui-format";
import type { EpochInfo, NetworkStats } from "@/lib/types";

function number(value: number): string { return value.toLocaleString("en-US"); }

const GRID = "grid grid-cols-1 gap-2 min-[23rem]:grid-cols-2 sm:gap-4 lg:grid-cols-4";

/** The 12 dashboard metrics in order, with their kit icons. The loading cards use the same list. */
const METRICS = [
  ["Epoch", <TimerIcon key="icon" />],
  ["Active validators", <AccountsIcon key="icon" />],
  ["Total stake", <CoinIcon key="icon" />],
  ["Average skip rate", <UptimeIcon key="icon" />],
  ["Average commission", <ComissionIcon key="icon" />],
  ["Block height", <BlocksIcon key="icon" />],
  ["Slot", <BlocktimeIcon key="icon" />],
  ["Epoch slot", <AccessTimeIcon key="icon" />],
  ["Current software", <DevtoolsIcon key="icon" />],
  ["Top 10 stake share", <TrophyStarIcon key="icon" />],
  ["Nakamoto coefficient", <ConsensusIcon key="icon" />],
  ["Inflation", <BarChartIcon key="icon" />],
] as const satisfies readonly (readonly [string, ReactNode])[];

type Label = (typeof METRICS)[number][0];
type Values = Pick<StatCardProps, "value" | "unit" | "footer">;

function metricValues(stats: NetworkStats, epochInfo: EpochInfo): Record<Label, Values> {
  const onLatest = stats.latestVersions.reduce((sum, version) => sum + (stats.versionDistribution[version] ?? 0), 0);
  const share = stats.totalValidators > 0 ? Math.round(onLatest / stats.totalValidators * 100) : 0;
  // With no version data (for example, validators.app does not answer), every version is "unknown": a share of 0% is not true.
  const hasVersions = stats.latestVersions.length > 0;
  return {
    "Epoch": {
      value: number(stats.epoch),
      footer: (
        <span className="flex flex-col gap-1">
          <span>{stats.epochProgress.toFixed(1)}%{stats.epochEtaSeconds != null && ` · ${formatEpochEta(stats.epochEtaSeconds)} left`}</span>
          <Progress value={stats.epochProgress} aria-label="Epoch progress" />
        </span>
      ),
    },
    "Active validators": { value: number(stats.activeValidators), footer: `${number(stats.delinquentValidators)} delinquent` },
    "Total stake": { value: `${(stats.totalStake / 1_000_000).toFixed(2)}M`, unit: "SOL", footer: `${number(Math.round(stats.totalStake))} SOL` },
    "Average skip rate": { value: `${stats.avgSkipRate.toFixed(2)}%`, footer: `Median ${stats.medianSkipRate.toFixed(2)}%` },
    "Average commission": { value: `${stats.avgCommission.toFixed(1)}%`, footer: `Median ${stats.medianCommission.toFixed(1)}%` },
    "Block height": { value: number(epochInfo.blockHeight), footer: "Blocks since genesis" },
    "Slot": { value: number(epochInfo.absoluteSlot), footer: "Slots since genesis" },
    "Epoch slot": {
      value: number(epochInfo.slotIndex),
      footer: `of ${number(epochInfo.slotsInEpoch)} · ${number(epochInfo.slotsInEpoch - epochInfo.slotIndex)} remaining`,
    },
    "Current software": hasVersions
      ? { value: `${share}%`, footer: "Of validators on current versions" }
      : { value: "—", footer: "No version data" },
    "Top 10 stake share": { value: `${stats.top10StakePercent.toFixed(1)}%`, footer: "Of total network stake" },
    "Nakamoto coefficient": { value: stats.nakamotoCoefficient, footer: "Validators controlling one third of stake" },
    "Inflation": { value: `${stats.inflationRate.toFixed(2)}%`, footer: "Annual inflation rate" },
  };
}

/** The 12 metric cards of the dashboard, each with a kit icon (the super-app dashboard widget). */
export default function NetworkMetrics({ stats, epochInfo, loading = false }: { stats?: NetworkStats; epochInfo?: EpochInfo; loading?: boolean }) {
  const values = !loading && stats && epochInfo ? metricValues(stats, epochInfo) : null;
  return (
    <section aria-label="Network metrics" className={GRID}>
      {METRICS.map(([label, icon]) => (
        values ? <StatCard key={label} label={label} icon={icon} {...values[label]} /> : <StatCard key={label} label={label} icon={icon} loading />
      ))}
    </section>
  );
}
