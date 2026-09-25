"use client";

import React, { useState } from "react";

const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 }).format(n);
const exact = (n: number) => n.toLocaleString("en-US");
const time = (n: number) => new Date(n).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
type Batch = { timestamp: number; credits: number; maxCredits: number; bestIntervalCredits?: number | null };

export function batchPerformance(batches: Batch[]) {
  return batches.slice(1).map((batch, index) => {
    const previous = batches[index];
    const earned = batch.credits - previous.credits;
    const reference = batch.bestIntervalCredits ?? 0;
    const valid = Number.isFinite(earned) && Number.isFinite(reference) && earned >= 0 && reference > 0 && earned <= reference && batch.timestamp > previous.timestamp;
    return { timestamp: batch.timestamp, earned, reference, percent: valid ? earned / reference * 100 : null };
  });
}

export function CreditChart({ data, maxEpochCredits, currentEpoch }: {
  data: [number, number][]; maxEpochCredits: Record<number, number>; currentEpoch: number;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const ordered = [...data].sort((a,b) => a[0]-b[0]);
  const maximum = Math.max(1, ...ordered.flatMap(([epoch, credits]) => [credits, maxEpochCredits[epoch] || 0]));
  const active = ordered.find(([epoch]) => epoch === selected) ?? ordered.at(-1);
  if (!active) return null;
  return <div className="refined-chart">
    <div className="chart-readout" aria-live="polite"><strong>{compact(active[1])}</strong><span>credits · epoch {active[0]}{active[0] === currentEpoch ? " · In progress" : ""}</span><span className="chart-exact">{exact(active[1])} earned · {maxEpochCredits[active[0]] > 0 ? `${exact(maxEpochCredits[active[0]])} network best` : "Reference unavailable"}</span></div>
    <div className="credit-plot" style={{ gridTemplateColumns: `repeat(${ordered.length}, minmax(56px, 1fr))` }}>
      {ordered.map(([epoch, credits]) => <button type="button" key={epoch} aria-pressed={active[0] === epoch} aria-label={`Epoch ${epoch}, ${exact(credits)} credits${epoch === currentEpoch ? ", in progress" : ""}`} onMouseEnter={() => setSelected(epoch)} onFocus={() => setSelected(epoch)} onClick={() => setSelected(epoch)} className="credit-column">
        <span className="credit-column-area">
          <span className={`credit-column-fill ${epoch === currentEpoch ? "is-current" : ""}`} style={{ height: `${credits / maximum * 100}%` }} />
          {maxEpochCredits[epoch] > 0 && <span className="credit-reference" style={{ bottom: `${maxEpochCredits[epoch] / maximum * 100}%` }} />}
        </span>
        <span>E{epoch}</span><small>{epoch === currentEpoch ? "In progress" : compact(credits)}</small>
      </button>)}
    </div>
    <p className="chart-caption">Solid: earned credits · Outline: current epoch · Tick: network best · Scale starts at zero</p>
  </div>;
}

export function TvcBatchChart({ batches }: { batches: Batch[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const points = batchPerformance(batches);
  if (!points.length) return null;
  const valid = points.flatMap(point => point.percent === null ? [] : [point.percent]);
  const low = Math.max(0, Math.floor(Math.min(99, ...valid) * 10) / 10 - .1);
  const high = Math.max(100.1, Math.ceil(Math.max(100, ...valid) * 10) / 10 + .1);
  const y = (value: number) => 16 + (high - value) / (high - low) * 112;
  const first = points[0].timestamp;
  const span = points.at(-1)!.timestamp - first;
  const x = (timestamp: number) => span > 0 ? 20 + (timestamp - first) / span * 760 : 400;
  const active = points.find(point => point.timestamp === selected) ?? points.at(-1)!;
  let path = "";
  points.forEach((point, index) => {
    if (point.percent !== null) path += `${index > 0 && points[index-1].percent !== null ? "L" : "M"}${x(point.timestamp)},${y(point.percent)} `;
  });
  return <div className="refined-chart">
    <div className="chart-readout" aria-live="polite"><strong>{active.percent === null ? "Unavailable" : `${active.percent.toFixed(2)}%`}</strong><span>TVC · {time(active.timestamp)}</span><span className="chart-exact">{active.percent === null ? "Counter reset or missing interval reference" : `${exact(active.earned)} / ${exact(active.reference)} interval credits`}</span></div>
    <div className="tvc-plot">
      <div className="tvc-axis"><span>{high.toFixed(1)}%</span><span>{((high+low)/2).toFixed(1)}%</span><span>{low.toFixed(1)}%</span></div>
      <svg viewBox="0 0 800 144" preserveAspectRatio="none" aria-label="Interval TVC compared with the network best">
        {[high, (high+low)/2, low].map(value => <line key={value} x1="0" x2="800" y1={y(value)} y2={y(value)} stroke="var(--color-line-soft)" />)}
        <line x1="0" x2="800" y1={y(100)} y2={y(100)} stroke="var(--color-brand-soft)" strokeDasharray="5 5" />
        <path d={path} stroke="var(--color-chart)" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" />
        {points.map(point => <g key={point.timestamp}>
          {point.percent !== null && <circle cx={x(point.timestamp)} cy={y(point.percent)} r={active.timestamp === point.timestamp ? 4 : 2} fill="var(--color-chart)" />}
          <rect x={x(point.timestamp)-9} y="0" width="18" height="144" fill="transparent" tabIndex={0} role="button" aria-label={`${time(point.timestamp)}, TVC ${point.percent === null ? "unavailable" : `${point.percent.toFixed(2)}%`}`} onFocus={() => setSelected(point.timestamp)} onMouseEnter={() => setSelected(point.timestamp)} onClick={() => setSelected(point.timestamp)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelected(point.timestamp); } }} />
        </g>)}
      </svg>
    </div>
    <div className="chart-time-axis"><span>{time(first)}</span><span>{time(points.at(-1)!.timestamp)}</span></div>
    <p className="chart-caption">Compared with the highest credit gain over the same interval · Zoomed scale {low.toFixed(1)}–{high.toFixed(1)}% · Dashed line: 100% · Missing intervals break the line</p>
  </div>;
}
