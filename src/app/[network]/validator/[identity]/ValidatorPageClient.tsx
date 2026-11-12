"use client";

import { softNavigate } from "@/lib/soft-nav";
import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useNetwork } from "@/context/NetworkContext";
import ValidatorDetail from "@/components/ValidatorDetail";
import { validatorDisplayName } from "@/components/validator-detail/IdentitySection";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Button } from "@/components/ui/ui-kit/components/button";
import { ErrorState } from "@/components/ui/ui-kit/components/feedback-state";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { useTrillium } from "@/hooks/useTrillium";
import { useAlpenglowLive } from "@/hooks/useAlpenglowLive";
import type { SingleValidatorResponse } from "@/lib/types";
import { NETWORKS } from "@/lib/networks";
import { reportedAlpenglowFields } from "@/lib/display-metrics";
import { formatUpdatedTime } from "@/lib/ui-format";
import { validatorsHref } from "@/lib/validators-search";
import Loading from "./loading";

const REFRESH_INTERVAL = 60_000;

export default function ValidatorPageClient({ identity }: { identity: string }) {
  const { network } = useNetwork();
  const router = useRouter();
  const [data, setData] = useState<SingleValidatorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Trillium data — mainnet only
  const trilliumIdentity =
    NETWORKS[network].supportsTrillium && data?.validator.nodePubkey
      ? data.validator.nodePubkey
      : null;
  const { data: trilliumData, loading: trilliumLoading } = useTrillium(trilliumIdentity);

  // Alpenglow live data — alpenglow only
  const { data: agLive } = useAlpenglowLive(NETWORKS[network].alpenglowLive);
  const agReported = useMemo(() => reportedAlpenglowFields(agLive?.validators ?? []), [agLive]);
  const agValidator =
    agLive?.validators.find(
      (v) => v.identityPubkey === data?.validator.nodePubkey,
    ) ?? undefined;

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/validator/${identity}?network=${network}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError("Validator not found");
        } else {
          setError("Failed to load validator data");
        }
        return;
      }
      const json: SingleValidatorResponse = await res.json();
      setData(json);
      setError(null);
    } catch {
      setError("Failed to load validator data");
    } finally {
      setLoading(false);
    }
  }, [identity, network]);

  useEffect(() => {
    setLoading(true);
    fetchData();
    const interval = setInterval(fetchData, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading && !data && !error) return <Loading />;

  const validatorsPage = validatorsHref(network);
  const backToValidators = (
    <Button asChild variant="tertiary">
      <Link href={validatorsPage}>Back to validators</Link>
    </Button>
  );

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      <PageHeader
        title={data ? validatorDisplayName(data.validator) : "Validator profile"}
        backHref={validatorsPage}
        backLabel="Validators"
        onBack={softNavigate(router, validatorsPage)}
        actions={
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            {data && NETWORKS[network].supportsPools && (
              <Button asChild variant="secondary">
                <Link href={`/${network}/pools?vote=${encodeURIComponent(data.validator.votePubkey)}`}>Check stake pools</Link>
              </Button>
            )}
            {data && <span className="caption text-subtle-foreground">Updated {formatUpdatedTime(data.timestamp)}</span>}
            {data?.isStale && <Badge tone="warning">Cached data</Badge>}
            <Button variant="tertiary" onClick={() => { setLoading(true); fetchData(); }} loading={loading}>
              Refresh
            </Button>
          </div>
        }
      />

      {/* Without data the error is the page. A failed refresh keeps the data and shows the error above it. */}
      {error && !data && <ErrorState title={error} action={backToValidators} />}
      {error && data && (
        <Alert tone="error">
          <div className="flex flex-wrap items-center gap-2">
            <span>{error}</span>
            {backToValidators}
          </div>
        </Alert>
      )}

      {data && (
        <ValidatorDetail
          validator={data.validator}
          networkStats={data.networkStats}
          epochInfo={data.epochInfo}
          serverEpochHistory={data.epochHistory}
          trilliumData={trilliumData}
          trilliumLoading={trilliumLoading}
          voteAccountBalance={data.voteAccountBalance}
          identityBalance={data.identityBalance}
          alpenglowLive={agValidator}
          alpenglowCluster={agLive?.cluster ?? undefined}
          alpenglowReported={agReported}
          renderName={null}
        />
      )}
    </div>
  );
}
