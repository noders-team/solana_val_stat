"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useValidators } from "@/hooks/useValidators";
import { useEpochHistory } from "@/hooks/useEpochHistory";
import { useAlpenglowLive } from "@/hooks/useAlpenglowLive";
import { useNetwork } from "@/context/NetworkContext";
import NetworkStatsBar from "@/components/NetworkStatsBar";
import ValidatorTable from "@/components/ValidatorTable";
import ValidatorModal from "@/components/ValidatorModal";
import AnalyticsDashboard from "@/components/AnalyticsDashboard";
import ConnectWalletButton from "@/components/ConnectWalletButton";
import type { ValidatorData } from "@/lib/types";
import { NETWORK_LIST, NETWORKS } from "@/lib/networks";

export default function Dashboard() {
  const { network } = useNetwork();
  const { data, loading, error, refetch } = useValidators(network);
  const [headerValidator, setHeaderValidator] = useState<ValidatorData | null>(null);

  // Track epoch history in localStorage
  useEpochHistory(data);

  // Alpenglow live data — alpenglow only
  const { data: agLive } = useAlpenglowLive(NETWORKS[network].alpenglowLive);
  const agByPubkey = new Map(
    agLive?.validators.map((vl) => [vl.identityPubkey, vl]) ?? [],
  );

  // Enrich table rows with live name/icon when the validator's own fields are missing.
  const validatorsForTable =
    network === "alpenglow" && agLive && data
      ? data.validators.map((v) => {
          const live = agByPubkey.get(v.nodePubkey);
          return live && (!v.name || !v.avatarUrl)
            ? { ...v, name: v.name ?? live.name, avatarUrl: v.avatarUrl ?? live.iconUrl }
            : v;
        })
      : (data?.validators ?? []);

  const currentNet = NETWORK_LIST.find((n) => n.key === network)!;

  return (
    <main className="max-w-[1400px] mx-auto px-4 py-6 relative z-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Image src="/solana-logo.png" alt="Solana" width={32} height={32} />
            <span className="gradient-text-animated">Solana Validators</span>
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Real-time validator statistics
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          {data && (
            <span className="text-xs text-gray-600">
              Updated {new Date(data.timestamp).toLocaleTimeString()}
            </span>
          )}
          {data?.isStale && (
            <span className="text-[9px] px-2 py-1 rounded border bg-yellow-500/10 border-yellow-500/30 text-yellow-400">
              Cached — RPC unreachable
            </span>
          )}
          <button
            onClick={refetch}
            disabled={loading}
            className="px-4 py-2 text-sm bg-[#1a1f2e] border border-gray-700 rounded-lg text-gray-400 hover:text-[#14f195] hover:border-[#14f195]/50 transition-colors disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
          <ConnectWalletButton
            validators={data?.validators}
            onSelectValidator={(votePubkey) => {
              const v = data?.validators.find((val) => val.votePubkey === votePubkey);
              if (v) setHeaderValidator(v);
            }}
          />
        </div>
      </div>

      {/* Network Tabs */}
      <div className="flex items-center gap-1 mb-6 bg-[#141824] rounded-xl p-1 w-fit">
        {NETWORK_LIST.map((net) => (
          <Link
            key={net.key}
            href={`/${net.key}`}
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
          </Link>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6">
          <p className="text-red-400 text-sm">
            Failed to load data: {error}
          </p>
          <button
            onClick={refetch}
            className="text-red-300 text-xs underline mt-1"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loading — Skeleton */}
      {loading && !data && (
        <div className="space-y-6">
          {/* Skeleton stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-24" />
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-24" />
            ))}
          </div>
          {/* Skeleton table rows */}
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton-text w-full" style={{ height: 44, borderRadius: 8, animationDelay: `${i * 80}ms` }} />
            ))}
          </div>
          <p className="text-gray-500 text-sm text-center pt-2">
            Loading validator data from Solana {currentNet.label}...
          </p>
        </div>
      )}

      {/* Content */}
      {data && (
        <>
          <NetworkStatsBar
            stats={data.networkStats}
            epochInfo={data.epochInfo}
          />
          <AnalyticsDashboard
            validators={data.validators}
            networkStats={data.networkStats}
          />

          {/* Alpenglow live cluster panel */}
          {network === "alpenglow" && agLive && agLive.cluster && (
            <div className="bg-[#1a1f2e] rounded-xl border border-gray-700/50 p-4 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-0.5 h-4 bg-orange-500 rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Alpenglow Cluster
                </div>
                <span className="text-[8px] font-mono text-gray-600 bg-gray-800/50 px-1.5 py-0.5 rounded">
                  {agLive.cluster.consensusType || "—"}
                </span>
                {agLive.stale && (
                  <span className="text-[9px] px-2 py-0.5 rounded border bg-yellow-500/10 border-yellow-500/30 text-yellow-400">
                    live data delayed
                  </span>
                )}
                <a
                  href="https://trillium.so"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto flex-shrink-0 opacity-50 hover:opacity-80 transition-opacity"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://trillium.so/images/fueled-by-trillium.png"
                    alt="Fueled by Trillium"
                    className="h-3.5"
                  />
                </a>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                  <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">Finality p50 (5m)</div>
                  <div className="text-sm font-semibold text-white">
                    {agLive.cluster.finalityP50Ms5m != null ? `${agLive.cluster.finalityP50Ms5m.toFixed(0)} ms` : "—"}
                  </div>
                </div>
                <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                  <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">Finality p95 (5m)</div>
                  <div className="text-sm font-semibold text-white">
                    {agLive.cluster.finalityP95Ms5m != null ? `${agLive.cluster.finalityP95Ms5m.toFixed(0)} ms` : "—"}
                  </div>
                </div>
                <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                  <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">Epoch Progress</div>
                  <div className="text-sm font-semibold text-[#14f195]">
                    {agLive.epoch?.pctComplete != null ? `${agLive.epoch.pctComplete.toFixed(1)}%` : "—"}
                  </div>
                </div>
                <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                  <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">Recent TPS</div>
                  <div className="text-sm font-semibold text-white">
                    {agLive.epoch?.recentTps != null ? agLive.epoch.recentTps.toLocaleString() : "—"}
                  </div>
                </div>
                <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                  <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">Anomalies</div>
                  <div className={`text-sm font-semibold ${agLive.anomalies.length > 0 ? "text-yellow-400" : "text-white"}`}>
                    {agLive.anomalies.length}
                  </div>
                </div>
              </div>
              {agLive.anomalies.length > 0 && (
                <div className="mt-3 space-y-1">
                  {agLive.anomalies.slice(0, 3).map((a) => (
                    <div key={a.id} className="flex items-center gap-2 text-[10px] font-mono">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[8px] uppercase ${
                          a.severity === "critical" || a.severity === "high"
                            ? "bg-red-500/10 text-red-400"
                            : a.severity === "medium" || a.severity === "warning"
                              ? "bg-yellow-500/10 text-yellow-400"
                              : "bg-gray-700/50 text-gray-400"
                        }`}
                      >
                        {a.severity || "info"}
                      </span>
                      <span className="text-gray-300 truncate">{a.message}</span>
                      {a.leaderName && <span className="text-gray-600 flex-shrink-0">· {a.leaderName}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <ValidatorTable
            validators={validatorsForTable}
            networkStats={data.networkStats}
            epochInfo={data.epochInfo}
          />
        </>
      )}

      {/* Validator modal opened from wallet panel */}
      {headerValidator && data && (
        <ValidatorModal
          validator={headerValidator}
          networkStats={data.networkStats}
          epochInfo={data.epochInfo}
          onClose={() => setHeaderValidator(null)}
        />
      )}

      {/* Footer */}
      <footer className="mt-12 pb-6 border-t border-gray-800 pt-6">
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-gray-600">
          <span>
            Data source: Solana {currentNet.label} RPC ({new URL(currentNet.rpcUrl).host})
          </span>
          <span>Auto-refresh every 60s</span>
        </div>
        <div className="flex items-center gap-2 mt-4">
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
