"use client";

import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { getClientTypeName } from "@/lib/client-types";
import type { AlpenglowLiveField } from "@/lib/display-metrics";
import { skipRateTone } from "@/lib/metric-tones";
import type { AlpenglowCluster, AlpenglowValidatorLive } from "@/lib/types";
import { MetricCard } from "./MetricsSection";
import { STAT_GRID } from "./surfaces";
import { TrilliumAttribution } from "./TrilliumSections";

const sol = (value: number, digits = 4) => `${value.toFixed(digits)} SOL`;
const ms = (value: number) => `${value.toFixed(0)} ms`;

const REVENUE_FIELDS = ["totalRev", "priorityFees", "tipDeposits", "revPerBlock"] as const;
const PERFORMANCE_FIELDS = ["avgLatency", "avgSlotMs", "epochSkipRate", "blocks", "votesCast"] as const;

/**
 * The 3 live panels of the Alpenglow test cluster: revenue, performance and latency, and infrastructure.
 * A live field shows only when it is set and at least 1 validator of the cluster reports a non-zero value
 * (`reported`, from reportedAlpenglowFields): a field the feed does not collect would read as a measured 0.
 * A panel with no field to show is left out.
 */
export default function AlpenglowSections({ live: ag, cluster, reported }: {
  live: AlpenglowValidatorLive;
  cluster?: AlpenglowCluster | null;
  /** The live fields the cluster reports for at least 1 validator. Default: all fields. */
  reported?: Set<AlpenglowLiveField>;
}) {
  const shown = (field: AlpenglowLiveField) => ag[field] != null && (reported?.has(field) ?? true);
  const p50 = cluster?.finalityP50Ms5m;
  const p95 = cluster?.finalityP95Ms5m;
  const showRevenue = REVENUE_FIELDS.some(shown);
  const showPerformance = PERFORMANCE_FIELDS.some(shown) || p50 != null || p95 != null;

  return (
    <>
      {showRevenue && (
        <Panel title="Revenue (live)" actions={<><Badge size="small" className="whitespace-nowrap">Test cluster · 15m</Badge><TrilliumAttribution /></>}>
          <div className={STAT_GRID}>
            {shown("totalRev") && <MetricCard label="Total Revenue" value={sol(ag.totalRev)} help="Total revenue earned over the last 15-minute window (Alpenglow test cluster, live)." />}
            {shown("priorityFees") && <MetricCard label="Priority Fees" value={sol(ag.priorityFees)} help="Priority fees earned over the last 15-minute window." />}
            {shown("tipDeposits") && <MetricCard label="Tip Deposits" value={sol(ag.tipDeposits)} help="Tip deposits received over the last 15-minute window." />}
            {shown("revPerBlock") && <MetricCard label="Rev / Block" value={sol(ag.revPerBlock, 6)} help="Average revenue per block produced." />}
          </div>
        </Panel>
      )}

      {showPerformance && (
        <Panel title="Performance & Latency" actions={<><Badge size="small" className="whitespace-nowrap">Test cluster · live</Badge><TrilliumAttribution /></>}>
          <div className={STAT_GRID}>
            {shown("avgLatency") && <MetricCard label="Avg Latency" value={ms(ag.avgLatency!)} help="Average vote latency in milliseconds (Alpenglow test cluster, live)." />}
            {shown("avgSlotMs") && <MetricCard label="Avg Slot Time" value={ms(ag.avgSlotMs!)} help="Average slot production time in milliseconds." />}
            {shown("epochSkipRate") && (
              <MetricCard
                label="Skip Rate"
                value={`${ag.epochSkipRate!.toFixed(2)}%`}
                tone={skipRateTone(ag.epochSkipRate)}
                help="Epoch skip rate over the live window."
              />
            )}
            {shown("blocks") && <MetricCard label="Blocks" value={ag.blocks.toLocaleString("en-US")} help="Blocks produced in the live window." />}
            {shown("votesCast") && <MetricCard label="Votes Cast" value={ag.votesCast.toLocaleString("en-US")} help="Votes cast in the live window." />}
            {p50 != null && <MetricCard label="Finality p50 (5m)" value={ms(p50)} help="Cluster-wide median finality lag over the last 5 minutes." />}
            {p95 != null && <MetricCard label="Finality p95 (5m)" value={ms(p95)} help="Cluster-wide 95th percentile finality lag over the last 5 minutes." />}
          </div>
        </Panel>
      )}

      <Panel title="Infrastructure" actions={<><Badge size="small" className="whitespace-nowrap">Test cluster · live</Badge><TrilliumAttribution /></>}>
        <div className={STAT_GRID}>
          <MetricCard label="ASN" value={ag.asName ?? "—"} help="Autonomous system / network provider name." />
          <MetricCard label="Metro" value={ag.metro ?? "—"} help="Metro area where the validator is hosted." />
          <MetricCard label="Version" value={ag.version ?? "—"} help="Reported software version." />
          <MetricCard label="Client" value={ag.clientType != null ? getClientTypeName(ag.clientType) : "—"} help="Validator client type." />
          <MetricCard label="BAM" value={ag.isBam ? "Yes" : "No"} help="Whether the validator runs Jito BAM." />
        </div>
      </Panel>
    </>
  );
}
