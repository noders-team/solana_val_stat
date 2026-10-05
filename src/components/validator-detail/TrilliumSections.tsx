"use client";

import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { DetailItem, DetailList } from "@/components/ui/ui-kit/components/detail-list";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { Spinner } from "@/components/ui/ui-kit/components/spinner";
import MetricBar from "@/components/local-ui/MetricBar";
import { StakeSources } from "@/components/ValidatorInsights";
import { getClientTypeName } from "@/lib/client-types";
import { formatCommissionPercent } from "@/lib/display-metrics";
import { performanceScoreTone } from "@/lib/metric-tones";
import type { TrilliumData, TrilliumEpochReward } from "@/lib/types";
import { MetricCard } from "./MetricsSection";
import { STAT_GRID, surfaceClass } from "./surfaces";

const ANCHOR = "scroll-mt-16 lg:scroll-mt-14";

/** The latest epoch of the Trillium data. The API sends the newest epoch first, so the max epoch is the latest. */
export function latestReward(data: TrilliumData | null | undefined): TrilliumEpochReward | null {
  if (!data || data.epochRewards.length === 0) return null;
  return data.epochRewards.reduce((best, cur) => ((cur.epoch ?? 0) > (best.epoch ?? 0) ? cur : best));
}

/** The "Fueled by Trillium" logo link of each Trillium and Alpenglow section. */
export function TrilliumLogo() {
  return (
    <a href="https://trillium.so" target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 opacity-50 transition-opacity hover:opacity-80">
      {/* A fixed box: an image that does not load (its alt text) or loads late does not change the width of the panel header. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- an external image of the data source; next/image needs a remote pattern for it. */}
      <img src="https://trillium.so/images/fueled-by-trillium.png" alt="Fueled by Trillium" className="h-3.5 w-24 overflow-hidden object-contain object-right" />
    </a>
  );
}

/** The stale data alert and the compact loading line of the Trillium data. */
export function TrilliumNotices({ trilliumData, trilliumLoading, hasTrillium }: {
  trilliumData?: TrilliumData | null;
  trilliumLoading?: boolean;
  hasTrillium: boolean;
}) {
  return (
    <>
      {trilliumData?.stale && hasTrillium && (
        <Alert tone="warning">
          {`Trillium data may be outdated${trilliumData.fetchedAt ? ` — last updated ${new Date(trilliumData.fetchedAt).toLocaleString()}` : ""}`}
        </Alert>
      )}
      {trilliumLoading && !trilliumData && (
        <div className="flex items-center gap-2 caption text-subtle-foreground">
          <Spinner size="small" label="Loading extended statistics…" />
          <span aria-hidden="true">Loading extended statistics…</span>
        </div>
      )}
    </>
  );
}

const sol4 = (value: number | undefined) => (value != null ? `${value.toFixed(4)} SOL` : "N/A");
const percent2 = (value: number | undefined) => (value != null ? `${value.toFixed(2)}%` : "N/A");

/** A. Revenue & APY, B. Jito & Programs, C. Performance Scores, and D. Stake Pool Distribution of the latest Trillium epoch. */
export default function TrilliumSections({ latest: t, flat, anchors }: {
  latest: TrilliumEpochReward | null;
  /** The modal: no surface of its own. */
  flat: boolean;
  /** The page: the anchor ids of the section nav. */
  anchors: boolean;
}) {
  if (!t) return null;
  const scores: [string, number | null | undefined][] = [
    ["Build Time", t.build_time_score],
    ["Vote Packing", t.vote_packing_score],
    ["Non-Vote Packing", t.non_vote_packing_score],
    ["IBRL", t.ibrl_score],
  ];
  const hasScores = scores.some(([, score]) => score != null);
  const hasPools = t.stake_pools != null && Object.keys(t.stake_pools).length > 0;

  return (
    <>
      <Panel
        id={anchors ? "rewards" : undefined}
        title="Revenue & APY"
        actions={<><Badge size="small" className="whitespace-nowrap">Trillium · E{t.epoch ?? "?"}</Badge><TrilliumLogo /></>}
        className={surfaceClass(flat, anchors ? ANCHOR : undefined)}
      >
        <div className={STAT_GRID}>
          <MetricCard
            label="Overall APY"
            value={percent2(t.compound_overall_apy)}
            tone={t.compound_overall_apy != null && t.compound_overall_apy >= 6 ? "success" : "neutral"}
            help="Trillium's historical compound APY, including inflation, MEV and block rewards. It uses a different method and period from the Estimated APY above."
          />
          <MetricCard label="Inflation APY" value={percent2(t.total_compound_inflation_apy)} help="Compound APY from inflation rewards only." />
          <MetricCard label="MEV APY" value={percent2(t.total_compound_mev_apy)} help="Compound APY from MEV rewards only." />
          <MetricCard label="Block Rewards APY" value={percent2(t.delegator_compound_block_rewards_apy)} help="Compound block rewards APY for delegators." />
          <MetricCard label="Block Rewards" value={sol4(t.rewards)} help="Total block rewards earned this epoch." />
          <MetricCard
            label="MEV Earned"
            value={sol4(t.mev_earned)}
            footer={t.mev_to_stakers != null ? `To stakers: ${t.mev_to_stakers.toFixed(4)}` : undefined}
            help="Total MEV revenue earned. Sub shows portion distributed to stakers."
          />
          <MetricCard label="Priority Fees" value={sol4(t.priority_fee_tips)} help="Priority fee tips earned this epoch." />
          <MetricCard
            label="MEV Commission"
            value={formatCommissionPercent(t.mev_commission)}
            help="Commission on MEV rewards. Values outside the documented 0–100% range are hidden because their units could not be verified."
          />
        </div>
      </Panel>

      <Panel
        id={anchors ? "delegation-programs" : undefined}
        title="Jito & Programs"
        actions={<TrilliumLogo />}
        className={surfaceClass(flat, anchors ? ANCHOR : undefined)}
      >
        <div className="flex flex-wrap gap-2 empty:hidden">
          {t.jito_passing_eligibility_criteria != null && (
            <Badge tone={t.jito_passing_eligibility_criteria ? "info" : "warning"}>
              {t.jito_passing_eligibility_criteria ? "Jito Eligible" : "Jito Ineligible"}
            </Badge>
          )}
          {t.jito_is_blacklisted && <Badge tone="error">Jito Blacklisted</Badge>}
          {t.is_sfdp && <Badge tone="info">{`SFDP${t.sfdp_state ? ` (${t.sfdp_state})` : ""}`}</Badge>}
          {t.is_dz && <Badge tone="info">DoubleZero</Badge>}
          {t.ineligible_reason && <Badge tone="warning">{`Ineligible: ${t.ineligible_reason}`}</Badge>}
        </div>
        <div className={STAT_GRID}>
          <MetricCard label="Jito Rank" value={t.jito_overall_rank != null ? `${t.jito_overall_rank}` : "N/A"} help="Overall Jito ranking among validators." />
          <MetricCard label="JIP-25 Rank" value={t.jip25_rank != null ? `${t.jip25_rank}` : "N/A"} help="JIP-25 ranking for MEV distribution." />
          <MetricCard
            label="Priority Fee Commission"
            value={formatCommissionPercent(t.priority_fee_commission)}
            help="Commission on priority fee tips. Values outside the documented 0–100% range are hidden because their units could not be verified."
          />
          <MetricCard
            label="Client Type"
            value={getClientTypeName(t.client_type)}
            footer={t.fd_scheduler_mode ? `Scheduler: ${t.fd_scheduler_mode}` : undefined}
            help="Validator client software type detected by Trillium."
          />
        </div>
      </Panel>

      {hasScores && (
        <Panel title="Performance Scores" actions={<TrilliumLogo />} className={surfaceClass(flat)}>
          <DetailList className="w-full">
            {scores.map(([label, score]) => (
              <DetailItem key={label} label={label}>
                <MetricBar value={score ?? null} tone={performanceScoreTone(score)} label={score != null ? score.toFixed(1) : undefined} width={120} />
              </DetailItem>
            ))}
          </DetailList>
        </Panel>
      )}

      {hasPools && (
        <Panel title="Stake Pool Distribution" actions={<TrilliumLogo />} className={surfaceClass(flat)}>
          <StakeSources reward={t} />
        </Panel>
      )}
    </>
  );
}
