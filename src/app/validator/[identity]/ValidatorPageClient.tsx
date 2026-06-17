"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useNetwork } from "@/context/NetworkContext";
import ValidatorDetail from "@/components/ValidatorDetail";
import { useTrillium } from "@/hooks/useTrillium";
import { useAlpenglowLive } from "@/hooks/useAlpenglowLive";
import type { SingleValidatorResponse } from "@/lib/types";
import { NETWORK_LIST, NETWORKS } from "@/lib/networks";

const REFRESH_INTERVAL = 60_000;

export default function ValidatorPageClient({ identity }: { identity: string }) {
  const { network, setNetwork } = useNetwork();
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
    <main className="max-w-[1400px] mx-auto px-4 py-6 relative z-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/${network}`}
            className="text-gray-500 hover:text-white transition-colors text-sm flex items-center gap-1"
          >
            &larr; Dashboard
          </Link>
          <div className="w-px h-5 bg-gray-700" />
          <h1 className="text-xl font-bold text-white flex items-center gap-3">
            <Image src="/solana-logo.png" alt="Solana" width={28} height={28} />
            <span className="gradient-text-animated">Validator Details</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          {data && (
            <span className="text-xs text-gray-600">
              Updated {new Date(data.timestamp).toLocaleTimeString()}
            </span>
          )}
          {data?.isStale && (
            <span className="text-[9px] px-2 py-1 rounded border bg-yellow-500/10 border-yellow-500/30 text-yellow-400">
              Cached data
            </span>
          )}
          <button
            onClick={() => { setLoading(true); fetchData(); }}
            disabled={loading}
            className="px-4 py-2 text-sm bg-[#1a1f2e] border border-gray-700 rounded-lg text-gray-400 hover:text-[#14f195] hover:border-[#14f195]/50 transition-colors disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Network Tabs */}
      <div className="flex items-center gap-1 mb-6 bg-[#141824] rounded-xl p-1 w-fit">
        {NETWORK_LIST.map((net) => (
          <button
            key={net.key}
            onClick={() => setNetwork(net.key)}
            className={`px-3 sm:px-5 py-2 text-sm font-medium rounded-lg transition-all ${
              network === net.key
                ? "bg-[#1a1f2e] text-white shadow-md"
                : "text-gray-500 hover:text-gray-300"
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  network === net.key ? "bg-[#14f195] pulse-dot" : "bg-gray-600"
                }`}
              />
              {net.label}
            </span>
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6">
          <p className="text-red-400 text-sm">{error}</p>
          <Link href={`/${network}`} className="text-red-300 text-xs underline mt-1 inline-block">
            Back to dashboard
          </Link>
        </div>
      )}

      {/* Loading */}
      {loading && !data && (
        <div className="space-y-4">
          <div className="skeleton h-16 rounded-xl" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-20 rounded-lg" />
            ))}
          </div>
          <div className="skeleton h-32 rounded-lg" />
          <p className="text-gray-500 text-sm text-center pt-2">
            Loading validator data...
          </p>
        </div>
      )}

      {/* Content */}
      {data && (
        <div className="bg-[#1a1f2e] rounded-2xl border border-gray-700/50 shadow-2xl"
          style={{ boxShadow: "0 0 40px rgba(20, 241, 149, 0.08), 0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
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
      <footer className="mt-12 pb-6 border-t border-gray-800 pt-6">
        <div className="flex items-center gap-2">
          <img
            src="https://github.com/noders-team/brand-kit/blob/main/logo/noders_logo_256.png?raw=true"
            alt="NODERS"
            className="w-6 h-6 rounded"
          />
          <span className="text-[11px] text-gray-600 font-mono">
            powered by <a href="https://noders.team" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">NODERS LLC</a>
          </span>
        </div>
      </footer>
    </main>
  );
}
