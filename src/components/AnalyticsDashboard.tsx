"use client";

import { useMemo, useState } from "react";
import type { ValidatorData, NetworkStats } from "@/lib/types";

interface Props {
  validators: ValidatorData[];
  networkStats: NetworkStats;
}

const CHART_COLORS = [
  "#14f195", "#11c478", "#0e9a5f", "#2dd4a0", "#0b7a4b",
  "#3ecf9a", "#17a56a", "#49d9a5", "#1fbf80", "#0d8c55",
  "#5ae0b2", "#24b075", "#66e5ba", "#30c88a", "#12a063",
  "#72eac2", "#3bd195", "#7eeeca", "#45d89e", "#1db578",
];

function BarChart({ items, maxValue }: {
  items: { label: string; value: number; color: string; sub?: string }[];
  maxValue: number;
}) {
  return (
    <div className="space-y-1">
      {items.map((item, i) => (
        <div key={item.label} className="analytics-row rounded px-2 py-1.5 -mx-2">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <div className="flex items-center gap-1.5 truncate max-w-[220px]">
              <span className="text-gray-600 font-mono text-[10px] w-4 text-right flex-shrink-0">
                #{i + 1}
              </span>
              <span className="text-gray-300 truncate">{item.label}</span>
            </div>
            <span className="text-gray-500 font-mono ml-2 flex-shrink-0 text-[10px]">
              {item.sub || item.value.toLocaleString()}
            </span>
          </div>
          <div className="w-full h-1.5 bg-gray-800/40 rounded-sm overflow-hidden analytics-bar-track">
            <div
              className="analytics-bar h-full rounded-sm transition-all duration-500"
              style={{
                width: `${maxValue > 0 ? Math.max((item.value / maxValue) * 100, 1) : 0}%`,
                backgroundColor: item.color,
                opacity: 0.55,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-4 flex items-start gap-2.5">
      <div className="w-0.5 h-8 bg-[#14f195] rounded-full flex-shrink-0 mt-0.5" />
      <div>
        <h3 className="text-gray-200 text-[11px] font-mono font-medium uppercase tracking-wider">
          {title}
        </h3>
        {sub && <p className="text-gray-600 text-[10px] font-mono mt-1">{sub}</p>}
      </div>
    </div>
  );
}

// --- Stake Distribution ---
function StakeDistribution({ validators }: { validators: ValidatorData[] }) {
  const data = useMemo(() => {
    const sorted = [...validators]
      .filter((v) => !v.delinquent)
      .sort((a, b) => b.activatedStake - a.activatedStake);

    const top20 = sorted.slice(0, 20);
    const rest = sorted.slice(20);
    const restStake = rest.reduce((sum, v) => sum + v.stakePercent, 0);

    const items = top20.map((v, i) => ({
      label: v.name || `${v.votePubkey.slice(0, 8)}...`,
      value: v.stakePercent,
      color: CHART_COLORS[i % CHART_COLORS.length],
      sub: `${v.stakePercent.toFixed(2)}%`,
    }));

    if (rest.length > 0) {
      items.push({
        label: `Others (${rest.length})`,
        value: restStake,
        color: "#374151",
        sub: `${restStake.toFixed(2)}%`,
      });
    }

    return items;
  }, [validators]);

  const maxValue = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 0;

  return (
    <div className="bg-[#1a1f2e] rounded-xl p-5 border border-gray-800 card-glow">
      <SectionHeader
        title="Stake Distribution"
        sub="Top 20 validators by stake share"
      />
      <BarChart items={data} maxValue={maxValue} />
    </div>
  );
}

// --- Data Center Distribution ---
function DataCenterDistribution({ validators }: { validators: ValidatorData[] }) {
  const data = useMemo(() => {
    const dcMap = new Map<string, { count: number; stakePercent: number }>();

    for (const v of validators.filter((v) => !v.delinquent)) {
      if (!v.dataCenterKey) {
        const existing = dcMap.get("Unknown") || { count: 0, stakePercent: 0 };
        dcMap.set("Unknown", {
          count: existing.count + 1,
          stakePercent: existing.stakePercent + v.stakePercent,
        });
        continue;
      }

      // Extract country and city from "ASN-Country-City" format
      const parts = v.dataCenterKey.split("-");
      const location = parts.length >= 2 ? parts.slice(1).join("-") : v.dataCenterKey;

      const existing = dcMap.get(location) || { count: 0, stakePercent: 0 };
      dcMap.set(location, {
        count: existing.count + 1,
        stakePercent: existing.stakePercent + v.stakePercent,
      });
    }

    return [...dcMap.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 15)
      .map(([location, data], i) => ({
        label: location,
        value: data.count,
        color: CHART_COLORS[i % CHART_COLORS.length],
        sub: `${data.count} (${data.stakePercent.toFixed(1)}% stake)`,
      }));
  }, [validators]);

  const maxValue = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 0;

  return (
    <div className="bg-[#1a1f2e] rounded-xl p-5 border border-gray-800 card-glow">
      <SectionHeader
        title="Data Center Distribution"
        sub="Validator locations by count and stake"
      />
      {data.length > 0 ? (
        <BarChart items={data} maxValue={maxValue} />
      ) : (
        <p className="text-gray-500 text-sm">No data center information available</p>
      )}
    </div>
  );
}

// --- Version Distribution ---
function VersionDistribution({ networkStats }: { networkStats: NetworkStats }) {
  const data = useMemo(() => {
    return Object.entries(networkStats.versionDistribution)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([version, count], i) => ({
        label: version === "unknown" ? "Unknown" : `v${version}`,
        value: count,
        color: networkStats.latestVersions.includes(version)
          ? "#14f195"
          : version === "unknown"
            ? "#374151"
            : CHART_COLORS[(i + 2) % CHART_COLORS.length],
        sub: `${count} (${(networkStats.totalValidators > 0 ? (count / networkStats.totalValidators) * 100 : 0).toFixed(1)}%)`,
      }));
  }, [networkStats]);

  const maxValue = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 0;

  return (
    <div className="bg-[#1a1f2e] rounded-xl p-5 border border-gray-800 card-glow">
      <SectionHeader
        title="Software Version Distribution"
        sub={networkStats.latestVersions.length > 0 ? `Latest: ${networkStats.latestVersions.map(v => `v${v}`).join(", ")}` : undefined}
      />
      <BarChart items={data} maxValue={maxValue} />
    </div>
  );
}

// --- Commission Distribution ---
function CommissionDistribution({ validators }: { validators: ValidatorData[] }) {
  const data = useMemo(() => {
    const active = validators.filter((v) => !v.delinquent);
    const buckets: { label: string; min: number; max: number; color: string }[] = [
      { label: "0%", min: 0, max: 0, color: "#14f195" },
      { label: "1-5%", min: 1, max: 5, color: "#0e9a5f" },
      { label: "6-10%", min: 6, max: 10, color: "#4b5563" },
      { label: "11-20%", min: 11, max: 20, color: "#6b7280" },
      { label: "21-50%", min: 21, max: 50, color: "#9ca3af" },
      { label: "51-100%", min: 51, max: 100, color: "#374151" },
    ];

    return buckets.map((bucket) => {
      const count = active.filter(
        (v) => v.commission >= bucket.min && v.commission <= bucket.max
      ).length;
      return {
        label: bucket.label,
        value: count,
        color: bucket.color,
        sub: `${count} (${active.length > 0 ? ((count / active.length) * 100).toFixed(1) : 0}%)`,
      };
    }).filter((b) => b.value > 0);
  }, [validators]);

  const maxValue = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 0;

  return (
    <div className="bg-[#1a1f2e] rounded-xl p-5 border border-gray-800 card-glow">
      <SectionHeader
        title="Commission Distribution"
        sub="Active validators grouped by commission rate"
      />
      <BarChart items={data} maxValue={maxValue} />
    </div>
  );
}

export default function AnalyticsDashboard({ validators, networkStats }: Props) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="mb-6">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-3 bg-[#141824] border border-gray-800 rounded-lg px-4 py-3 hover:border-[#14f195]/20 hover:bg-[#141824]/80 transition-all group"
      >
        <div className="w-0.5 h-5 bg-[#14f195] rounded-full flex-shrink-0" />
        <span className={`text-[10px] text-gray-500 transition-transform duration-200 ${isExpanded ? "rotate-90" : ""}`}>
          &#x25B6;
        </span>
        <span className="text-[11px] font-mono text-gray-300 uppercase tracking-wider group-hover:text-white transition-colors">
          Network Analytics
        </span>
        <span className="ml-auto text-[9px] font-mono text-gray-600 bg-gray-800/50 px-2 py-0.5 rounded">
          4 charts
        </span>
      </button>

      {isExpanded && (
        <div className="border-t border-[#14f195]/10 pt-4 mt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
            <StakeDistribution validators={validators} />
            <DataCenterDistribution validators={validators} />
            <VersionDistribution networkStats={networkStats} />
            <CommissionDistribution validators={validators} />
          </div>
        </div>
      )}
    </div>
  );
}
