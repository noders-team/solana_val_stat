"use client";

import { useState } from "react";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Progress } from "@/components/ui/ui-kit/components/progress";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";
import { formatEpochEta } from "@/lib/ui-format";
import type { EpochInfo, NetworkStats } from "@/lib/types";

function number(value: number): string { return value.toLocaleString("en-US"); }

const GRID = "grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4";
const MORE_ID = "more-network-metrics";

/** The metrics behind "Show more metrics": stat cards with the look of the main cards. */
export function MoreNetworkMetrics({ stats, epochInfo }: { stats: NetworkStats; epochInfo: EpochInfo }) {
  const onLatest = stats.latestVersions.reduce((sum, version) => sum + (stats.versionDistribution[version] ?? 0), 0);
  const currentVersionShare = stats.totalValidators > 0 ? Math.round(onLatest / stats.totalValidators * 100) : 0;
  // With no version data (for example, validators.app does not answer), every version is "unknown": a share of 0% is not true.
  const hasVersions = stats.latestVersions.length > 0;
  return <div id={MORE_ID} className={GRID}>
    <StatCard label="Average commission" value={`${stats.avgCommission.toFixed(1)}%`} footer={`Median ${stats.medianCommission.toFixed(1)}%`} />
    <StatCard label="Block height" value={number(epochInfo.blockHeight)} footer="Blocks since genesis" />
    <StatCard label="Slot" value={number(epochInfo.absoluteSlot)} footer="Slots since genesis" />
    <StatCard
      label="Epoch slot"
      value={number(epochInfo.slotIndex)}
      footer={`of ${number(epochInfo.slotsInEpoch)} · ${number(epochInfo.slotsInEpoch - epochInfo.slotIndex)} remaining`}
    />
    <StatCard
      label="Current software"
      value={hasVersions ? `${currentVersionShare}%` : "—"}
      footer={hasVersions ? "Of validators on current versions" : "No version data"}
    />
    <StatCard label="Top 10 stake share" value={`${stats.top10StakePercent.toFixed(1)}%`} footer="Of total network stake" />
    <StatCard label="Nakamoto coefficient" value={stats.nakamotoCoefficient} footer="Validators controlling one third of stake" />
  </div>;
}

export default function NetworkStatsBar({ stats, epochInfo, loading = false }: { stats?: NetworkStats; epochInfo?: EpochInfo; loading?: boolean }) {
  const [showMore, setShowMore] = useState(false);
  if (loading || !stats || !epochInfo) {
    return <section aria-label="Network summary" className={GRID}>
      {["Epoch", "Active validators", "Total stake", "Average skip rate"].map(label => <StatCard key={label} label={label} loading />)}
    </section>;
  }
  return <section aria-label="Network summary" className="flex flex-col gap-2 sm:gap-4">
    <div className={GRID}>
      <StatCard
        label="Epoch"
        value={number(stats.epoch)}
        footer={<span className="flex flex-col gap-1">
          <span>{stats.epochProgress.toFixed(1)}% · {formatEpochEta(stats.epochEtaSeconds)} left</span>
          <Progress value={stats.epochProgress} aria-label="Epoch progress" />
        </span>}
      />
      <StatCard label="Active validators" value={number(stats.activeValidators)} footer={`${number(stats.delinquentValidators)} delinquent`} />
      <StatCard label="Total stake" value={`${(stats.totalStake / 1_000_000).toFixed(2)}M`} unit="SOL" footer={`Inflation ${stats.inflationRate.toFixed(2)}%`} title={`${number(stats.totalStake)} SOL`} />
      <StatCard label="Average skip rate" value={`${stats.avgSkipRate.toFixed(2)}%`} footer={`Median ${stats.medianSkipRate.toFixed(2)}%`} />
    </div>
    <div>
      <Button variant="tertiary" onClick={() => setShowMore(!showMore)} aria-expanded={showMore} aria-controls={MORE_ID}>
        {showMore ? "Hide more metrics" : "Show more metrics"}
      </Button>
    </div>
    {showMore && <MoreNetworkMetrics stats={stats} epochInfo={epochInfo} />}
  </section>;
}
