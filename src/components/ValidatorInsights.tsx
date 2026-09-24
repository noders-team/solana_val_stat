"use client";

import React, { useState } from "react";
import type { EpochValidatorHistoryEntry, NetworkStats, TrilliumEpochReward, ValidatorData } from "@/lib/types";

const number = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
const valid = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

export function EpochRibbon({ validator, bestCredits, history, currentEpoch }: {
  validator: ValidatorData;
  bestCredits: NetworkStats["maxEpochCredits"];
  history?: EpochValidatorHistoryEntry[];
  currentEpoch: number;
}) {
  const epochs = [...validator.epochCreditsHistory].sort((a, b) => a[0] - b[0]).slice(-10);
  const [chosen, setChosen] = useState<number | null>(null);
  const selected = epochs.find(([epoch]) => epoch === chosen) ?? epochs.at(-1);
  if (!selected) return <p className="text-sm text-muted py-6">Epoch history is not available yet.</p>;
  const [epoch, credits] = selected;
  const snapshot = history?.find(item => item.epoch === epoch);
  const ratio = bestCredits[epoch] > 0 ? credits / bestCredits[epoch] * 100 : null;
  return (
    <section className="epoch-ribbon" aria-label="Voting history">
      <div className="insight-heading"><h3>Voting through time</h3><span>Available epochs · gaps may exist</span></div>
      <div className="epoch-track">
        {epochs.map(([id, earned]) => {
          const percent = bestCredits[id] > 0 ? earned / bestCredits[id] * 100 : null;
          return <button key={id} type="button" aria-pressed={id === epoch} onClick={() => setChosen(id)} className="epoch-cell">
            <span>Epoch {id}</span>
            <div className="epoch-signal"><i style={{ height: percent === null ? "0%" : `${Math.min(100, Math.max(0, percent))}%` }} /></div>
            <strong>{percent === null ? "No reference" : `${percent.toFixed(2)}%`}</strong>
            <small>{id === currentEpoch ? "In progress" : "Recorded credits"}</small>
          </button>;
        })}
      </div>
      <div className="epoch-readout" aria-live="polite">
        <strong>Epoch {epoch}</strong><span>{number(credits)} vote credits</span>
        <span>{ratio === null ? "Network best unavailable" : `${ratio.toFixed(2)}% of network best`}</span>
        <span>Skip rate {snapshot?.skipRate != null ? `${snapshot.skipRate.toFixed(2)}%` : "not recorded"}</span>
        <span>Commission {snapshot ? `${snapshot.commission}%` : "not recorded"}</span>
      </div>
    </section>
  );
}

export function NetworkComparison({ validator, stats }: { validator: ValidatorData; stats: NetworkStats }) {
  const metrics = [
    { label: "Commission", value: validator.commission, reference: stats.medianCommission },
    { label: "Skip rate", value: validator.skipRate, reference: stats.medianSkipRate },
  ];
  return <section className="network-comparison">
    <div className="insight-heading"><h3>Against the network</h3><span>Current values · lower is better</span></div>
    <div className="comparison-columns">{metrics.map(({ label, value, reference }) => {
      const available = valid(value) && valid(reference);
      const max = available ? Math.max(value, reference, 1) * 1.25 : 1;
      return <div key={label} className="comparison-item"><h4>{label}</h4>
        <div className="comparison-value">{valid(value) ? `${value.toFixed(2)}%` : "Not available"}</div>
        {available && <>
          <div className="comparison-track" aria-label={`${label}: validator ${value}%, network median ${reference}%`}>
            <span style={{ width: `${value / max * 100}%` }} /><i style={{ left: `${reference / max * 100}%` }} />
          </div>
          <p>Network median {reference.toFixed(2)}% <span>({value === reference ? "equal" : `${Math.abs(value - reference).toFixed(2)} pp ${value > reference ? "above" : "below"}`})</span></p>
        </>}
      </div>;
    })}</div>
    <p className="insight-note">The marker shows the median, not a percentile. Each metric uses its own scale.</p>
  </section>;
}

export function StakeSources({ reward }: { reward: TrilliumEpochReward }) {
  const entries = Object.entries(reward.stake_pools ?? {}).filter(([, value]) => valid(value) && value > 0).sort((a,b) => b[1]-a[1]);
  const knownPool = entries.reduce((sum, [, value]) => sum + value, 0);
  const direct = valid(reward.total_not_from_stake_pools) ? reward.total_not_from_stake_pools : null;
  const poolTotal = valid(reward.total_from_stake_pools) ? Math.max(reward.total_from_stake_pools, knownPool) : knownPool;
  const segments: [string, number][] = [...(direct === null ? [] : [["Direct delegation", direct] as [string, number]]), ...entries.slice(0, 4)];
  const remainder = poolTotal - entries.slice(0,4).reduce((sum,[,value]) => sum + value,0);
  if (remainder > 0) segments.push(["Other pools", remainder]);
  const total = poolTotal + (direct ?? 0);
  const colors = ["#245d4b", "#519d86", "#82b7a5", "#aacbbc", "#758f99", "#cbd8d0"];
  if (total <= 0) return <p className="text-sm text-muted">Stake source amounts are unavailable.</p>;
  return <div className="stake-sources">
    <div className="insight-heading"><h3>Where stake comes from</h3><span>Trillium · epoch {reward.epoch ?? "unknown"}</span></div>
    {direct === null && <p className="insight-note">Direct delegation is unavailable. Shares below cover reported pools only.</p>}
    <div className="stake-source-bar" aria-hidden="true">{segments.map(([name,value], index) => <span key={name} style={{ width: `${value / total * 100}%`, background: colors[index % colors.length] }} />)}</div>
    <ul className="stake-source-legend">{segments.map(([name,value],index) => <li key={name}><i style={{ background: colors[index % colors.length] }} /><span>{name.replaceAll("_", " ")}</span><strong>{value > 0 && value < .01 ? "<0.01" : number(value)} SOL</strong><small>{value > 0 && value / total * 100 < .1 ? "<0.1" : (value / total * 100).toFixed(1)}%</small></li>)}</ul>
  </div>;
}
