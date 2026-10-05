"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/ui-kit/components/accordion";
import { DetailItem, DetailList } from "@/components/ui/ui-kit/components/detail-list";
import { Progress } from "@/components/ui/ui-kit/components/progress";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";
import { formatEpochEta } from "@/lib/ui-format";
import type { EpochInfo, NetworkStats } from "@/lib/types";

function number(value: number): string { return value.toLocaleString("en-US"); }

const GRID = "grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4";

export default function NetworkStatsBar({ stats, epochInfo, loading = false }: { stats?: NetworkStats; epochInfo?: EpochInfo; loading?: boolean }) {
  if (loading || !stats || !epochInfo) {
    return <section aria-label="Network summary" className={GRID}>
      {["Epoch", "Active validators", "Total stake", "Average skip rate"].map(label => <StatCard key={label} label={label} loading />)}
    </section>;
  }
  const onLatest = stats.latestVersions.reduce((sum, version) => sum + (stats.versionDistribution[version] ?? 0), 0);
  const currentVersionShare = stats.totalValidators > 0 ? Math.round(onLatest / stats.totalValidators * 100) : 0;
  return <section aria-label="Network summary" className="flex flex-col gap-2 sm:gap-4">
    <div className={GRID}>
      <StatCard
        label="Epoch"
        value={`Epoch ${number(stats.epoch)}`}
        footer={<span className="flex flex-col gap-1">
          <span>{stats.epochProgress.toFixed(1)}% · {formatEpochEta(stats.epochEtaSeconds)} left</span>
          <Progress value={stats.epochProgress} aria-label="Epoch progress" />
        </span>}
      />
      <StatCard label="Active validators" value={number(stats.activeValidators)} footer={`${number(stats.delinquentValidators)} delinquent`} />
      <StatCard label="Total stake" value={`${(stats.totalStake / 1_000_000).toFixed(2)}M`} unit="SOL" footer={`Inflation ${stats.inflationRate.toFixed(2)}%`} title={`${number(stats.totalStake)} SOL`} />
      <StatCard label="Average skip rate" value={`${stats.avgSkipRate.toFixed(2)}%`} footer={`Median ${stats.medianSkipRate.toFixed(2)}%`} />
    </div>
    <Accordion type="single" collapsible>
      <AccordionItem value="more">
        <AccordionTrigger className="px-4 py-3 md:px-6 subtitle-1">More network metrics</AccordionTrigger>
        <AccordionContent className="px-4 pb-4 md:px-6">
          <DetailList orientation="vertical">
            <DetailItem label="Average commission">{stats.avgCommission.toFixed(1)}% (Median {stats.medianCommission.toFixed(1)}%)</DetailItem>
            <DetailItem label="Block height / Slot">{number(epochInfo.blockHeight)} / {number(epochInfo.absoluteSlot)}</DetailItem>
            <DetailItem label="Epoch slots">{number(epochInfo.slotIndex)} / {number(epochInfo.slotsInEpoch)} ({number(epochInfo.slotsInEpoch - epochInfo.slotIndex)} remaining)</DetailItem>
            <DetailItem label="Latest software">{currentVersionShare}% of validators on current versions</DetailItem>
          </DetailList>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </section>;
}
