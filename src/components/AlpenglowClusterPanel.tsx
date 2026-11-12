import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";
import { StatusChip, type StatusTone } from "@/components/ui/ui-kit/components/status-chip";
import type { AlpenglowLiveData } from "@/lib/types";

function severityTone(severity: string): StatusTone {
  if (severity === "critical" || severity === "high") return "error";
  if (severity === "medium" || severity === "warning") return "warning";
  return "neutral";
}

/** The live cluster panel of the separate Alpenglow test cluster. It shows only with cluster data. */
export default function AlpenglowClusterPanel({ agLive }: { agLive: AlpenglowLiveData }) {
  const { cluster, epoch, anomalies } = agLive;
  if (!cluster) return null;
  return (
    <Panel
      title="Alpenglow test cluster"
      actions={
        <>
          <Badge>{cluster.consensusType || "—"}</Badge>
          {agLive.stale && <Badge tone="warning">live data delayed</Badge>}
          <a href="https://trillium.so" target="_blank" rel="noopener noreferrer" className="flex-shrink-0 opacity-50 transition-opacity hover:opacity-80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://trillium.so/images/fueled-by-trillium.png" alt="Fueled by Trillium" className="h-3.5" />
          </a>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Finality p50 (5m)" value={cluster.finalityP50Ms5m != null ? `${cluster.finalityP50Ms5m.toFixed(0)} ms` : "—"} />
        <StatCard label="Finality p95 (5m)" value={cluster.finalityP95Ms5m != null ? `${cluster.finalityP95Ms5m.toFixed(0)} ms` : "—"} />
        <StatCard label="Epoch Progress" value={epoch?.pctComplete != null ? `${epoch.pctComplete.toFixed(1)}%` : "—"} />
        <StatCard label="Recent TPS" value={epoch?.recentTps != null ? epoch.recentTps.toLocaleString() : "—"} />
        <StatCard label="Anomalies" value={<span className={anomalies.length > 0 ? "text-status-warning" : undefined}>{anomalies.length}</span>} />
      </div>
      {anomalies.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {anomalies.slice(0, 3).map(anomaly => (
            <li key={anomaly.id} className="flex items-center gap-2 caption">
              <StatusChip tone={severityTone(anomaly.severity)} label={anomaly.severity || "info"} size="small" className="uppercase" />
              <span className="truncate text-foreground">{anomaly.message}</span>
              {anomaly.leaderName && <span className="flex-shrink-0 text-subtle-foreground">· {anomaly.leaderName}</span>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
