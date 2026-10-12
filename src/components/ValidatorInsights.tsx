"use client";

import { Panel } from "@/components/ui/ui-kit/components/panel";
import ComparisonBar from "@/components/local-ui/ComparisonBar";
import StackedBar from "@/components/local-ui/StackedBar";
import type { NetworkStats, TrilliumEpochReward, ValidatorData } from "@/lib/types";

const number = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
const valid = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

/** The difference text of today: "equal" or "x.xx pp above" / "below". */
function differenceText(value: number, reference: number) {
  return value === reference ? "equal" : `${Math.abs(value - reference).toFixed(2)} pp ${value > reference ? "above" : "below"}`;
}

export function NetworkComparison({ validator, stats }: { validator: ValidatorData; stats: NetworkStats }) {
  const metrics = [
    { label: "Commission", value: validator.commission, reference: stats.medianCommission },
    { label: "Skip rate", value: validator.skipRate, reference: stats.medianSkipRate },
  ];
  return (
    <Panel title="Against the network">
      <p className="m-0 caption text-subtle-foreground">Current values · lower is better</p>
      <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
        {metrics.map(({ label, value, reference }) => {
          if (!valid(value) || !valid(reference)) {
            return (
              <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="body-sm-medium text-foreground">{label}</span>
                <span className="caption text-subtle-foreground">{valid(value) ? `${value.toFixed(2)}%` : "Not available"}</span>
              </div>
            );
          }
          return (
            <ComparisonBar
              key={label}
              label={label}
              value={value}
              median={reference}
              max={Math.max(value, reference, 1) * 1.25}
              unit="%"
              digits={2}
              text={`Network median ${reference.toFixed(2)}% (${differenceText(value, reference)})`}
            />
          );
        })}
      </div>
      <p className="m-0 caption text-subtle-foreground">The marker shows the median, not a percentile. Each metric uses its own scale.</p>
    </Panel>
  );
}

// Direct delegation first, then the pools from the largest. The kit has 1 chart color, so the others are brand and neutral tones.
const COLORS = ["var(--chart-1)", "var(--brand-700)", "var(--brand-500)", "var(--brand-300)", "var(--neutral-700)", "var(--neutral-500)"];

export function StakeSources({ reward }: { reward: TrilliumEpochReward }) {
  const entries = Object.entries(reward.stake_pools ?? {}).filter(([, value]) => valid(value) && value > 0).sort((a, b) => b[1] - a[1]);
  const knownPool = entries.reduce((sum, [, value]) => sum + value, 0);
  const direct = valid(reward.total_not_from_stake_pools) ? reward.total_not_from_stake_pools : null;
  const poolTotal = valid(reward.total_from_stake_pools) ? Math.max(reward.total_from_stake_pools, knownPool) : knownPool;
  const segments: [string, number][] = [...(direct === null ? [] : [["Direct delegation", direct] as [string, number]]), ...entries.slice(0, 4)];
  const remainder = poolTotal - entries.slice(0, 4).reduce((sum, [, value]) => sum + value, 0);
  if (remainder > 0) segments.push(["Other pools", remainder]);
  const total = poolTotal + (direct ?? 0);
  if (total <= 0) return <p className="m-0 body-sm text-subtle-foreground">Stake source amounts are unavailable.</p>;
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="m-0 subtitle-1 text-foreground">Where stake comes from</h3>
        <span className="caption text-subtle-foreground">Trillium · epoch {reward.epoch ?? "unknown"}</span>
      </div>
      {direct === null && <p className="m-0 caption text-subtle-foreground">Direct delegation is unavailable. Shares below cover reported pools only.</p>}
      <StackedBar
        segments={segments.map(([name, value], index) => ({
          id: name,
          label: name.replaceAll("_", " "),
          value: value / total * 100,
          color: COLORS[index % COLORS.length],
          detail: `${value > 0 && value < .01 ? "<0.01" : number(value)} SOL`,
        }))}
        formatValue={share => (share > 0 && share < .1 ? "<0.1" : share.toFixed(1))}
      />
    </div>
  );
}
