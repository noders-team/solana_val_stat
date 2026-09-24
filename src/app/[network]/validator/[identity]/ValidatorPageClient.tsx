"use client";

import BrandLoader from "@/components/BrandLoader";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useNetwork } from "@/context/NetworkContext";
import ValidatorDetail from "@/components/ValidatorDetail";
import { useTrillium } from "@/hooks/useTrillium";
import { useAlpenglowLive } from "@/hooks/useAlpenglowLive";
import type { SingleValidatorResponse } from "@/lib/types";
import { NETWORKS } from "@/lib/networks";

const REFRESH_INTERVAL = 60_000;

export default function ValidatorPageClient({ identity }: { identity: string }) {
  const { network } = useNetwork();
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

  return (
    <main className={`site-page validator-profile-page${loading && !data ? " page-initial-loading" : ""}`}>
      {/* Header */}
      <div className="profile-page-toolbar">
        <div className="profile-page-context">
          <Link
            href={`/${network}`}
            className="profile-back-link"
          >
            &larr; Dashboard
          </Link>
          <h1 className="profile-page-label">
            <span>Validator profile</span>
          </h1>
        </div>
        <div className="profile-page-actions">
          {data && NETWORKS[network].supportsPools && (
            <Link className="site-outline-button" href={`/${network}/pools?vote=${encodeURIComponent(data.validator.votePubkey)}`}>
              Check stake pools
            </Link>
          )}
          {data && (
            <span className="text-xs text-muted">
              Updated {new Date(data.timestamp).toLocaleTimeString()}
            </span>
          )}
          {data?.isStale && (
            <span className="text-[11px] px-2 py-1 rounded border bg-yellow-500/10 border-yellow-500/30 text-yellow-700">
              Cached data
            </span>
          )}
          <button
            onClick={() => { setLoading(true); fetchData(); }}
            disabled={loading}
            className="site-outline-button"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6">
          <p className="text-red-700 text-sm">{error}</p>
          <Link href={`/${network}`} className="text-red-700 text-xs underline mt-1 inline-block">
            Back to dashboard
          </Link>
        </div>
      )}

      {/* Initial loading */}
      {loading && !data && <BrandLoader />}

      {/* Content */}
      {data && (
        <div className="profile-surface"
        >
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
          />
        </div>
      )}

      {/* Footer */}
      <footer className="mt-12 pb-6 border-t border-line pt-6">
        <div className="flex items-center gap-2">
          <img
            src="https://github.com/noders-team/brand-kit/blob/main/logo/noders_logo_256.png?raw=true"
            alt="NODERS"
            className="w-6 h-6 rounded"
          />
          <span className="text-[11px] text-muted font-mono">
            powered by <a href="https://noders.team" target="_blank" rel="noopener noreferrer" className="text-ink hover:text-ink transition-colors">NODERS LLC</a>
          </span>
        </div>
      </footer>
    </main>
  );
}
