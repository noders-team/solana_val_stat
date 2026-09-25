"use client";

import BrandLoader from "@/components/BrandLoader";
import ValidatorAvatar from "@/components/ValidatorAvatar";

import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { ValidatorData, NetworkStats, EpochInfo, EpochValidatorHistoryEntry, TrilliumData, TrilliumEpochReward, AlpenglowValidatorLive, AlpenglowCluster } from "@/lib/types";
import { NetworkComparison, StakeSources } from "@/components/ValidatorInsights";
import { TvcBatchChart } from "@/components/ValidatorCharts";
import EpochCarousel from "@/components/EpochCarousel";
import StakeForm from "@/components/StakeForm";
import { useNetwork } from "@/context/NetworkContext";
import { NETWORKS } from "@/lib/networks";
import { formatCommissionPercent } from "@/lib/display-metrics";
import { isValidatorVersionOutdated, referenceVersionForClient, validatorClientFamily } from "@/lib/validator-versions";

const CLIENT_TYPE_NAMES: Record<number, string> = {
  0: "Solana Labs",
  1: "Jito Labs",
  2: "Frankendancer",
  3: "Agave",
  4: "Paladin",
  5: "Sig",
  6: "Jito BAM",
  7: "Firedancer",
};

function getClientTypeName(clientType: number | string | null | undefined): string {
  if (clientType === null || clientType === undefined) return "Unknown";
  const num = typeof clientType === "string" ? parseInt(clientType, 10) : clientType;
  if (isNaN(num as number)) return String(clientType);
  return CLIENT_TYPE_NAMES[num as number] ?? `Type ${num}`;
}

export interface ValidatorDetailProps {
  validator: ValidatorData;
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  serverEpochHistory?: EpochValidatorHistoryEntry[];
  showFullPageLink?: boolean;
  trilliumData?: TrilliumData | null;
  trilliumLoading?: boolean;
  voteAccountBalance?: number | null;
  identityBalance?: number | null;
  alpenglowLive?: AlpenglowValidatorLive;
  alpenglowCluster?: AlpenglowCluster | null;
}

function InlineAddress({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-address flex items-center gap-1.5 group bg-canvas border border-brand/20 hover:border-brand/40 rounded px-2 py-1 transition-colors"
      title="Click to copy"
    >
      <span className="text-brand/60 text-[10px] uppercase tracking-wider flex-shrink-0 w-10 text-left">
        {label}
      </span>
      <span className="inline-address-value font-mono text-[11px] text-ink group-hover:text-ink transition-colors truncate max-w-[180px] sm:max-w-none">
        {value}
      </span>
      <span className={`text-[10px] w-3 ${copied ? "text-brand" : "text-transparent group-hover:text-muted"} transition-colors`}>
        {copied ? "✓" : "⎘"}
      </span>
    </button>
  );
}

function StatBlock({
  label,
  value,
  sub,
  color,
  tooltip,
  comparison,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
  tooltip?: string;
  comparison?: { label: string; value: string; color?: string };
}) {
  const [showTip, setShowTip] = useState(false);
  const [tipPos, setTipPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleMouseEnter = () => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setTipPos({
        top: rect.bottom + 8,
        left: Math.min(rect.left, window.innerWidth - 280),
      });
    }
    setShowTip(true);
  };

  return (
    <div className="detail-metric">
      <div className="text-muted text-xs mb-2 flex items-center gap-1">
        {label}
        {tooltip && (
          <button
            ref={btnRef}
            type="button"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={() => setShowTip(false)}
            onFocus={handleMouseEnter}
            onBlur={() => setShowTip(false)}
            aria-label={`About ${label}`}
            className="inline-flex items-center justify-center w-3 h-3 rounded-full bg-subtle text-muted hover:text-ink hover:bg-subtle text-[7px] font-bold transition-colors leading-none"
          >
            ?
          </button>
        )}
      </div>
      <div className={`detail-metric-value ${color || "text-ink"}`}>
        {value}
      </div>
      {sub && <div className="text-muted text-[11px] mt-0.5">{sub}</div>}
      {comparison && (
        <div className={`text-[11px] mt-0.5 ${comparison.color || "text-muted"}`}>
          {comparison.label}: {comparison.value}
        </div>
      )}
      {showTip && tooltip && createPortal(
        <div
          className="fixed z-[100] max-w-[260px] px-3 py-2 text-[11px] text-ink bg-surface border border-line rounded-lg leading-relaxed shadow-xl pointer-events-none"
          style={{ top: tipPos.top, left: tipPos.left }}
        >
          {tooltip}
        </div>,
        document.body
      )}
    </div>
  );
}

function ProgressBar({
  value,
  max,
  color,
}: {
  value: number;
  max: number;
  color: string;
}) {
  const percent = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="w-full h-2 bg-subtle rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${Math.min(percent, 100)}%` }}
      />
    </div>
  );
}

function TrilliumBadge() {
  return (
    <a
      href="https://trillium.so"
      target="_blank"
      rel="noopener noreferrer"
      className="ml-auto flex-shrink-0 opacity-50 hover:opacity-80 transition-opacity"
    >
      <img
        src="https://trillium.so/images/fueled-by-trillium.png"
        alt="Fueled by Trillium"
        className="h-3.5"
      />
    </a>
  );
}

function WarningBadge({ text, severity }: { text: string; severity: "warning" | "danger" | "info" }) {
  const colors = {
    warning: "bg-yellow-500/10 border-yellow-500/30 text-yellow-700",
    danger: "bg-red-500/10 border-red-500/30 text-red-700",
    info: "bg-blue-500/10 border-blue-500/30 text-blue-700",
  };

  return (
    <div className={`text-[11px] px-2 py-1 rounded border ${colors[severity]}`}>
      {text}
    </div>
  );
}

function ExplorerLinks({ votePubkey, nodePubkey }: { votePubkey: string; nodePubkey: string }) {
  const links = [
    { name: "Solscan", url: `https://solscan.io/account/${nodePubkey}` },
    { name: "Solana.fm", url: `https://solana.fm/address/${nodePubkey}` },
    { name: "Beach", url: `https://solanabeach.io/validator/${nodePubkey}` },
    { name: "Val.app", url: `https://www.validators.app/validators/${nodePubkey}` },
  ];

  return (
    <div className="flex flex-wrap gap-1">
      {links.map((link) => (
        <a
          key={link.name}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] text-muted hover:text-brand px-1.5 py-0.5 rounded border border-line hover:border-brand/30 transition-colors"
        >
          {link.name}
        </a>
      ))}
    </div>
  );
}

function formatStake(sol: number): string {
  return sol.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ValidatorDetail({
  validator: v,
  networkStats,
  epochInfo,
  serverEpochHistory,
  showFullPageLink = false,
  trilliumData,
  trilliumLoading,
  voteAccountBalance,
  identityBalance,
  alpenglowLive: ag,
  alpenglowCluster: agCluster,
}: ValidatorDetailProps) {
  const [showStakeForm, setShowStakeForm] = useState(false);
  const { network } = useNetwork();
  const weightedCredits = networkStats.creditMode === "stake-weighted";
  const stakingEnabled = NETWORKS[network].supportsStaking;

  // Trillium latest epoch (API returns descending order — pick max epoch)
  const tLatest: TrilliumEpochReward | null =
    trilliumData && trilliumData.epochRewards.length > 0
      ? trilliumData.epochRewards.reduce((best, cur) =>
          (cur.epoch ?? 0) > (best.epoch ?? 0) ? cur : best
        )
      : null;
  const hasTrillium = tLatest !== null;

  const skipRateColor =
    v.skipRate === null
      ? "text-muted"
      : v.skipRate > 30
        ? "text-red-700"
        : v.skipRate > 10
          ? "text-yellow-700"
          : "text-green-700";

  const creditsChange =
    v.previousEpochCredits > 0
      ? ((v.epochCredits - v.previousEpochCredits) / v.previousEpochCredits) * 100
      : null;

  // Compute warnings
  const warnings: { text: string; severity: "warning" | "danger" | "info" }[] = [];

  if (v.delinquent) {
    warnings.push({ text: "Validator is delinquent - not producing blocks", severity: "danger" });
  }
  const versionReference = v.softwareVersion
    ? referenceVersionForClient(v.softwareVersion, networkStats.latestVersions)
    : null;
  if (v.softwareVersion && versionReference && isValidatorVersionOutdated(v.softwareVersion, networkStats.latestVersions)) {
    warnings.push({ text: `Software v${v.softwareVersion} is older than observed ${validatorClientFamily(v.softwareVersion)} v${versionReference}`, severity: "warning" });
  }
  if (v.commission > 10) {
    warnings.push({ text: `High commission (${v.commission}%) - significantly reduces delegator rewards`, severity: "warning" });
  }
  if (v.skipRate !== null && v.skipRate > 30) {
    warnings.push({ text: `Critical skip rate (${v.skipRate.toFixed(1)}%) - validator is missing many slots`, severity: "danger" });
  } else if (v.skipRate !== null && v.skipRate > 10) {
    warnings.push({ text: `Elevated skip rate (${v.skipRate.toFixed(1)}%) - above recommended threshold`, severity: "warning" });
  }
  if (v.voteLagSlots > 150) {
    warnings.push({ text: `High vote lag (${v.voteLagSlots} slots) - validator votes are falling behind`, severity: "warning" });
  }
  if (creditsChange !== null && creditsChange < -10) {
    warnings.push({ text: `Performance declining: credits dropped ${Math.abs(creditsChange).toFixed(1)}% from previous epoch`, severity: "info" });
  }

  return (
    <div className="validator-detail">
      {/* Header */}
      <div className="detail-identity">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Avatar */}
          <ValidatorAvatar url={v.avatarUrl} name={v.name} size={48} eager />

          {/* Left: name + meta */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="detail-name">
                {v.name || v.votePubkey.slice(0, 12) + "..."}
              </h2>
              <span
                className={`text-[11px] font-medium px-1.5 py-0.5 rounded-full ${
                  v.delinquent
                    ? "bg-red-500/20 text-red-700"
                    : "bg-green-500/20 text-green-700"
                }`}
              >
                {v.delinquent ? "delinquent" : "active"}
              </span>
              {v.inSuperminority && (
                <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-yellow-500/20 text-yellow-700">
                  superminority
                </span>
              )}
              {v.softwareVersion && (
                <span className={`text-[11px] font-mono ${
                  isValidatorVersionOutdated(v.softwareVersion, networkStats.latestVersions)
                    ? "text-yellow-700"
                    : "text-muted"
                }`}>
                  v{v.softwareVersion}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-0.5">
              {v.website && (
                <a
                  href={v.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-brand hover:underline"
                >
                  {v.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>
              )}
              {v.dataCenterKey && (
                <span className="text-[11px] text-muted">
                  {v.dataCenterKey}
                </span>
              )}
            </div>
          </div>

          {/* Right: addresses + actions */}
          <div className="detail-addresses flex-shrink-0 flex flex-col items-start sm:items-end gap-1">
            <InlineAddress label="Vote" value={v.votePubkey} />
            <InlineAddress label="Identity" value={v.nodePubkey} />
            <div className="flex items-center gap-2 mt-0.5">
              <ExplorerLinks votePubkey={v.votePubkey} nodePubkey={v.nodePubkey} />
              {showFullPageLink && (
                <Link
                  href={`/${network}/validator/${v.nodePubkey}`}
                  className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-brand-soft/10 border border-brand-soft/30 text-brand hover:bg-brand-soft/20"
                >
                  Full Details &rarr;
                </Link>
              )}
              {stakingEnabled &&
                (!showStakeForm ? (
                  <button
                    onClick={() => setShowStakeForm(true)}
                    className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-brand/10 border border-brand/30 text-brand hover:bg-brand/20"
                  >
                    Stake SOL
                  </button>
                ) : (
                  <button
                    onClick={() => setShowStakeForm(false)}
                    className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-subtle border border-line text-ink hover:text-ink"
                  >
                    Cancel
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>

      {hasTrillium && !showFullPageLink && (
        <nav className="detail-navigation" aria-label="Validator sections">
          <a href="#validator-overview">Overview</a>
          <a href="#validator-rewards">Rewards</a>
          <a href="#validator-programs">Delegation programs</a>
        </nav>
      )}
      {/* Content */}
      <div>
        {/* Warnings */}
        {warnings.length > 0 && (
          <div className="px-4 pt-3 flex flex-wrap gap-1.5">
            {warnings.map((w, i) => (
              <WarningBadge key={i} text={w.text} severity={w.severity} />
            ))}
          </div>
        )}

        {/* Stats Grid */}
        <div className="detail-body">
          <div id={showFullPageLink ? undefined : "validator-overview"} className="detail-metrics detail-metrics-primary">
            <StatBlock
              label="Activated Stake"
              value={`${formatStake(v.activatedStake)} SOL`}
              sub={`${v.stakePercent.toFixed(4)}% of network`}
              tooltip="Total SOL delegated to this validator and its share of the total network stake."
            />
            <StatBlock
              label="Commission"
              value={`${v.commission}%`}
              color={v.commission > 10 ? "text-yellow-700" : "text-ink"}
              tooltip="Percentage of staking rewards the validator keeps. The rest goes to delegators. Lower = more profitable for stakers."
              comparison={{
                label: "Network median",
                value: `${networkStats.medianCommission.toFixed(1)}%`,
                color: v.commission > networkStats.medianCommission ? "text-yellow-700" : "text-green-700",
              }}
            />
            {!weightedCredits && <StatBlock
              label="Estimated APY"
              value={v.estimatedAPY !== null ? `${v.estimatedAPY.toFixed(2)}%` : "N/A"}
              color={
                v.estimatedAPY === null ? "text-muted" :
                v.estimatedAPY >= 6 ? "text-green-700" :
                v.estimatedAPY >= 4 ? "text-ink" : "text-yellow-700"
              }
              sub={`Inflation: ${networkStats.inflationRate.toFixed(2)}%`}
              tooltip="Estimated annual percentage yield for delegators, based on current inflation rate, validator performance (TVC%), and commission. Formula: inflation * TVC% * (1 - commission)."
            />}
            <StatBlock
              label={weightedCredits ? "Vote efficiency" : "TVC %"}
              value={v.tvcPercent !== null ? `${v.tvcPercent.toFixed(2)}%` : "N/A"}
              color={
                v.tvcPercent === null
                  ? "text-muted"
                  : v.tvcPercent >= 95
                    ? "text-green-700"
                    : v.tvcPercent >= 80
                      ? "text-yellow-700"
                      : "text-red-700"
              }
              sub={`${weightedCredits ? v.currentEpochCredits.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 }) : v.currentEpochCredits.toLocaleString()} ${weightedCredits ? "reward credits" : "earned"}${v.missedCredits !== null ? ` · ${v.missedCredits.toLocaleString()} missed` : ""}`}
              tooltip={weightedCredits ? "Current credits per SOL compared with the 90th percentile of active validators. Approximate until stake history is available; hidden early in each epoch while rewards are still arriving." : "Timely Vote Credits: percentage of credits earned relative to the best active validator. 100% = top performer."}
            />
            {!weightedCredits && <StatBlock
              label="Projected Credits"
              value={v.projectedEpochCredits !== null ? v.projectedEpochCredits.toLocaleString() : "N/A"}
              sub={`Max possible: ${(epochInfo.slotsInEpoch * 16).toLocaleString()}`}
              tooltip="Projected total credits at epoch end based on current earning rate. Max possible = slotsInEpoch x 16."
            />}
            <StatBlock
              label="Skip Rate"
              value={v.skipRate !== null ? `${v.skipRate.toFixed(2)}%` : "N/A"}
              color={skipRateColor}
              sub={
                v.leaderSlots > 0
                  ? `${v.blocksProduced}/${v.leaderSlots} blocks`
                  : "No leader slots"
              }
              tooltip="Percentage of assigned leader slots where the validator failed to produce a block. Lower = better."
              comparison={{
                label: "Network median",
                value: `${networkStats.medianSkipRate.toFixed(2)}%`,
                color: (v.skipRate ?? 0) > networkStats.medianSkipRate ? "text-yellow-700" : "text-green-700",
              }}
            />
            <StatBlock
              label={weightedCredits ? "Efficiency rank" : "Vote Credits Rank"}
              value={`${v.voteCreditsRank}`}
              sub={v.totalScore !== null ? `Score: ${v.totalScore}/10` : undefined}
              tooltip={weightedCredits ? "Position by current reward credits per SOL among active validators. This can move while the epoch is in progress." : "Validator's position by vote credits earned in the current epoch. #1 = most credits earned."}
            />
            <StatBlock
              label="Vote Lag"
              value={`${v.voteLagSlots} slots`}
              color={v.voteLagSlots > 150 ? "text-yellow-700" : v.voteLagSlots > 50 ? "text-ink" : "text-green-700"}
              tooltip="How many slots behind is the validator's latest vote from the current slot. Lower = faster, more responsive."
            />
            <StatBlock
              label="Epoch Trend"
              value={
                creditsChange !== null
                  ? `${creditsChange >= 0 ? "+" : ""}${creditsChange.toFixed(1)}%`
                  : "N/A"
              }
              sub={creditsChange !== null ? "Last 2 completed epochs" : "No previous data"}
              color={
                creditsChange === null
                  ? "text-muted"
                  : creditsChange < -5
                    ? "text-red-700"
                    : creditsChange > 0
                      ? "text-green-700"
                      : "text-ink"
              }
              tooltip="Change in vote credits between the last two completed epochs. Shows whether the validator's performance is improving or degrading."
            />
            <StatBlock
              label="Last Vote / Root"
              value={v.lastVote.toLocaleString()}
              sub={`Root: ${v.rootSlot.toLocaleString()}`}
              tooltip="Last vote slot and root slot of this validator."
            />
            <StatBlock
              label="Vote Acc Balance"
              value={voteAccountBalance != null ? `${formatStake(voteAccountBalance)} SOL` : "—"}
              tooltip="SOL balance of the validator's vote account. Covers voting transaction fees."
            />
            <StatBlock
              label="Identity Balance"
              value={identityBalance != null ? `${formatStake(identityBalance)} SOL` : "—"}
              color={identityBalance != null && identityBalance < 0.5 ? "text-red-700" : "text-ink"}
              tooltip="SOL balance of the validator's identity account. Must have enough SOL to pay for vote transactions."
            />
          </div>

          {/* --- Trillium Sections --- */}
          {trilliumData?.stale && hasTrillium && (
            <div className="mb-2 flex items-center gap-2 text-[11px] text-yellow-700/80 bg-yellow-500/5 border border-yellow-500/20 rounded px-2.5 py-1.5">
              <span>&#9888;</span>
              <span>
                Trillium data may be outdated
                {trilliumData.fetchedAt && (
                  <> &mdash; last updated {new Date(trilliumData.fetchedAt).toLocaleString()}</>
                )}
              </span>
            </div>
          )}
          {trilliumLoading && !trilliumData && (
            <BrandLoader compact label="Loading extended statistics…" />
          )}

          {!showFullPageLink && <NetworkComparison validator={v} stats={networkStats} />}
          {/* Section A: Revenue & APY */}
          {hasTrillium && (
            <section id={showFullPageLink ? undefined : "validator-rewards"} className="detail-section">
              <div className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Revenue & APY
                </div>
                <span className="text-[10px] font-mono text-muted bg-subtle/50 px-1.5 py-0.5 rounded">
                  Trillium · E{tLatest!.epoch ?? "?"}
                </span>
                <TrilliumBadge />
              </div>
              <div className="detail-metrics">
                <StatBlock
                  label="Overall APY"
                  value={tLatest!.compound_overall_apy != null ? `${tLatest!.compound_overall_apy.toFixed(2)}%` : "N/A"}
                  color={tLatest!.compound_overall_apy != null && tLatest!.compound_overall_apy >= 6 ? "text-green-700" : "text-ink"}
                  tooltip="Trillium's historical compound APY, including inflation, MEV and block rewards. It uses a different method and period from the Estimated APY above."
                />
                <StatBlock
                  label="Inflation APY"
                  value={tLatest!.total_compound_inflation_apy != null ? `${tLatest!.total_compound_inflation_apy.toFixed(2)}%` : "N/A"}
                  tooltip="Compound APY from inflation rewards only."
                />
                <StatBlock
                  label="MEV APY"
                  value={tLatest!.total_compound_mev_apy != null ? `${tLatest!.total_compound_mev_apy.toFixed(2)}%` : "N/A"}
                  color="text-orange-700"
                  tooltip="Compound APY from MEV rewards only."
                />
                <StatBlock
                  label="Block Rewards APY"
                  value={tLatest!.delegator_compound_block_rewards_apy != null ? `${tLatest!.delegator_compound_block_rewards_apy.toFixed(2)}%` : "N/A"}
                  tooltip="Compound block rewards APY for delegators."
                />
                <StatBlock
                  label="Block Rewards"
                  value={tLatest!.rewards != null ? `${tLatest!.rewards.toFixed(4)} SOL` : "N/A"}
                  tooltip="Total block rewards earned this epoch."
                />
                <StatBlock
                  label="MEV Earned"
                  value={tLatest!.mev_earned != null ? `${tLatest!.mev_earned.toFixed(4)} SOL` : "N/A"}
                  sub={tLatest!.mev_to_stakers != null ? `To stakers: ${tLatest!.mev_to_stakers.toFixed(4)}` : undefined}
                  color="text-orange-700"
                  tooltip="Total MEV revenue earned. Sub shows portion distributed to stakers."
                />
                <StatBlock
                  label="Priority Fees"
                  value={tLatest!.priority_fee_tips != null ? `${tLatest!.priority_fee_tips.toFixed(4)} SOL` : "N/A"}
                  tooltip="Priority fee tips earned this epoch."
                />
                <StatBlock
                  label="MEV Commission"
                  value={formatCommissionPercent(tLatest!.mev_commission)}
                  tooltip="Commission on MEV rewards. Values outside the documented 0–100% range are hidden because their units could not be verified."
                />
              </div>
            </section>
          )}

          {/* Section B: Jito & Programs */}
          {hasTrillium && (
            <section className="detail-section">
              <div className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Jito & Programs
                </div>
                <TrilliumBadge />
              </div>
              {/* Badges */}
              <div className="flex flex-wrap gap-1.5 mb-2">
                {tLatest!.jito_passing_eligibility_criteria != null && (
                  <WarningBadge
                    text={tLatest!.jito_passing_eligibility_criteria ? "Jito Eligible" : "Jito Ineligible"}
                    severity={tLatest!.jito_passing_eligibility_criteria ? "info" : "warning"}
                  />
                )}
                {tLatest!.jito_is_blacklisted && (
                  <WarningBadge text="Jito Blacklisted" severity="danger" />
                )}
                {tLatest!.is_sfdp && (
                  <WarningBadge text={`SFDP${tLatest!.sfdp_state ? ` (${tLatest!.sfdp_state})` : ""}`} severity="info" />
                )}
                {tLatest!.is_dz && (
                  <WarningBadge text="DoubleZero" severity="info" />
                )}
                {tLatest!.ineligible_reason && (
                  <WarningBadge text={`Ineligible: ${tLatest!.ineligible_reason}`} severity="warning" />
                )}
              </div>
              <div className="detail-metrics">
                <StatBlock
                  label="Jito Rank"
                  value={tLatest!.jito_overall_rank != null ? `${tLatest!.jito_overall_rank}` : "N/A"}
                  tooltip="Overall Jito ranking among validators."
                />
                <StatBlock
                  label="JIP-25 Rank"
                  value={tLatest!.jip25_rank != null ? `${tLatest!.jip25_rank}` : "N/A"}
                  tooltip="JIP-25 ranking for MEV distribution."
                />
                <StatBlock
                  label="Priority Fee Commission"
                  value={formatCommissionPercent(tLatest!.priority_fee_commission)}
                  tooltip="Commission on priority fee tips. Values outside the documented 0–100% range are hidden because their units could not be verified."
                />
                <StatBlock
                  label="Client Type"
                  value={getClientTypeName(tLatest!.client_type)}
                  sub={tLatest!.fd_scheduler_mode ? `Scheduler: ${tLatest!.fd_scheduler_mode}` : undefined}
                  tooltip="Validator client software type detected by Trillium."
                />
              </div>
            </section>
          )}

          {/* Section C: Performance Scores */}
          {hasTrillium && (tLatest!.build_time_score != null || tLatest!.vote_packing_score != null || tLatest!.non_vote_packing_score != null || tLatest!.ibrl_score != null) && (
            <section className="detail-section">
              <div className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Performance Scores
                </div>
                <TrilliumBadge />
              </div>
              <div className="detail-metrics">
                {([
                  ["Build Time", tLatest!.build_time_score],
                  ["Vote Packing", tLatest!.vote_packing_score],
                  ["Non-Vote Packing", tLatest!.non_vote_packing_score],
                  ["IBRL", tLatest!.ibrl_score],
                ] as [string, number | null | undefined][]).map(([label, score]) => (
                  <div key={label} className="detail-data-panel">
                    <div className="text-muted text-xs mb-0.5">{label}</div>
                    <div className={`text-sm font-semibold ${
                      score == null ? "text-muted" :
                      score >= 80 ? "text-green-700" :
                      score >= 50 ? "text-yellow-700" : "text-red-700"
                    }`}>
                      {score != null ? score.toFixed(1) : "N/A"}
                    </div>
                    {score != null && (
                      <div className="mt-1">
                        <ProgressBar
                          value={score}
                          max={100}
                          color={score >= 80 ? "bg-green-500" : score >= 50 ? "bg-yellow-500" : "bg-red-500"}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Section D: Stake Pool Distribution */}
          {hasTrillium && tLatest!.stake_pools && Object.keys(tLatest!.stake_pools).length > 0 && (
            <section className="detail-section">
              <div className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Stake Pool Distribution
                </div>
                <TrilliumBadge />
              </div>
              <StakeSources reward={tLatest!} />
            </section>
          )}

          {/* Section E: Infrastructure */}
          {hasTrillium && (tLatest!.city || tLatest!.country || tLatest!.provider || tLatest!.authorized_voter || tLatest!.authorized_withdrawer) && (
            <details className="detail-section detail-disclosure">
              <summary className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Infrastructure
                </div>
              </summary>
              <div className="detail-data-panel space-y-2">
                {(tLatest!.city || tLatest!.country || tLatest!.provider) && (
                  <div className="flex flex-wrap gap-3 text-[10px] font-mono">
                    {(tLatest!.city || tLatest!.country) && (
                      <span className="text-ink">
                        <span className="text-muted text-[10px] uppercase mr-1">Location</span>
                        {[tLatest!.city, tLatest!.region, tLatest!.country].filter(Boolean).join(", ")}
                      </span>
                    )}
                    {tLatest!.provider && (
                      <span className="text-ink">
                        <span className="text-muted text-[10px] uppercase mr-1">Provider</span>
                        {tLatest!.provider}
                      </span>
                    )}
                  </div>
                )}
                {tLatest!.authorized_voter && (
                  <InlineAddress label="Voter" value={tLatest!.authorized_voter} />
                )}
                {tLatest!.authorized_withdrawer && (
                  <InlineAddress label="Wdrw" value={tLatest!.authorized_withdrawer} />
                )}
              </div>
            </details>
          )}

          {/* Section F: Trillium Epoch History */}
          {trilliumData && trilliumData.epochRewards.length > 1 && (
            <details className="detail-section detail-disclosure">
              <summary className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Trillium Epoch History
                </div>
                <span className="text-[10px] font-mono text-muted bg-subtle/50 px-1.5 py-0.5 rounded">
                  {trilliumData.epochRewards.length} epochs
                </span>
              </summary>
              <div className="detail-data-panel">
                <div className="overflow-x-auto">
                  <table className="w-full text-[10px] font-mono">
                    <thead>
                      <tr className="text-muted text-left">
                        <th className="pb-1 pr-4">Epoch</th>
                        <th className="pb-1 pr-4 text-right">Rewards</th>
                        <th className="pb-1 pr-4 text-right">MEV</th>
                        <th className="pb-1 pr-4 text-right">APY</th>
                        <th className="pb-1 text-right">Client</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...trilliumData.epochRewards].sort((a, b) => (b.epoch ?? 0) - (a.epoch ?? 0)).map((entry, i) => (
                        <tr key={entry.epoch ?? `idx-${i}`} className="text-ink border-t border-line/50">
                          <td className="py-1 pr-4 text-orange-700">E{entry.epoch ?? "?"}</td>
                          <td className="py-1 pr-4 text-right">{entry.rewards != null ? entry.rewards.toFixed(4) : "—"}</td>
                          <td className="py-1 pr-4 text-right">{entry.mev_earned != null ? entry.mev_earned.toFixed(4) : "—"}</td>
                          <td className="py-1 pr-4 text-right">{entry.compound_overall_apy != null ? `${entry.compound_overall_apy.toFixed(2)}%` : "—"}</td>
                          <td className="py-1 text-right text-muted">{getClientTypeName(entry.client_type)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </details>
          )}

          {/* --- Alpenglow Live Sections (alpenglow only) --- */}
          {ag && (
            <section className="detail-section">
              <div className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Revenue (live)
                </div>
                <span className="text-[10px] font-mono text-muted bg-subtle/50 px-1.5 py-0.5 rounded">
                  Alpenglow · 15m
                </span>
                <TrilliumBadge />
              </div>
              <div className="detail-metrics">
                <StatBlock
                  label="Total Revenue"
                  value={ag.totalRev != null ? `${ag.totalRev.toFixed(4)} SOL` : "—"}
                  color="text-orange-700"
                  tooltip="Total revenue earned over the last 15-minute window (Alpenglow live)."
                />
                <StatBlock
                  label="Priority Fees"
                  value={ag.priorityFees != null ? `${ag.priorityFees.toFixed(4)} SOL` : "—"}
                  tooltip="Priority fees earned over the last 15-minute window."
                />
                <StatBlock
                  label="Tip Deposits"
                  value={ag.tipDeposits != null ? `${ag.tipDeposits.toFixed(4)} SOL` : "—"}
                  tooltip="Tip deposits received over the last 15-minute window."
                />
                <StatBlock
                  label="Rev / Block"
                  value={ag.revPerBlock != null ? `${ag.revPerBlock.toFixed(6)} SOL` : "—"}
                  tooltip="Average revenue per block produced."
                />
              </div>
            </section>
          )}

          {ag && (
            <section className="detail-section">
              <div className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Performance & Latency
                </div>
                <span className="text-[10px] font-mono text-muted bg-subtle/50 px-1.5 py-0.5 rounded">
                  Alpenglow · live
                </span>
                <TrilliumBadge />
              </div>
              <div className="detail-metrics">
                <StatBlock
                  label="Avg Latency"
                  value={ag.avgLatency != null ? `${ag.avgLatency.toFixed(0)} ms` : "—"}
                  tooltip="Average vote latency in milliseconds (Alpenglow live)."
                />
                <StatBlock
                  label="Avg Slot Time"
                  value={ag.avgSlotMs != null ? `${ag.avgSlotMs.toFixed(0)} ms` : "—"}
                  tooltip="Average slot production time in milliseconds."
                />
                <StatBlock
                  label="Skip Rate"
                  value={ag.epochSkipRate != null ? `${ag.epochSkipRate.toFixed(2)}%` : "—"}
                  color={
                    ag.epochSkipRate == null
                      ? "text-muted"
                      : ag.epochSkipRate > 30
                        ? "text-red-700"
                        : ag.epochSkipRate > 10
                          ? "text-yellow-700"
                          : "text-green-700"
                  }
                  tooltip="Epoch skip rate over the live window."
                />
                <StatBlock
                  label="Blocks"
                  value={ag.blocks != null ? ag.blocks.toLocaleString() : "—"}
                  tooltip="Blocks produced in the live window."
                />
                <StatBlock
                  label="Votes Cast"
                  value={ag.votesCast != null ? ag.votesCast.toLocaleString() : "—"}
                  tooltip="Votes cast in the live window."
                />
                <StatBlock
                  label="Finality p50 (5m)"
                  value={agCluster?.finalityP50Ms5m != null ? `${agCluster.finalityP50Ms5m.toFixed(0)} ms` : "—"}
                  tooltip="Cluster-wide median finality lag over the last 5 minutes."
                />
                <StatBlock
                  label="Finality p95 (5m)"
                  value={agCluster?.finalityP95Ms5m != null ? `${agCluster.finalityP95Ms5m.toFixed(0)} ms` : "—"}
                  tooltip="Cluster-wide 95th percentile finality lag over the last 5 minutes."
                />
              </div>
            </section>
          )}

          {ag && (
            <section className="detail-section">
              <div className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Infrastructure
                </div>
                <span className="text-[10px] font-mono text-muted bg-subtle/50 px-1.5 py-0.5 rounded">
                  Alpenglow · live
                </span>
                <TrilliumBadge />
              </div>
              <div className="detail-metrics">
                <StatBlock
                  label="ASN"
                  value={ag.asName ?? "—"}
                  tooltip="Autonomous system / network provider name."
                />
                <StatBlock
                  label="Metro"
                  value={ag.metro ?? "—"}
                  tooltip="Metro area where the validator is hosted."
                />
                <StatBlock
                  label="Version"
                  value={ag.version ?? "—"}
                  tooltip="Reported software version."
                />
                <StatBlock
                  label="Client"
                  value={ag.clientType ?? "—"}
                  tooltip="Validator client type."
                />
                <StatBlock
                  label="BAM"
                  value={ag.isBam ? "Yes" : "No"}
                  color={ag.isBam ? "text-orange-700" : "text-ink"}
                  tooltip="Whether the validator runs Jito BAM."
                />
              </div>
            </section>
          )}

          {/* Credits History Chart */}
          {v.epochCreditsHistory.length > 0 && (
            <section className="detail-section">
              <div className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Epoch statistics
                </div>
                <span className="text-[10px] font-mono text-muted bg-subtle/50 px-1.5 py-0.5 rounded">
                  {Math.min(5, v.epochCreditsHistory.length)} epochs
                </span>
              </div>
              <div className="detail-data-panel">
                <EpochCarousel key={v.nodePubkey} validator={v} currentEpoch={epochInfo.epoch} bestCredits={networkStats.maxEpochCredits} history={serverEpochHistory} rewards={trilliumData?.epochRewards} weightedCredits={weightedCredits} />
              </div>
            </section>
          )}

          {/* TVC Batch Performance (5-min snapshots) */}
          {!weightedCredits && v.tvcBatches && v.tvcBatches.length >= 2 && (
            <section className="detail-section">
              <div className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  TVC Batch Performance
                </div>
                <span className="text-[10px] font-mono text-muted bg-subtle/50 px-1.5 py-0.5 rounded">
                  {v.tvcBatches.length - 1} batches · 5min intervals
                </span>
              </div>
              <div className="detail-data-panel">
                <TvcBatchChart batches={v.tvcBatches} />
              </div>
            </section>
          )}

          {/* Server-side epoch history (full page only) */}
          {serverEpochHistory && serverEpochHistory.length > 0 && (
            <details className="detail-section detail-disclosure">
              <summary className="flex items-center gap-2 mb-2">
                <div className="detail-section-title">
                  Epoch Performance History
                </div>
                <span className="text-[10px] font-mono text-muted bg-subtle/50 px-1.5 py-0.5 rounded">
                  {serverEpochHistory.length} epochs tracked
                </span>
              </summary>
              <div className="detail-data-panel">
                <div className="overflow-x-auto">
                  <table className="w-full text-[10px] font-mono">
                    <thead>
                      <tr className="text-muted text-left">
                        <th className="pb-1 pr-4">Epoch</th>
                        <th className="pb-1 pr-4">Credits</th>
                        <th className="pb-1 pr-4">Stake (SOL)</th>
                        <th className="pb-1 pr-4">Skip Rate</th>
                        <th className="pb-1">Commission</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...serverEpochHistory].reverse().map((entry) => (
                        <tr key={entry.epoch} className="text-ink border-t border-line/50">
                          <td className="py-1 pr-4 text-brand">E{entry.epoch}</td>
                          <td className="py-1 pr-4">{entry.credits.toLocaleString()}</td>
                          <td className="py-1 pr-4">{formatStake(entry.stake)}</td>
                          <td className="py-1 pr-4">{entry.skipRate !== null ? `${entry.skipRate.toFixed(2)}%` : "N/A"}</td>
                          <td className="py-1">{entry.commission}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </details>
          )}

          {/* Leader Slots Progress */}
          {v.leaderSlots > 0 && (
            <section className="detail-section">
              <div className="detail-data-panel">
                <div className="text-muted text-xs mb-1.5">Leader Slots</div>
                <div className="leader-summary">
                  <span><strong>{v.blocksProduced.toLocaleString()}</strong> produced</span>
                  <span className={v.leaderSlots > v.blocksProduced ? "text-amber-700" : "text-muted"}><strong>{Math.max(0, v.leaderSlots - v.blocksProduced).toLocaleString()}</strong> skipped</span>
                  <span>{v.skipRate !== null ? `${(100 - v.skipRate).toFixed(2)}% success` : "Success rate unavailable"}</span>
                </div>
              </div>
            </section>
          )}

          {/* Inline Stake Form */}
          {stakingEnabled && showStakeForm && (
            <div className="mt-2">
              <StakeForm
                votePubkey={v.votePubkey}
                validatorName={v.name || v.votePubkey.slice(0, 12) + "..."}
                commission={v.commission}
                estimatedAPY={v.estimatedAPY}
                inSuperminority={v.inSuperminority}
                onClose={() => setShowStakeForm(false)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
