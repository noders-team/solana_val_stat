"use client";

import React, { useId, useRef, useState } from "react";
import type { EpochValidatorHistoryEntry, TrilliumEpochReward, ValidatorData } from "@/lib/types";
import { historicalEpochMetrics } from "@/lib/epoch-metrics";

export function selectEpochs(data: [number, number][], currentEpoch: number) {
  const epochs = [...new Map(data)].sort((a, b) => a[0] - b[0]).slice(-5);
  return { epochs, defaultEpoch: epochs.filter(([epoch]) => epoch < currentEpoch).at(-1)?.[0] ?? epochs.at(-1)?.[0] };
}
const format = (value: number | null | undefined, unit = "") =>
  value != null && Number.isFinite(value) ? `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}${unit}` : "Not recorded";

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
  const [navigation, setNavigation] = useState<"next" | "previous" | null>(null);
  const uid = useId();
  const touch = useRef<{ x: number; y: number } | null>(null);
  const epoch = epochs.some(([id]) => id === chosen) ? chosen! : defaultEpoch;
  if (epoch === undefined) return <p className="text-sm text-muted">Epoch statistics are not available yet.</p>;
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
  const tvc = weightedCredits ? (current ? validator.tvcPercent : null) : reference > 0 ? credits / reference * 100 : null;
  const previousTvc = !weightedCredits && previousCredits != null && bestCredits[epoch - 1] > 0 ? previousCredits / bestCredits[epoch - 1] * 100 : null;
  const choose = (nextEpoch: number) => {
    if (nextEpoch === epoch) return;
    setNavigation(nextEpoch > epoch ? "next" : "previous");
    setChosen(nextEpoch);
  };
  const move = (step: number) => choose(epochs[Math.max(0, Math.min(epochs.length - 1, index + step))][0]);
  const metrics = [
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
  return <div className="epoch-carousel" aria-roledescription="carousel" aria-label="Epoch statistics">
    <div className="epoch-carousel-toolbar">
      <span>{epochs.length} available epochs</span>
      <div><button type="button" aria-label="Previous epoch" disabled={index === 0} onClick={() => move(-1)}>←</button><button type="button" aria-label="Next epoch" disabled={index === epochs.length - 1} onClick={() => move(1)}>→</button></div>
    </div>
    <div className="epoch-tabs" role="tablist" aria-label="Choose epoch">
      {epochs.map(([id], i) => <button key={id} type="button" role="tab" id={`${uid}-tab-${id}`} aria-selected={epoch === id} aria-controls={`${uid}-panel`} tabIndex={epoch === id ? 0 : -1} onClick={() => choose(id)} onKeyDown={event => {
        const next = event.key === "ArrowRight" ? Math.min(epochs.length-1,i+1) : event.key === "ArrowLeft" ? Math.max(0,i-1) : event.key === "Home" ? 0 : event.key === "End" ? epochs.length-1 : null;
        if (next !== null) { event.preventDefault(); choose(epochs[next][0]); (event.currentTarget.parentElement?.children[next] as HTMLButtonElement)?.focus(); }
      }}><strong>E{id}</strong><span>{id === currentEpoch ? "In progress" : "Completed"}</span></button>)}
    </div>
    <div key={epoch} className={`epoch-panel${navigation ? ` epoch-panel-enter-${navigation}` : ""}`} role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${epoch}`} tabIndex={0} onTouchStart={event => { touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }} onTouchEnd={event => {
      if (!touch.current) return;
      const dx = event.changedTouches[0].clientX - touch.current.x;
      const dy = event.changedTouches[0].clientY - touch.current.y;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
      touch.current = null;
    }} onTouchCancel={() => { touch.current = null; }}>
      <div className="epoch-panel-heading"><h3>Epoch {epoch}</h3><span>{current ? "Live · totals still accumulating" : "Completed epoch"}</span></div>
      <div className="epoch-panel-metrics">{metrics.map(metric => <div key={metric.label}>
        <span>{metric.label}</span><strong>{format(metric.value, metric.unit)}</strong>
        {!current && metric.value != null && metric.before != null && Number.isFinite(metric.value) && Number.isFinite(metric.before) && <small>{metric.value - metric.before > 0 ? "+" : ""}{format(metric.value - metric.before, metric.deltaUnit)} vs E{epoch-1}</small>}
      </div>)}</div>
      <p className="chart-caption">{weightedCredits ? "Current vote efficiency compares reward credits per SOL; historical efficiency needs stake from the same epoch and is not available here." : "TVC compares vote credits with the network best for this epoch."} {reward ? <>Historical metrics and rewards: <a href="https://trillium.so" target="_blank" rel="noopener noreferrer">Data: Trillium</a>.</> : "Reward data is unavailable for this epoch."} {!current && usedSnapshot && "Some metrics use a SolStat epoch snapshot."} {!current && missingHistory && "Unavailable metrics were not recorded for this epoch."}</p>
    </div>
    <span className="sr-only" aria-live="polite">Selected epoch {epoch}</span>
  </div>;
}
