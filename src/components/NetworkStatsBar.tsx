"use client";

import { useEffect, useRef, useState } from "react";
import type { EpochInfo, NetworkStats } from "@/lib/types";

function number(value: number): string { return value.toLocaleString("en-US"); }
function compactStake(value: number): string { return `${(value / 1_000_000).toFixed(2)}M SOL`; }
function epochEta(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  return hours >= 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h` : `${hours}h ${Math.floor(seconds % 3600 / 60)}m`;
}

function Metric({ label, value, detail, title, progress, progressKey }: {
  label: string;
  value: string;
  detail?: string;
  title?: string;
  progress?: number;
  progressKey?: number;
}) {
  const previousValue = useRef<string | null>(null);
  const [highlightedValue, setHighlightedValue] = useState<string | null>(null);
  useEffect(() => {
    const changed = previousValue.current !== null && previousValue.current !== value;
    previousValue.current = value;
    if (!changed) return;
    const frame = requestAnimationFrame(() => setHighlightedValue(value));
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <div className="network-metric" title={title}>
    <span className="network-metric-label">{label}</span>
    <strong key={highlightedValue ?? "initial"} className={`network-metric-value${highlightedValue === value ? " network-metric-value-updated" : ""}`}>{value}</strong>
    {detail && <span className="network-metric-detail">{detail}</span>}
    {progress !== undefined && <div className="epoch-progress-track" aria-hidden="true"><span key={progressKey} style={{ transform: `scaleX(${Math.max(0, Math.min(100, progress)) / 100})` }} /></div>}
  </div>;
}

export default function NetworkStatsBar({ stats, epochInfo }: { stats: NetworkStats; epochInfo: EpochInfo }) {
  const onLatest = stats.latestVersions.reduce((sum, version) => sum + (stats.versionDistribution[version] ?? 0), 0);
  const currentVersionShare = stats.totalValidators > 0 ? Math.round(onLatest / stats.totalValidators * 100) : 0;
  return <section className="network-overview" aria-label="Network summary">
    <div className="network-overview-primary">
      <Metric label="Epoch" value={number(stats.epoch)} detail={`${stats.epochProgress.toFixed(1)}% · ${epochEta(stats.epochEtaSeconds)} left`} progress={stats.epochProgress} progressKey={stats.epoch} />
      <Metric label="Active validators" value={number(stats.activeValidators)} detail={`${number(stats.delinquentValidators)} delinquent`} />
      <Metric label="Total stake" value={compactStake(stats.totalStake)} detail={`Inflation ${stats.inflationRate.toFixed(2)}%`} title={`${number(stats.totalStake)} SOL`} />
      <Metric label="Average skip rate" value={`${stats.avgSkipRate.toFixed(2)}%`} detail={`Median ${stats.medianSkipRate.toFixed(2)}%`} />
    </div>
    <details className="network-overview-more">
      <summary>More network metrics</summary>
      <div className="network-overview-secondary">
        <Metric label="Average commission" value={`${stats.avgCommission.toFixed(1)}%`} detail={`Median ${stats.medianCommission.toFixed(1)}%`} />
        <Metric label="Block height" value={number(epochInfo.blockHeight)} detail={`Slot ${number(epochInfo.absoluteSlot)}`} />
        <Metric label="Epoch slots" value={`${number(epochInfo.slotIndex)} / ${number(epochInfo.slotsInEpoch)}`} detail={`${number(epochInfo.slotsInEpoch - epochInfo.slotIndex)} remaining`} />
        <Metric label="Latest software" value={`${currentVersionShare}%`} detail="of validators on current versions" />
      </div>
    </details>
  </section>;
}
