"use client";

import { useSearchParams } from "next/navigation";
import ValidatorTable from "@/components/ValidatorTable";
import { DataSource, DataStatus } from "@/components/DataStatus";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Button } from "@/components/ui/ui-kit/components/button";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { useNetwork } from "@/context/NetworkContext";
import { useEpochHistory } from "@/hooks/useEpochHistory";
import { useValidators } from "@/hooks/useValidators";

/** Reads the search of the URL: the dashboard search opens /{network}/validators?q=… */
export function ValidatorsSearchPage() {
  const query = useSearchParams()?.get("q") ?? "";
  return <ValidatorsPage initialSearch={query} />;
}

/** The full validator table with its search and filters. */
export function ValidatorsPage({ initialSearch }: { initialSearch: string }) {
  const { network } = useNetwork();
  const { data, loading, error, refetch } = useValidators(network);
  useEpochHistory(data);
  const initialLoading = loading && !data;

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      <PageHeader
        title="Solana validators"
        description="Performance, participation and the people securing the network."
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

      {/* The network and the search key the table: a new network or a new search starts new filters. */}
      {(initialLoading || data) && (
        <div key={`${network}:${initialSearch}`} id="validator-directory" className="scroll-mt-16 lg:scroll-mt-14">
          <ValidatorTable
            validators={data?.validators ?? []}
            networkStats={data?.networkStats}
            epochInfo={data?.epochInfo}
            loading={initialLoading}
            initialSearch={initialSearch}
          />
        </div>
      )}

      {data && <DataSource network={network} />}
    </div>
  );
}
