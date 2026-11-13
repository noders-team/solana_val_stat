"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/ui-kit/components/button";
import { CircleInfoIcon } from "@/components/ui/ui-kit/components/icons";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/ui-kit/components/popover";
import { cn } from "@/components/ui/ui-kit/lib/utils";
import {
  apyTone,
  commissionTone,
  epochTrendTone,
  voteAccountBalanceTone,
  skipRateTone,
  toneTextClass,
  tvcTone,
  voteLagTone,
  type MetricTone,
} from "@/lib/metric-tones";
import type { EpochInfo, NetworkStats, ValidatorData } from "@/lib/types";
import { formatSol } from "@/lib/ui-format";
import { STAT_GRID } from "./surfaces";

/**
 * The change of the vote credits between the last 2 completed epochs, in percent. null without a previous epoch.
 * Also null on stake-weighted clusters: reward credits move with stake, so their change is not a performance trend
 * (per-epoch vote efficiency is in the epoch carousel).
 */
export function creditsChange(v: ValidatorData, weightedCredits: boolean): number | null {
  if (weightedCredits) return null;
  return v.previousEpochCredits > 0 ? ((v.epochCredits - v.previousEpochCredits) / v.previousEpochCredits) * 100 : null;
}

/** The label with an info button. The help text opens in a kit Popover (a toggletip) on click, tap, and keyboard: a Tooltip ignores touch. */
function HelpLabel({ label, help }: { label: string; help: string }) {
  return (
    <span className="-my-1 inline-flex items-center gap-0.5">
      {label}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="text" size="icon-small" aria-label={`About ${label}`} className="size-6 p-0 text-icon-muted [&_svg]:size-3.5">
            <CircleInfoIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent overlay={false} arrow={false} className="w-64 gap-0 p-3 body-sm normal-case">
          {help}
        </PopoverContent>
      </Popover>
    </span>
  );
}

/** A kit StatCard with a help text, a value in the tone color, and a footer (the sub line and the comparison line). */
export function MetricCard({ label, help, value, tone = "neutral", footer }: {
  label: string;
  help?: string;
  value: string;
  tone?: MetricTone;
  footer?: ReactNode;
}) {
  return (
    <StatCard
      label={help ? <HelpLabel label={label} help={help} /> : label}
      value={<span className={toneTextClass(tone)}>{value}</span>}
      footer={footer}
    />
  );
}

/** "Network median: x" in green when the validator is at or below the median, else in yellow. */
function Comparison({ value, above }: { value: string; above: boolean }) {
  return <span className={cn("block", above ? "text-status-warning" : "text-status-success")}>Network median: {value}</span>;
}

function Lines({ children }: { children: ReactNode }) {
  return <span className="flex flex-col">{children}</span>;
}

const balance = (sol: number | null | undefined) => (sol != null ? `${formatSol(sol)} SOL` : "—");

export default function MetricsSection({ validator: v, networkStats, epochInfo, voteAccountBalance, identityBalance, weightedCredits, id }: {
  validator: ValidatorData;
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  voteAccountBalance?: number | null;
  identityBalance?: number | null;
  weightedCredits: boolean;
  /** The anchor id of the page ("overview"). */
  id?: string;
}) {
  const trend = creditsChange(v, weightedCredits);
  const credits = weightedCredits
    ? v.currentEpochCredits.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 })
    : v.currentEpochCredits.toLocaleString("en-US");
  const missed = v.missedCredits !== null ? ` · ${v.missedCredits.toLocaleString("en-US")} missed` : "";

  return (
    <section id={id} aria-label="Validator metrics" className={cn(STAT_GRID, id && "scroll-mt-16 lg:scroll-mt-14")}>
      <MetricCard
        label="Activated Stake"
        value={`${formatSol(v.activatedStake)} SOL`}
        footer={`${v.stakePercent.toFixed(4)}% of network`}
        help="Total SOL delegated to this validator and its share of the total network stake."
      />
      <MetricCard
        label="Commission"
        value={`${v.commission}%`}
        tone={commissionTone(v.commission)}
        help="Percentage of staking rewards the validator keeps. The rest goes to delegators. Lower = more profitable for stakers."
        footer={<Comparison value={`${networkStats.medianCommission.toFixed(1)}%`} above={v.commission > networkStats.medianCommission} />}
      />
      <MetricCard
        label="Estimated APY"
        value={v.estimatedAPY !== null ? `${v.estimatedAPY.toFixed(2)}%` : "N/A"}
        tone={apyTone(v.estimatedAPY)}
        footer={`Inflation: ${networkStats.inflationRate.toFixed(2)}%`}
        help={`Estimated annual inflation yield for delegators: inflation × (supply ÷ staked SOL) × ${weightedCredits ? "vote efficiency" : "TVC%"} × (1 − commission). Excludes MEV and block rewards.${weightedCredits ? " Unavailable early in the epoch, until vote efficiency can be measured." : ""}`}
      />
      <MetricCard
        label={weightedCredits ? "Vote efficiency" : "TVC %"}
        value={v.tvcPercent !== null ? `${v.tvcPercent.toFixed(2)}%` : "N/A"}
        tone={tvcTone(v.tvcPercent)}
        footer={`${credits} ${weightedCredits ? "reward credits" : "earned"}${missed}`}
        help={weightedCredits
          ? "Current credits per SOL compared with the 90th percentile of active validators. Uses this epoch's activated stake; hidden early in each epoch while rewards are still arriving."
          : "Timely Vote Credits: percentage of credits earned relative to the best active validator. 100% = top performer."}
      />
      {!weightedCredits && (
        <MetricCard
          label="Projected Credits"
          value={v.projectedEpochCredits !== null ? v.projectedEpochCredits.toLocaleString("en-US") : "N/A"}
          footer={`Max possible: ${(epochInfo.slotsInEpoch * 16).toLocaleString("en-US")}`}
          help="Projected total credits at epoch end based on current earning rate. Max possible = slotsInEpoch x 16."
        />
      )}
      <MetricCard
        label="Skip Rate"
        value={v.skipRate !== null ? `${v.skipRate.toFixed(2)}%` : "N/A"}
        tone={skipRateTone(v.skipRate)}
        help="Percentage of assigned leader slots where the validator failed to produce a block. Lower = better."
        footer={
          <Lines>
            {v.leaderSlots > 0 ? `${v.blocksProduced}/${v.leaderSlots} blocks` : "No leader slots"}
            <Comparison value={`${networkStats.medianSkipRate.toFixed(2)}%`} above={(v.skipRate ?? 0) > networkStats.medianSkipRate} />
          </Lines>
        }
      />
      {/* validators.app total_score: "The maximum score is currently thirteen (13) points" (6 metrics at 0-2 plus a
          1-point bonus, minus penalties), https://www.validators.app/faq, "How Does the Validator Score V1 Work?". */}
      <MetricCard
        label={weightedCredits ? "Efficiency rank" : "Vote Credits Rank"}
        value={`${v.voteCreditsRank}`}
        footer={v.totalScore !== null ? `validators.app score: ${v.totalScore}/13` : undefined}
        help={weightedCredits
          ? "Position by current reward credits per SOL among active validators. This can move while the epoch is in progress."
          : "Validator's position by vote credits earned in the current epoch. #1 = most credits earned."}
      />
      <MetricCard
        label="Vote Lag"
        value={`${v.voteLagSlots} slots`}
        tone={voteLagTone(v.voteLagSlots)}
        help="How many slots behind is the validator's latest vote from the current slot. Lower = faster, more responsive."
      />
      {!weightedCredits && (
        <MetricCard
          label="Epoch Trend"
          value={trend !== null ? `${trend >= 0 ? "+" : ""}${trend.toFixed(1)}%` : "N/A"}
          tone={epochTrendTone(trend)}
          footer={trend !== null ? "Last 2 completed epochs" : "No previous data"}
          help="Change in vote credits between the last two completed epochs. Shows whether the validator's performance is improving or degrading."
        />
      )}
      <MetricCard
        label="Last Vote / Root"
        value={v.lastVote.toLocaleString("en-US")}
        footer={`Root: ${v.rootSlot.toLocaleString("en-US")}`}
        help="Last vote slot and root slot of this validator."
      />
      <MetricCard
        label="Vote Acc Balance"
        value={balance(voteAccountBalance)}
        tone={voteAccountBalanceTone(voteAccountBalance)}
        help="SOL balance of the validator's vote account. The 0.8 SOL Validator Admission Ticket is deducted from it at the start of every epoch; red means less than two epochs are covered."
      />
      <MetricCard
        label="Identity Balance"
        value={balance(identityBalance)}
        help="SOL balance of the validator's identity account. Since Alpenglow, votes are no longer paid from it."
      />
    </section>
  );
}
