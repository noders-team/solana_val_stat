"use client";

import type { NetworkStats, EpochInfo } from "@/lib/types";

interface Props {
  stats: NetworkStats;
  epochInfo: EpochInfo;
}

function formatNumber(n: number, decimals = 0): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatEta(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    const remainHours = hours % 24;
    return `${days}d ${remainHours}h`;
  }
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function StatCard({
  label,
  value,
  sub,
  tooltip,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  tooltip?: string;
  highlight?: "green" | "yellow" | "red";
}) {
  const highlightClass =
    highlight === "green"
      ? "border-green-500/30"
      : highlight === "yellow"
        ? "border-yellow-500/30"
        : highlight === "red"
          ? "border-red-500/30"
          : "border-transparent";

  return (
    <div
      className={`bg-[#1a1f2e] rounded-xl px-3 sm:px-5 py-3 sm:py-4 border card-glow ${highlightClass}`}
      title={tooltip}
    >
      <div className="text-gray-400 text-xs uppercase tracking-wide mb-1 flex items-center gap-1">
        {label}
        {tooltip && (
          <span className="text-gray-600 text-[9px] cursor-help">&#9432;</span>
        )}
      </div>
      <div className="text-white text-base sm:text-xl font-semibold ">{value}</div>
      {sub && <div className="text-gray-500 text-xs mt-0.5">{sub}</div>}
    </div>
  );
}

function EpochProgressBar({ progress }: { progress: number }) {
  return (
    <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden mt-2">
      <div
        className="h-full bg-gradient-to-r from-[#14f195] to-[#9945ff] rounded-full transition-all"
        style={{ width: `${Math.min(progress, 100)}%` }}
      />
    </div>
  );
}

function VersionSummary({ distribution, latestVersions, total }: {
  distribution: Record<string, number>;
  latestVersions: string[];
  total: number;
}) {
  if (latestVersions.length === 0) return null;
  const onLatest = latestVersions.reduce((sum, v) => sum + (distribution[v] || 0), 0);
  const unknown = distribution["unknown"] || 0;
  const outdated = total - onLatest - unknown;
  const latestPercent = total > 0 ? ((onLatest / total) * 100).toFixed(0) : "0";

  return (
    <div className="bg-[#1a1f2e] rounded-xl px-3 sm:px-5 py-3 sm:py-4 card-glow">
      <div className="text-gray-400 text-xs uppercase tracking-wide mb-1">
        Software Versions
      </div>
      <div className="text-white text-lg font-semibold ">
        {latestPercent}% current
      </div>
      <div className="text-gray-500 text-[10px] mt-1 space-y-0.5">
        {latestVersions.map((ver) => (
          <div key={ver} className="flex justify-between">
            <span>v{ver}</span>
            <span className="text-green-400">{distribution[ver] || 0}</span>
          </div>
        ))}
        {outdated > 0 && (
          <div className="flex justify-between">
            <span>Outdated</span>
            <span className="text-yellow-400">{outdated}</span>
          </div>
        )}
        {unknown > 0 && (
          <div className="flex justify-between">
            <span>Unknown</span>
            <span className="text-gray-600">{unknown}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function NetworkStatsBar({ stats, epochInfo }: Props) {
  return (
    <div className="space-y-3 mb-6">
      {/* Primary Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 stagger-children">
        {/* Epoch with progress bar */}
        <div className="bg-[#1a1f2e] rounded-xl px-3 sm:px-5 py-3 sm:py-4 card-glow">
          <div className="text-gray-400 text-xs uppercase tracking-wide mb-1">
            Epoch
          </div>
          <div className="text-white text-base sm:text-xl font-semibold flex items-baseline gap-1 sm:gap-2">
            {stats.epoch}
            <span className="text-gray-500 text-xs font-normal">
              {stats.epochProgress.toFixed(1)}%
            </span>
          </div>
          <EpochProgressBar progress={stats.epochProgress} />
          <div className="text-gray-600 text-[10px] mt-1">
            ETA: {formatEta(stats.epochEtaSeconds)}
          </div>
        </div>

        <StatCard
          label="Validators"
          value={formatNumber(stats.activeValidators)}
          sub={`${stats.delinquentValidators} delinquent (${(stats.totalValidators > 0 ? (stats.delinquentValidators / stats.totalValidators) * 100 : 0).toFixed(1)}%)`}
        />

        <StatCard
          label="Total Stake"
          value={`${formatNumber(stats.totalStake)} SOL`}
          sub={`Inflation: ${stats.inflationRate.toFixed(2)}%`}
        />

        <StatCard
          label="Nakamoto Coeff."
          value={`${stats.nakamotoCoefficient}`}
          sub={`${stats.superminorityCount} in superminority`}
          tooltip="Minimum number of validators that together control 33%+ of total stake. Higher = more decentralized."
          highlight={stats.nakamotoCoefficient >= 20 ? "green" : stats.nakamotoCoefficient >= 10 ? "yellow" : "red"}
        />

        <StatCard
          label="Stake Concentration"
          value={`${stats.top10StakePercent.toFixed(1)}%`}
          sub={`Top 20: ${stats.top20StakePercent.toFixed(1)}%`}
          tooltip="Percentage of total stake held by top 10 and top 20 validators."
        />
      </div>

      {/* Secondary Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 stagger-children">
        <StatCard
          label="Avg Skip Rate"
          value={`${stats.avgSkipRate.toFixed(2)}%`}
          sub={`Median: ${stats.medianSkipRate.toFixed(2)}%`}
        />
        <StatCard
          label="Avg Commission"
          value={`${stats.avgCommission.toFixed(1)}%`}
          sub={`Median: ${stats.medianCommission.toFixed(1)}%`}
        />
        <StatCard
          label="Block Height"
          value={formatNumber(epochInfo.blockHeight)}
          sub={`Slot: ${formatNumber(epochInfo.absoluteSlot)}`}
        />
        <StatCard
          label="Epoch Slots"
          value={`${formatNumber(epochInfo.slotIndex)} / ${formatNumber(epochInfo.slotsInEpoch)}`}
          sub={`${formatNumber(epochInfo.slotsInEpoch - epochInfo.slotIndex)} remaining`}
        />
        <VersionSummary
          distribution={stats.versionDistribution}
          latestVersions={stats.latestVersions}
          total={stats.totalValidators}
        />
      </div>
    </div>
  );
}
