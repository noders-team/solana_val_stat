"use client";

import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { skipRateTone } from "@/lib/metric-tones";
import type { AlpenglowCluster, AlpenglowValidatorLive } from "@/lib/types";
import { MetricCard } from "./MetricsSection";
import { STAT_GRID } from "./surfaces";
import { TrilliumLogo } from "./TrilliumSections";

const sol = (value: number | null, digits = 4) => (value != null ? `${value.toFixed(digits)} SOL` : "—");
const ms = (value: number | null | undefined) => (value != null ? `${value.toFixed(0)} ms` : "—");

/** The 3 live Alpenglow panels of the page: revenue, performance and latency, and infrastructure. */
export default function AlpenglowSections({ live: ag, cluster }: { live: AlpenglowValidatorLive; cluster?: AlpenglowCluster | null }) {
  return (
    <>
      <Panel title="Revenue (live)" actions={<><Badge size="small" className="whitespace-nowrap">Alpenglow · 15m</Badge><TrilliumLogo /></>}>
        <div className={STAT_GRID}>
          <MetricCard label="Total Revenue" value={sol(ag.totalRev)} help="Total revenue earned over the last 15-minute window (Alpenglow live)." />
          <MetricCard label="Priority Fees" value={sol(ag.priorityFees)} help="Priority fees earned over the last 15-minute window." />
          <MetricCard label="Tip Deposits" value={sol(ag.tipDeposits)} help="Tip deposits received over the last 15-minute window." />
          <MetricCard label="Rev / Block" value={sol(ag.revPerBlock, 6)} help="Average revenue per block produced." />
        </div>
      </Panel>

      <Panel title="Performance & Latency" actions={<><Badge size="small" className="whitespace-nowrap">Alpenglow · live</Badge><TrilliumLogo /></>}>
        <div className={STAT_GRID}>
          <MetricCard label="Avg Latency" value={ms(ag.avgLatency)} help="Average vote latency in milliseconds (Alpenglow live)." />
          <MetricCard label="Avg Slot Time" value={ms(ag.avgSlotMs)} help="Average slot production time in milliseconds." />
          <MetricCard
            label="Skip Rate"
            value={ag.epochSkipRate != null ? `${ag.epochSkipRate.toFixed(2)}%` : "—"}
            tone={skipRateTone(ag.epochSkipRate)}
            help="Epoch skip rate over the live window."
          />
          <MetricCard label="Blocks" value={ag.blocks != null ? ag.blocks.toLocaleString("en-US") : "—"} help="Blocks produced in the live window." />
          <MetricCard label="Votes Cast" value={ag.votesCast != null ? ag.votesCast.toLocaleString("en-US") : "—"} help="Votes cast in the live window." />
          <MetricCard label="Finality p50 (5m)" value={ms(cluster?.finalityP50Ms5m)} help="Cluster-wide median finality lag over the last 5 minutes." />
          <MetricCard label="Finality p95 (5m)" value={ms(cluster?.finalityP95Ms5m)} help="Cluster-wide 95th percentile finality lag over the last 5 minutes." />
        </div>
      </Panel>

      <Panel title="Infrastructure" actions={<><Badge size="small" className="whitespace-nowrap">Alpenglow · live</Badge><TrilliumLogo /></>}>
        <div className={STAT_GRID}>
          <MetricCard label="ASN" value={ag.asName ?? "—"} help="Autonomous system / network provider name." />
          <MetricCard label="Metro" value={ag.metro ?? "—"} help="Metro area where the validator is hosted." />
          <MetricCard label="Version" value={ag.version ?? "—"} help="Reported software version." />
          <MetricCard label="Client" value={ag.clientType ?? "—"} help="Validator client type." />
          <MetricCard label="BAM" value={ag.isBam ? "Yes" : "No"} help="Whether the validator runs Jito BAM." />
        </div>
      </Panel>
    </>
  );
}
