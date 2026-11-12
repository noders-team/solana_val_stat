"use client";

import { useState } from "react";
import { Button } from "@/components/ui/ui-kit/components/button";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/ui-kit/components/icons";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/ui-kit/components/tabs";
import type { EpochValidatorHistoryEntry, TrilliumEpochReward, ValidatorData } from "@/lib/types";
import { historicalEpochMetrics } from "@/lib/epoch-metrics";

export function selectEpochs(data: [number, number][], currentEpoch: number) {
  const epochs = [...new Map(data)].sort((a, b) => a[0] - b[0]).slice(-5);
  return { epochs, defaultEpoch: epochs.filter(([epoch]) => epoch < currentEpoch).at(-1)?.[0] ?? epochs.at(-1)?.[0] };
}
const format = (value: number | null | undefined, unit = "") =>
  value != null && Number.isFinite(value) ? `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}${unit}` : "Not recorded";

type Metric = { label: string; value: number | null | undefined; before?: number | null; unit: string; deltaUnit?: string };

/** The metrics of the last 5 epochs. 1 tab for each epoch; the arrow buttons and the arrow keys move between them. */
export default function EpochCarousel({ validator, currentEpoch, bestCredits, history = [], rewards = [], weightedCredits = false }: {
  validator: ValidatorData;
  currentEpoch: number;
  bestCredits: Record<number, number>;
  history?: EpochValidatorHistoryEntry[];
  rewards?: TrilliumEpochReward[];
  weightedCredits?: boolean;
}) {
  const { epochs, defaultEpoch } = selectEpochs(validator.epochCreditsHistory, currentEpoch);
  const [chosen, setChosen] = useState<number | undefined>();
  const epoch = epochs.some(([id]) => id === chosen) ? chosen! : defaultEpoch;
  if (epoch === undefined) return <p className="m-0 body-sm text-subtle-foreground">Epoch statistics are not available yet.</p>;
  const index = epochs.findIndex(([id]) => id === epoch);
  const credits = epochs[index][1];
  const current = epoch === currentEpoch;
  const snapshot = history.find(item => item.epoch === epoch);
  const reward = rewards.find(item => item.epoch === epoch);
  const previousCredits = epochs.find(([id]) => id === epoch - 1)?.[1];
  const previousSnapshot = history.find(item => item.epoch === epoch - 1);
  const previousReward = rewards.find(item => item.epoch === epoch - 1);
  const historical = historicalEpochMetrics(snapshot, reward);
  const previousHistorical = historicalEpochMetrics(previousSnapshot, previousReward);
  const historicalValues = [historical.skipRate, historical.stake, historical.commission];
  const usedSnapshot = historicalValues.some(metric => metric.source === "SolStat snapshot");
  const missingHistory = historicalValues.some(metric => metric.value === null);
  const reference = bestCredits[epoch];
  // Stake-weighted: completed epochs use SolStat's last snapshot of that epoch
  // (credits per SOL vs that snapshot's p90); "Not recorded" without one.
  const tvc = weightedCredits
    ? (current ? validator.tvcPercent : snapshot?.voteEfficiency ?? null)
    : reference > 0 ? credits / reference * 100 : null;
  const previousTvc = weightedCredits
    ? previousSnapshot?.voteEfficiency ?? null
    : previousCredits != null && bestCredits[epoch - 1] > 0 ? previousCredits / bestCredits[epoch - 1] * 100 : null;
  const move = (step: number) => setChosen(epochs[Math.max(0, Math.min(epochs.length - 1, index + step))][0]);
  const metrics: Metric[] = [
    { label: weightedCredits ? "Vote efficiency" : "TVC", value: tvc, before: previousTvc, unit: "%", deltaUnit: " pp" },
    { label: weightedCredits ? "Reward credits" : "Vote credits", value: credits, before: previousCredits, unit: "", deltaUnit: "" },
    ...(!weightedCredits ? [{ label: "Credits below network best", value: reference > 0 ? Math.max(0, reference - credits) : null, unit: "" }] : []),
    { label: "Skip rate", value: current ? validator.skipRate : historical.skipRate.value, before: previousHistorical.skipRate.value, unit: "%", deltaUnit: " pp" },
    { label: "Active stake", value: current ? validator.activatedStake : historical.stake.value, before: previousHistorical.stake.value, unit: " SOL", deltaUnit: " SOL" },
    { label: "Commission", value: current ? validator.commission : historical.commission.value, before: previousHistorical.commission.value, unit: "%", deltaUnit: " pp" },
    ...(reward ? [
      { label: "Overall APY", value: reward.compound_overall_apy, before: previousReward?.compound_overall_apy, unit: "%", deltaUnit: " pp" },
      { label: "Block rewards", value: reward.rewards, before: previousReward?.rewards, unit: " SOL", deltaUnit: " SOL" },
      { label: "MEV earned", value: reward.mev_earned, before: previousReward?.mev_earned, unit: " SOL", deltaUnit: " SOL" },
    ] : []),
  ];
  const delta = (metric: Metric) => {
    if (current || metric.value == null || metric.before == null || !Number.isFinite(metric.value) || !Number.isFinite(metric.before)) return undefined;
    const difference = metric.value - metric.before;
    return `${difference > 0 ? "+" : ""}${format(difference, metric.deltaUnit)} vs E${epoch - 1}`;
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="caption text-subtle-foreground">{epochs.length} available epochs</span>
        <div className="flex gap-2">
          <Button variant="tertiary" size="icon-normal" aria-label="Previous epoch" disabled={index === 0} onClick={() => move(-1)}><ArrowLeftIcon /></Button>
          <Button variant="tertiary" size="icon-normal" aria-label="Next epoch" disabled={index === epochs.length - 1} onClick={() => move(1)}><ArrowRightIcon /></Button>
        </div>
      </div>
      <Tabs value={String(epoch)} onValueChange={value => setChosen(Number(value))}>
        <TabsList aria-label="Epochs">
          {epochs.map(([id]) => (
            <TabsTrigger key={id} value={String(id)} className="flex-col items-start gap-0">
              <span>E{id}</span>
              <span className="caption text-subtle-foreground">{id === currentEpoch ? "In progress" : "Completed"}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        {/* Radix renders an empty panel for each tab that is not selected, so each tab has its panel. */}
        {epochs.map(([id]) => (
          <TabsContent key={id} value={String(id)} className="flex flex-col gap-4 pb-0">
            {id === epoch && (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="m-0 headline-5 text-foreground">Epoch {epoch}</h3>
                  <span className="caption text-subtle-foreground">{current ? "Live · totals still accumulating" : "Completed epoch"}</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {metrics.map(metric => (
                    <StatCard key={metric.label} label={metric.label} value={format(metric.value, metric.unit)} footer={delta(metric)} />
                  ))}
                </div>
                <p className="m-0 caption text-subtle-foreground">
                  {weightedCredits ? `Vote efficiency compares reward credits per SOL with the 90th percentile of active validators${current ? "." : "; for completed epochs it uses SolStat's last snapshot of that epoch, with that epoch's stake."}` : "TVC compares vote credits with the network best for this epoch."}{" "}
                  {reward ? <>Historical metrics and rewards: <a href="https://trillium.so" target="_blank" rel="noopener noreferrer" className="text-link underline-offset-4 hover:underline">Data: Trillium</a>.</> : "Reward data is unavailable for this epoch."}{" "}
                  {!current && usedSnapshot && "Some metrics use a SolStat epoch snapshot."}{" "}
                  {!current && missingHistory && "Unavailable metrics were not recorded for this epoch."}
                </p>
              </>
            )}
          </TabsContent>
        ))}
      </Tabs>
      <span className="sr-only" aria-live="polite">Selected epoch {epoch}</span>
    </div>
  );
}
