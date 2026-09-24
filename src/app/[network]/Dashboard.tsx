"use client";

import BrandLoader from "@/components/BrandLoader";

import { useState } from "react";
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
  // Alpenglow rows already carry Trillium name/icon/version: the API merges
  // them server-side (fetchAlpenglowIdentities in solana.ts).
  const validatorsForTable = data?.validators ?? [];

  const currentNet = NETWORK_LIST.find((n) => n.key === network)!;
  const initialLoading = loading && !data;

  return (
    <main className={`max-w-[1400px] mx-auto px-4 py-8 sm:py-12 relative z-10${initialLoading ? " page-initial-loading" : ""}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="page-title">
            <span>Solana validators</span>
          </h1>
          <p className="text-muted text-sm mt-1">
            Performance, participation and the people securing the network.
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          {data && <a href="#validator-directory" className="site-outline-button">Find a validator</a>}
          {data && (
            <span className="text-xs text-muted">
              Updated {new Date(data.timestamp).toLocaleTimeString()}
            </span>
          )}
          {data?.isStale && (
            <span className="text-[11px] px-2 py-1 rounded border bg-yellow-500/10 border-yellow-500/30 text-yellow-700">
              Cached — RPC unreachable
            </span>
          )}
          <button
            onClick={refetch}
            disabled={loading}
            className="px-4 py-2 text-sm bg-surface border border-line rounded-lg text-ink hover:text-brand hover:border-brand/50 transition-colors disabled:opacity-50"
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

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6">
          <p className="text-red-700 text-sm">
            Failed to load data: {error}
          </p>
          <button
            onClick={refetch}
            className="text-red-700 text-xs underline mt-1"
          >
            Try again
          </button>
        </div>
      )}

      {/* Initial loading */}
      {initialLoading && <BrandLoader label={`Loading validator data from Solana ${currentNet.label}…`} />}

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
            <div className="bg-surface rounded-xl border border-line/50 p-4 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-0.5 h-4 bg-orange-500 rounded-full flex-shrink-0" />
                <div className="text-ink text-[10px] font-mono font-medium uppercase tracking-wider">
                  Alpenglow Cluster
                </div>
                <span className="text-[10px] font-mono text-muted bg-subtle/50 px-1.5 py-0.5 rounded">
                  {agLive.cluster.consensusType || "—"}
                </span>
                {agLive.stale && (
                  <span className="text-[11px] px-2 py-0.5 rounded border bg-yellow-500/10 border-yellow-500/30 text-yellow-700">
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
                <div className="bg-canvas rounded-lg px-3 py-2">
                  <div className="text-muted text-[11px] uppercase tracking-wider mb-0.5">Finality p50 (5m)</div>
                  <div className="text-sm font-semibold text-ink">
                    {agLive.cluster.finalityP50Ms5m != null ? `${agLive.cluster.finalityP50Ms5m.toFixed(0)} ms` : "—"}
                  </div>
                </div>
                <div className="bg-canvas rounded-lg px-3 py-2">
                  <div className="text-muted text-[11px] uppercase tracking-wider mb-0.5">Finality p95 (5m)</div>
                  <div className="text-sm font-semibold text-ink">
                    {agLive.cluster.finalityP95Ms5m != null ? `${agLive.cluster.finalityP95Ms5m.toFixed(0)} ms` : "—"}
                  </div>
                </div>
                <div className="bg-canvas rounded-lg px-3 py-2">
                  <div className="text-muted text-[11px] uppercase tracking-wider mb-0.5">Epoch Progress</div>
                  <div className="text-sm font-semibold text-brand">
                    {agLive.epoch?.pctComplete != null ? `${agLive.epoch.pctComplete.toFixed(1)}%` : "—"}
                  </div>
                </div>
                <div className="bg-canvas rounded-lg px-3 py-2">
                  <div className="text-muted text-[11px] uppercase tracking-wider mb-0.5">Recent TPS</div>
                  <div className="text-sm font-semibold text-ink">
                    {agLive.epoch?.recentTps != null ? agLive.epoch.recentTps.toLocaleString() : "—"}
                  </div>
                </div>
                <div className="bg-canvas rounded-lg px-3 py-2">
                  <div className="text-muted text-[11px] uppercase tracking-wider mb-0.5">Anomalies</div>
                  <div className={`text-sm font-semibold ${agLive.anomalies.length > 0 ? "text-yellow-700" : "text-ink"}`}>
                    {agLive.anomalies.length}
                  </div>
                </div>
              </div>
              {agLive.anomalies.length > 0 && (
                <div className="mt-3 space-y-1">
                  {agLive.anomalies.slice(0, 3).map((a) => (
                    <div key={a.id} className="flex items-center gap-2 text-[10px] font-mono">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] uppercase ${
                          a.severity === "critical" || a.severity === "high"
                            ? "bg-red-500/10 text-red-700"
                            : a.severity === "medium" || a.severity === "warning"
                              ? "bg-yellow-500/10 text-yellow-700"
                              : "bg-subtle/50 text-ink"
                        }`}
                      >
                        {a.severity || "info"}
                      </span>
                      <span className="text-ink truncate">{a.message}</span>
                      {a.leaderName && <span className="text-muted flex-shrink-0">· {a.leaderName}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div id="validator-directory" className="validator-directory-anchor"><ValidatorTable
            validators={validatorsForTable}
            networkStats={data.networkStats}
            epochInfo={data.epochInfo}
          /></div>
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
      <footer className="mt-12 pb-6 border-t border-line pt-6">
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-muted">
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
          <span className="text-[11px] text-muted font-mono">
            powered by <a href="https://noders.team" target="_blank" rel="noopener noreferrer" className="text-ink hover:text-ink transition-colors">NODERS LLC</a>
          </span>
        </div>
      </footer>
    </main>
  );
}
