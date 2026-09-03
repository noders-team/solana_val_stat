"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import type { ValidatorData, SortParam, SortDirection, NetworkStats, EpochInfo } from "@/lib/types";
import ValidatorModal from "./ValidatorModal";

/**
 * Header cells get a solid background because the header is shifted over the
 * rows while the page scrolls (see useFollowingHeader). The box-shadow draws
 * the row's bottom border, which the shifted header would otherwise lose.
 */
const HEADER_TH = "bg-[#141824] px-2 sm:px-3 py-3 shadow-[0_1px_0_0_rgba(31,41,55,1)]";

/**
 * Keeps the <thead> visible while the page scrolls through the table.
 *
 * CSS `position: sticky` cannot be used here: the table lives in an
 * `overflow-x-auto` wrapper (needed below ~1240px, where the table is wider
 * than the page), and sticky attaches to that wrapper instead of the viewport.
 * Instead the header is translated down by however far the table's top has
 * scrolled past the viewport top, clamped so it never leaves the table.
 *
 * Preferred path: a CSS scroll-driven animation (`.thead-follow` in
 * globals.css) bound to the root scroller. The compositor moves the header in
 * lockstep with the scroll, so there is no lag. JS only measures the table's
 * document offset and height and publishes them as custom properties.
 *
 * Fallback (browsers without `animation-timeline`): a rAF-throttled scroll
 * listener sets the transform directly. It trails fast scrolling by a frame.
 */
function useFollowingHeader() {
  const theadRef = useRef<HTMLTableSectionElement>(null);
  useEffect(() => {
    const thead = theadRef.current;
    const table = thead?.parentElement;
    if (!thead || !table) return;
    const useScrollTimeline =
      typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()");
    return useScrollTimeline
      ? bindScrollTimelineHeader(thead, table)
      : bindScrollListenerHeader(thead, table);
  }, []);
  return theadRef;
}

/** Scroll-driven-animation path: publish geometry, let CSS do the motion. */
function bindScrollTimelineHeader(thead: HTMLElement, table: HTMLElement): () => void {
  const measure = () => {
    const rect = table.getBoundingClientRect();
    const top = Math.round(rect.top + window.scrollY);
    const maxShift = Math.max(Math.round(rect.height - thead.offsetHeight), 0);
    thead.style.setProperty("--follow-start", `${top}px`);
    // A zero-length range is degenerate; keep it at least 1px so the
    // animation stays well-defined (the shift itself is 0 then anyway).
    thead.style.setProperty("--follow-end", `${top + Math.max(maxShift, 1)}px`);
    thead.style.setProperty("--follow-shift", `${maxShift}px`);
  };
  thead.classList.add("thead-follow");
  const observer = new ResizeObserver(measure);
  // The table's document offset moves whenever anything above it resizes,
  // so watch the whole body, not just the table.
  observer.observe(document.body);
  observer.observe(table);
  window.addEventListener("resize", measure);
  measure();
  return () => {
    observer.disconnect();
    window.removeEventListener("resize", measure);
    thead.classList.remove("thead-follow");
    for (const name of ["--follow-start", "--follow-end", "--follow-shift"]) {
      thead.style.removeProperty(name);
    }
  };
}

/** Fallback path: move the header from a scroll listener. */
function bindScrollListenerHeader(thead: HTMLElement, table: HTMLElement): () => void {
  let frame = 0;
  const update = () => {
    frame = 0;
    const rect = table.getBoundingClientRect();
    const maxShift = Math.max(rect.height - thead.offsetHeight, 0);
    const shift = Math.min(Math.max(-rect.top, 0), maxShift);
    thead.style.transform = shift > 0 ? `translateY(${shift}px)` : "";
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  update();
  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    if (frame) cancelAnimationFrame(frame);
    thead.style.transform = "";
  };
}

interface Props {
  validators: ValidatorData[];
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
}

function formatStake(sol: number): string {
  if (sol >= 1_000_000) return `${(sol / 1_000_000).toFixed(2)}M`;
  if (sol >= 1_000) return `${(sol / 1_000).toFixed(1)}K`;
  return sol.toFixed(2);
}

function truncateKey(key: string): string {
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

function SkipRateBar({ rate }: { rate: number | null }) {
  if (rate === null)
    return <span className="text-gray-500 text-xs">N/A</span>;

  let color = "bg-green-500";
  if (rate > 10) color = "bg-yellow-500";
  if (rate > 30) color = "bg-red-500";

  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full`}
          style={{ width: `${Math.min(rate, 100)}%` }}
        />
      </div>
      <span className="text-xs">{rate.toFixed(1)}%</span>
    </div>
  );
}

function SortIcon({
  column,
  current,
  direction,
}: {
  column: SortParam;
  current: SortParam;
  direction: SortDirection;
}) {
  if (column !== current) {
    return <span className="text-gray-600 ml-1">&#x25B4;&#x25BE;</span>;
  }
  return (
    <span className="text-[#14f195] ml-1">
      {direction === "asc" ? "\u25B2" : "\u25BC"}
    </span>
  );
}

function Avatar({ url, name }: { url: string | null; name: string | null }) {
  if (url) {
    return (
      <img
        src={url}
        alt={name || "validator"}
        className="w-7 h-7 rounded-full flex-shrink-0 bg-gray-800 object-cover"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }
  return (
    <div className="w-7 h-7 rounded-full flex-shrink-0 bg-gradient-to-br from-[#14f195]/30 to-[#9945ff]/30 flex items-center justify-center text-[10px] text-gray-400 font-bold">
      {(name || "?")[0].toUpperCase()}
    </div>
  );
}

function DataCenterBadge({ dc }: { dc: string | null }) {
  if (!dc) return null;
  const parts = dc.split("-");
  const location = parts.length >= 3 ? parts.slice(1).join("-") : dc;
  return (
    <span className="text-[10px] text-gray-500 bg-gray-800/60 px-1.5 py-0.5 rounded">
      {location}
    </span>
  );
}

type CommissionFilter = "all" | "0" | "0-5" | "5-10" | "10+";
type StakeSizeFilter = "all" | "whale" | "mid" | "small" | "micro";

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 text-[11px] rounded-lg border transition-colors ${
        active
          ? "bg-[#14f195]/10 border-[#14f195]/40 text-[#14f195]"
          : "bg-[#1a1f2e] border-gray-700 text-gray-500 hover:text-gray-300 hover:border-gray-500"
      }`}
    >
      {label}
    </button>
  );
}

export default function ValidatorTable({ validators, networkStats, epochInfo }: Props) {
  const theadRef = useFollowingHeader();
  const [sortParam, setSortParam] = useState<SortParam>("activatedStake");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [search, setSearch] = useState("");
  const [showDelinquent, setShowDelinquent] = useState(true);
  const [page, setPage] = useState(0);
  const [selectedValidator, setSelectedValidator] = useState<ValidatorData | null>(null);
  const PAGE_SIZE = 50;

  // New filters
  const [commissionFilter, setCommissionFilter] = useState<CommissionFilter>("all");
  const [stakeSizeFilter, setStakeSizeFilter] = useState<StakeSizeFilter>("all");
  const [versionFilter, setVersionFilter] = useState<string>("all");
  const [dcFilter, setDcFilter] = useState<string>("all");
  const [superminorityFilter, setSuperminorityFilter] = useState<"all" | "in" | "out">("all");
  const [showFilters, setShowFilters] = useState(false);

  // Derive available versions and data centers for filters
  const { versions, dataCenters } = useMemo(() => {
    const versionSet = new Map<string, number>();
    const dcSet = new Map<string, number>();
    for (const v of validators) {
      const ver = v.softwareVersion || "unknown";
      versionSet.set(ver, (versionSet.get(ver) || 0) + 1);
      if (v.dataCenterKey) {
        const country = v.dataCenterKey.split("-").slice(1, 2).join("");
        dcSet.set(country, (dcSet.get(country) || 0) + 1);
      }
    }
    return {
      versions: [...versionSet.entries()].sort((a, b) => b[1] - a[1]),
      dataCenters: [...dcSet.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [validators]);

  const handleSort = (param: SortParam) => {
    if (param === sortParam) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortParam(param);
      setSortDir("desc");
    }
    setPage(0);
  };

  const filtered = useMemo(() => {
    let result = [...validators];

    if (!showDelinquent) {
      result = result.filter((v) => !v.delinquent);
    }

    // Commission filter
    if (commissionFilter !== "all") {
      result = result.filter((v) => {
        switch (commissionFilter) {
          case "0": return v.commission === 0;
          case "0-5": return v.commission > 0 && v.commission <= 5;
          case "5-10": return v.commission > 5 && v.commission <= 10;
          case "10+": return v.commission > 10;
          default: return true;
        }
      });
    }

    // Stake size filter
    if (stakeSizeFilter !== "all") {
      result = result.filter((v) => {
        switch (stakeSizeFilter) {
          case "whale": return v.activatedStake >= 1_000_000;
          case "mid": return v.activatedStake >= 100_000 && v.activatedStake < 1_000_000;
          case "small": return v.activatedStake >= 10_000 && v.activatedStake < 100_000;
          case "micro": return v.activatedStake < 10_000;
          default: return true;
        }
      });
    }

    // Version filter
    if (versionFilter !== "all") {
      result = result.filter((v) => (v.softwareVersion || "unknown") === versionFilter);
    }

    // Data center / country filter
    if (dcFilter !== "all") {
      result = result.filter((v) => {
        if (!v.dataCenterKey) return false;
        const country = v.dataCenterKey.split("-").slice(1, 2).join("");
        return country === dcFilter;
      });
    }

    // Superminority filter
    if (superminorityFilter !== "all") {
      result = result.filter((v) =>
        superminorityFilter === "in" ? v.inSuperminority : !v.inSuperminority
      );
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (v) =>
          v.votePubkey.toLowerCase().includes(q) ||
          v.nodePubkey.toLowerCase().includes(q) ||
          (v.name && v.name.toLowerCase().includes(q)) ||
          (v.dataCenterKey && v.dataCenterKey.toLowerCase().includes(q))
      );
    }

    result.sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;

      switch (sortParam) {
        case "name":
          aVal = a.name || a.votePubkey;
          bVal = b.name || b.votePubkey;
          break;
        case "skipRate":
          aVal = a.skipRate ?? 999;
          bVal = b.skipRate ?? 999;
          break;
        case "tvcPercent":
          aVal = a.tvcPercent ?? -1;
          bVal = b.tvcPercent ?? -1;
          break;
        case "epochCredits":
          aVal = a.currentEpochCredits;
          bVal = b.currentEpochCredits;
          break;
        case "estimatedAPY":
          aVal = a.estimatedAPY ?? -1;
          bVal = b.estimatedAPY ?? -1;
          break;
        case "creditEfficiency":
          // Nullable — coerce null to -1 so it sorts below real values instead
          // of comparing as null (which makes every comparison return 0).
          aVal = a.creditEfficiency ?? -1;
          bVal = b.creditEfficiency ?? -1;
          break;
        case "voteLagSlots":
          aVal = a.voteLagSlots;
          bVal = b.voteLagSlots;
          break;
        default:
          aVal = a[sortParam] as number;
          bVal = b[sortParam] as number;
      }

      if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [validators, sortParam, sortDir, search, showDelinquent, commissionFilter, stakeSizeFilter, versionFilter, dcFilter, superminorityFilter]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const namedCount = validators.filter((v) => v.name).length;
  const activeFiltersCount = [
    commissionFilter !== "all",
    stakeSizeFilter !== "all",
    versionFilter !== "all",
    dcFilter !== "all",
    superminorityFilter !== "all",
  ].filter(Boolean).length;

  const columns: { key: SortParam; label: string; align?: string; hideClass?: string }[] = [
    { key: "voteCreditsRank", label: "#", hideClass: "hidden sm:table-cell" },
    { key: "name", label: "Validator" },
    { key: "activatedStake", label: "Stake", align: "right", hideClass: "hidden sm:table-cell" },
    { key: "stakePercent", label: "Stake %", align: "right", hideClass: "hidden md:table-cell" },
    { key: "commission", label: "Comm.", align: "right", hideClass: "hidden sm:table-cell" },
    { key: "estimatedAPY", label: "Est. APY", align: "right", hideClass: "hidden sm:table-cell" },
    { key: "tvcPercent", label: "TVC %", align: "right", hideClass: "hidden md:table-cell" },
    { key: "epochCredits", label: "Credits", align: "right", hideClass: "hidden lg:table-cell" },
    { key: "skipRate", label: "Skip Rate", hideClass: "hidden md:table-cell" },
  ];

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search by name, key, or location..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full bg-[#1a1f2e] border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#14f195] transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
              >
                x
              </button>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showDelinquent}
              onChange={(e) => {
                setShowDelinquent(e.target.checked);
                setPage(0);
              }}
              className="appearance-none w-4 h-4 rounded border border-gray-600 bg-[#1a1f2e] checked:bg-[#14f195] checked:border-[#14f195] focus:ring-[#14f195] focus:ring-offset-0 relative cursor-pointer
                after:content-[''] after:absolute after:inset-0 after:flex after:items-center after:justify-center
                checked:after:content-['✓'] after:text-[10px] after:text-black after:font-bold after:leading-4 after:text-center"
            />
            Show delinquent
          </label>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-3 py-2 text-sm rounded-lg border transition-colors flex items-center gap-1.5 ${
              showFilters || activeFiltersCount > 0
                ? "bg-[#14f195]/10 border-[#14f195]/40 text-[#14f195]"
                : "bg-[#1a1f2e] border-gray-700 text-gray-400 hover:text-white"
            }`}
          >
            Filters
            {activeFiltersCount > 0 && (
              <span className="bg-[#14f195] text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {activeFiltersCount}
              </span>
            )}
          </button>

          <div className="text-sm text-gray-500">
            {filtered.length} validators ({namedCount} named)
          </div>
        </div>

        {/* Extended Filters */}
        {showFilters && (
          <div className="bg-[#141824] rounded-xl p-4 border border-gray-800 space-y-3">
            {/* Commission */}
            <div>
              <div className="text-gray-500 text-[10px] uppercase tracking-wider mb-1.5">Commission</div>
              <div className="flex flex-wrap gap-1.5">
                {([
                  ["all", "All"],
                  ["0", "0%"],
                  ["0-5", "0-5%"],
                  ["5-10", "5-10%"],
                  ["10+", "10%+"],
                ] as [CommissionFilter, string][]).map(([val, label]) => (
                  <FilterChip
                    key={val}
                    label={label}
                    active={commissionFilter === val}
                    onClick={() => { setCommissionFilter(val); setPage(0); }}
                  />
                ))}
              </div>
            </div>

            {/* Stake Size */}
            <div>
              <div className="text-gray-500 text-[10px] uppercase tracking-wider mb-1.5">Stake Size</div>
              <div className="flex flex-wrap gap-1.5">
                {([
                  ["all", "All"],
                  ["whale", "Whale (1M+)"],
                  ["mid", "Mid (100K-1M)"],
                  ["small", "Small (10K-100K)"],
                  ["micro", "Micro (<10K)"],
                ] as [StakeSizeFilter, string][]).map(([val, label]) => (
                  <FilterChip
                    key={val}
                    label={label}
                    active={stakeSizeFilter === val}
                    onClick={() => { setStakeSizeFilter(val); setPage(0); }}
                  />
                ))}
              </div>
            </div>

            {/* Superminority */}
            <div>
              <div className="text-gray-500 text-[10px] uppercase tracking-wider mb-1.5">Superminority</div>
              <div className="flex flex-wrap gap-1.5">
                {([
                  ["all", "All"],
                  ["in", "In superminority"],
                  ["out", "Outside superminority"],
                ] as [typeof superminorityFilter, string][]).map(([val, label]) => (
                  <FilterChip
                    key={val}
                    label={label}
                    active={superminorityFilter === val}
                    onClick={() => { setSuperminorityFilter(val); setPage(0); }}
                  />
                ))}
              </div>
            </div>

            {/* Version */}
            <div>
              <div className="text-gray-500 text-[10px] uppercase tracking-wider mb-1.5">Version</div>
              <div className="flex flex-wrap gap-1.5">
                <FilterChip
                  label="All"
                  active={versionFilter === "all"}
                  onClick={() => { setVersionFilter("all"); setPage(0); }}
                />
                {versions.slice(0, 8).map(([ver, count]) => (
                  <FilterChip
                    key={ver}
                    label={`${ver === "unknown" ? "Unknown" : `v${ver}`} (${count})`}
                    active={versionFilter === ver}
                    onClick={() => { setVersionFilter(ver); setPage(0); }}
                  />
                ))}
              </div>
            </div>

            {/* Data Center Country */}
            {dataCenters.length > 0 && (
              <div>
                <div className="text-gray-500 text-[10px] uppercase tracking-wider mb-1.5">Country</div>
                <div className="flex flex-wrap gap-1.5">
                  <FilterChip
                    label="All"
                    active={dcFilter === "all"}
                    onClick={() => { setDcFilter("all"); setPage(0); }}
                  />
                  {dataCenters.slice(0, 12).map(([country, count]) => (
                    <FilterChip
                      key={country}
                      label={`${country} (${count})`}
                      active={dcFilter === country}
                      onClick={() => { setDcFilter(country); setPage(0); }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Reset */}
            {activeFiltersCount > 0 && (
              <button
                onClick={() => {
                  setCommissionFilter("all");
                  setStakeSizeFilter("all");
                  setVersionFilter("all");
                  setDcFilter("all");
                  setSuperminorityFilter("all");
                  setPage(0);
                }}
                className="text-xs text-red-400 hover:text-red-300 transition-colors"
              >
                Reset all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-800">
        <table className="w-full text-sm">
          {/* relative + z-20 keeps the shifted header above the sticky Validator cells (z-10) */}
          <thead ref={theadRef} className="relative z-20 will-change-transform">
            <tr className="text-gray-400 text-xs uppercase tracking-wider">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className={`${HEADER_TH} cursor-pointer hover:text-white transition-colors whitespace-nowrap ${
                    col.align === "right" ? "text-right" : "text-left"
                  } ${col.key === "name" ? "sticky left-0 z-10" : ""} ${col.hideClass || ""}`}
                >
                  {col.label}
                  <SortIcon
                    column={col.key}
                    current={sortParam}
                    direction={sortDir}
                  />
                </th>
              ))}
              <th className={`${HEADER_TH} text-left hidden lg:table-cell`}>Version</th>
              <th className={`${HEADER_TH} text-left`}>Status</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((v, idx) => (
              <tr
                key={v.votePubkey}
                onClick={() => setSelectedValidator(v)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedValidator(v);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`View details for validator ${v.name || v.votePubkey}`}
                className={`border-t border-gray-800/50 bg-[#0d1117] transition-colors cursor-pointer table-row-glow group ${
                  v.delinquent ? "opacity-60" : ""
                }`}
              >
                {/* Rank */}
                <td className="px-2 sm:px-3 py-3 text-gray-500 text-xs hidden sm:table-cell">
                  {page * PAGE_SIZE + idx + 1}
                </td>

                {/* Validator Identity */}
                {/* Sticky cell: opaque bg (columns slide under it on horizontal scroll).
                    Inherits the row bg, which is opaque in both states (see
                    .table-row-glow in globals.css), so no double tint. */}
                <td className="px-2 sm:px-3 py-3 sticky left-0 z-10 bg-inherit">
                  <div className="flex items-center gap-2.5">
                    <Avatar url={v.avatarUrl} name={v.name} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-white text-xs font-medium truncate max-w-[120px] sm:max-w-[180px]">
                          {v.name || truncateKey(v.votePubkey)}
                        </span>
                        {v.inSuperminority && (
                          <span className="text-[8px] bg-yellow-500/15 text-yellow-400 px-1 py-0.5 rounded font-medium" title="In superminority (top 33% stake)">
                            SM
                          </span>
                        )}
                        {v.totalScore !== null && v.totalScore >= 8 && (
                          <span className="text-[9px] bg-[#14f195]/15 text-[#14f195] px-1 py-0.5 rounded font-medium">
                            {v.totalScore}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-gray-600 font-mono text-[10px]">
                          {truncateKey(v.votePubkey)}
                        </span>
                        <DataCenterBadge dc={v.dataCenterKey} />
                      </div>
                    </div>
                  </div>
                </td>

                {/* Stake */}
                <td className="px-2 sm:px-3 py-3 text-right text-white font-mono text-xs hidden sm:table-cell">
                  {formatStake(v.activatedStake)}
                </td>

                {/* Stake % */}
                <td className="px-2 sm:px-3 py-3 text-right text-gray-400 text-xs hidden md:table-cell">
                  {v.stakePercent.toFixed(3)}%
                </td>

                {/* Commission */}
                <td className="px-2 sm:px-3 py-3 text-right hidden sm:table-cell">
                  <span
                    className={`text-xs font-medium ${v.commission > 10 ? "text-yellow-400" : "text-gray-300"}`}
                  >
                    {v.commission}%
                  </span>
                </td>

                {/* Estimated APY */}
                <td className="px-2 sm:px-3 py-3 text-right hidden sm:table-cell">
                  {v.estimatedAPY !== null ? (
                    <span className={`text-xs font-semibold ${
                      v.estimatedAPY >= 6 ? "text-green-400" :
                      v.estimatedAPY >= 4 ? "text-white" : "text-yellow-400"
                    }`}>
                      {v.estimatedAPY.toFixed(2)}%
                    </span>
                  ) : (
                    <span className="text-gray-600 text-xs">-</span>
                  )}
                </td>

                {/* TVC % */}
                <td className="px-2 sm:px-3 py-3 text-right hidden md:table-cell">
                  {v.tvcPercent !== null ? (
                    <span
                      className={`text-xs font-semibold ${
                        v.tvcPercent >= 95
                          ? "text-green-400"
                          : v.tvcPercent >= 80
                            ? "text-yellow-400"
                            : "text-red-400"
                      }`}
                    >
                      {v.tvcPercent.toFixed(1)}%
                    </span>
                  ) : (
                    <span className="text-gray-600 text-xs">-</span>
                  )}
                </td>

                {/* Vote Credits */}
                <td className="px-2 sm:px-3 py-3 text-right font-mono text-xs hidden lg:table-cell">
                  <span className="text-white">
                    {v.currentEpochCredits.toLocaleString()}
                  </span>
                  {v.previousEpochCredits > 0 && (
                    <span
                      className={`ml-1 text-[10px] ${
                        v.epochCredits >= v.previousEpochCredits
                          ? "text-green-500"
                          : "text-red-400"
                      }`}
                      title={`Last completed: ${v.epochCredits.toLocaleString()} vs prev: ${v.previousEpochCredits.toLocaleString()}`}
                    >
                      {v.epochCredits >= v.previousEpochCredits ? "+" : ""}
                      {(
                        ((v.epochCredits - v.previousEpochCredits) /
                          (v.previousEpochCredits || 1)) *
                        100
                      ).toFixed(1)}
                      %
                    </span>
                  )}
                </td>

                {/* Skip Rate */}
                <td className="px-2 sm:px-3 py-3 hidden md:table-cell">
                  <SkipRateBar rate={v.skipRate} />
                </td>

                {/* Software Version */}
                <td className="px-2 sm:px-3 py-3 hidden lg:table-cell">
                  {v.softwareVersion ? (
                    <span className={`text-[10px] font-mono ${
                      networkStats.latestVersions.length > 0 && networkStats.latestVersions.includes(v.softwareVersion)
                        ? "text-[#14f195]"
                        : networkStats.latestVersions.length > 0
                          ? "text-yellow-500"
                          : "text-gray-500"
                    }`}>
                      {v.softwareVersion}
                    </span>
                  ) : (
                    <span className="text-gray-700 text-[10px]">-</span>
                  )}
                </td>

                {/* Status */}
                <td className="px-2 sm:px-3 py-3">
                  <span
                    className={`text-[10px] uppercase font-medium px-2 py-0.5 rounded-full ${
                      v.delinquent
                        ? "bg-red-500/20 text-red-400"
                        : "bg-green-500/20 text-green-400"
                    }`}
                  >
                    {v.delinquent ? "delinquent" : "active"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <div className="text-sm text-gray-500">
            Page {page + 1} of {totalPages}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-3 py-2 text-sm bg-[#1a1f2e] rounded-lg border border-gray-700 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-3 py-2 text-sm bg-[#1a1f2e] rounded-lg border border-gray-700 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Validator Detail Modal */}
      {selectedValidator && (
        <ValidatorModal
          validator={selectedValidator}
          networkStats={networkStats}
          epochInfo={epochInfo}
          onClose={() => setSelectedValidator(null)}
        />
      )}
    </div>
  );
}
