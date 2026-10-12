"use client";

import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Button } from "@/components/ui/ui-kit/components/button";
import { NETWORKS, type Network } from "@/lib/networks";
import type { ValidatorsResponse } from "@/lib/types";
import { formatUpdatedTime } from "@/lib/ui-format";

/** The page actions of the dashboard and the validators page: the update time, the cache warning, and Refresh. */
export function DataStatus({ data, loading, onRefresh }: { data: ValidatorsResponse | null; loading: boolean; onRefresh: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-4">
      {data && <span className="caption text-subtle-foreground">Updated {formatUpdatedTime(data.timestamp)}</span>}
      {data?.isStale && <Badge tone="warning">Cached — RPC unreachable</Badge>}
      <Button variant="tertiary" onClick={onRefresh} loading={loading}>Refresh</Button>
    </div>
  );
}

/** The data source line at the end of the dashboard and the validators page. */
export function DataSource({ network }: { network: Network }) {
  const config = NETWORKS[network];
  return (
    <div className="flex flex-wrap justify-between gap-2 caption text-subtle-foreground">
      <span>Data source: Solana {config.label} RPC ({new URL(config.rpcUrl).host})</span>
      <span>Auto-refresh every 60s</span>
    </div>
  );
}
