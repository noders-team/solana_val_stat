"use client";

import { useValidators } from "@/hooks/useValidators";
import { useEpochHistory } from "@/hooks/useEpochHistory";
import { useAlpenglowLive } from "@/hooks/useAlpenglowLive";
import { useNetwork } from "@/context/NetworkContext";
import AlpenglowClusterPanel from "@/components/AlpenglowClusterPanel";
import DashboardHero from "@/components/DashboardHero";
import { DataSource, DataStatus } from "@/components/DataStatus";
import NetworkCharts from "@/components/NetworkCharts";
import NetworkMetrics from "@/components/NetworkMetrics";
import TopValidatorLists from "@/components/TopValidatorLists";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Button } from "@/components/ui/ui-kit/components/button";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { NETWORKS } from "@/lib/networks";

/** The network dashboard, as the super-app explorer dashboard: the hero, the metrics, the short lists, and the charts. */
export default function Dashboard() {
  const { network } = useNetwork();
  const { data, loading, error, refetch } = useValidators(network);

  // Track epoch history in localStorage
  useEpochHistory(data);

  // Alpenglow live data — alpenglow only
  const { data: agLive } = useAlpenglowLive(NETWORKS[network].alpenglowLive);

  const initialLoading = loading && !data;

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      {/* The opening introduction has the page h1, so the overview title is an h2. */}
      <DashboardHero />

      <PageHeader
        headingLevel={2}
        title="Network overview"
        description={network === "alpenglow" ? "Live data of the separate Alpenglow test cluster. Solana Mainnet and Testnet also run Alpenglow." : `Live data of the Solana ${NETWORKS[network].label} cluster.`}
        className="pb-4 md:pb-4"
        actions={<DataStatus data={data} loading={loading} onRefresh={refetch} />}
      />

      {error && (
        <Alert tone="error">
          <div className="flex flex-wrap items-center gap-2">
            <span>Failed to load data: {error}</span>
            <Button variant="tertiary" size="small" onClick={refetch}>Try again</Button>
          </div>
        </Alert>
      )}

      {(initialLoading || data) && <NetworkMetrics stats={data?.networkStats} epochInfo={data?.epochInfo} loading={initialLoading} />}

      {network === "alpenglow" && agLive && agLive.cluster && <AlpenglowClusterPanel agLive={agLive} />}

      {(initialLoading || data) && <TopValidatorLists network={network} validators={data?.validators ?? []} creditMode={data?.networkStats.creditMode} loading={initialLoading} />}

      {data && <NetworkCharts validators={data.validators} networkStats={data.networkStats} />}

      {data && <DataSource network={network} />}
    </div>
  );
}
