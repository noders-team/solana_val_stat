"use client";

import { useValidators } from "@/hooks/useValidators";
import { useEpochHistory } from "@/hooks/useEpochHistory";
import { useAlpenglowLive } from "@/hooks/useAlpenglowLive";
import { useNetwork } from "@/context/NetworkContext";
import DashboardIntro from "@/components/DashboardIntro";
import NetworkStatsBar from "@/components/NetworkStatsBar";
import ValidatorTable from "@/components/ValidatorTable";
import AnalyticsDashboard from "@/components/AnalyticsDashboard";
import AlpenglowClusterPanel from "@/components/AlpenglowClusterPanel";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Button } from "@/components/ui/ui-kit/components/button";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { NETWORK_LIST, NETWORKS } from "@/lib/networks";
import { formatUpdatedTime } from "@/lib/ui-format";

export default function Dashboard() {
  const { network } = useNetwork();
  const { data, loading, error, refetch } = useValidators(network);

  // Track epoch history in localStorage
  useEpochHistory(data);

  // Alpenglow live data — alpenglow only
  const { data: agLive } = useAlpenglowLive(NETWORKS[network].alpenglowLive);
  // Alpenglow rows already carry Trillium name/icon/version: the API merges
  // them server-side (fetchAlpenglowIdentities in solana.ts).
  const validatorsForTable = data?.validators ?? [];

  const currentNet = NETWORK_LIST.find((n) => n.key === network)!;
  const initialLoading = loading && !data;

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      {/* The opening introduction has the page h1, so the page title is an h2. */}
      <DashboardIntro />

      <PageHeader
        headingLevel={2}
        title="Solana validators"
        description="Performance, participation and the people securing the network."
        className="pb-4 md:pb-4"
        actions={
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            {data && <Button asChild variant="secondary"><a href="#validator-directory">Find a validator</a></Button>}
            {data && <span className="caption text-subtle-foreground">Updated {formatUpdatedTime(data.timestamp)}</span>}
            {data?.isStale && <Badge tone="warning">Cached — RPC unreachable</Badge>}
            <Button variant="tertiary" onClick={refetch} loading={loading}>Refresh</Button>
          </div>
        }
      />

      {error && (
        <Alert tone="error">
          <div className="flex flex-wrap items-center gap-2">
            <span>Failed to load data: {error}</span>
            <Button variant="tertiary" size="small" onClick={refetch}>Try again</Button>
          </div>
        </Alert>
      )}

      {initialLoading && <NetworkStatsBar loading />}

      {data && (
        <>
          <NetworkStatsBar stats={data.networkStats} epochInfo={data.epochInfo} />
          <AnalyticsDashboard validators={data.validators} networkStats={data.networkStats} />

          {network === "alpenglow" && agLive && agLive.cluster && <AlpenglowClusterPanel agLive={agLive} />}
        </>
      )}

      {/* 1 element for the first load and the data: the table keeps its search and filters when the data arrives.
          The network key starts a new table (new filters) on a network change. */}
      {(initialLoading || data) && (
        <div key={network} id="validator-directory" className="scroll-mt-16 lg:scroll-mt-14">
          <ValidatorTable
            validators={validatorsForTable}
            networkStats={data?.networkStats}
            epochInfo={data?.epochInfo}
            loading={initialLoading}
          />
        </div>
      )}

      {data && (
        <div className="flex flex-wrap justify-between gap-2 caption text-subtle-foreground">
          <span>Data source: Solana {currentNet.label} RPC ({new URL(currentNet.rpcUrl).host})</span>
          <span>Auto-refresh every 60s</span>
        </div>
      )}
    </div>
  );
}
