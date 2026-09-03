"use client";

import { useState, useRef, useId } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { ValidatorData, NetworkStats, EpochInfo, EpochValidatorHistoryEntry, TrilliumData, TrilliumEpochReward, AlpenglowValidatorLive, AlpenglowCluster } from "@/lib/types";
import StakeForm from "@/components/StakeForm";
import { useNetwork } from "@/context/NetworkContext";
import { NETWORKS } from "@/lib/networks";

const CLIENT_TYPE_NAMES: Record<number, string> = {
  0: "Solana Labs",
  1: "Jito Labs",
  2: "Frankendancer",
  3: "Agave",
  4: "Paladin",
  5: "Sig",
  6: "Jito BAM",
  7: "Firedancer",
};

function getClientTypeName(clientType: number | string | null | undefined): string {
  if (clientType === null || clientType === undefined) return "Unknown";
  const num = typeof clientType === "string" ? parseInt(clientType, 10) : clientType;
  if (isNaN(num as number)) return String(clientType);
  return CLIENT_TYPE_NAMES[num as number] ?? `Type ${num}`;
}

export interface ValidatorDetailProps {
  validator: ValidatorData;
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  serverEpochHistory?: EpochValidatorHistoryEntry[];
  showFullPageLink?: boolean;
  trilliumData?: TrilliumData | null;
  trilliumLoading?: boolean;
  voteAccountBalance?: number | null;
  identityBalance?: number | null;
  alpenglowLive?: AlpenglowValidatorLive;
  alpenglowCluster?: AlpenglowCluster | null;
}

function InlineAddress({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 group bg-[#0d1117] border border-[#14f195]/20 hover:border-[#14f195]/40 rounded px-2 py-1 transition-colors"
      title="Click to copy"
    >
      <span className="text-[#14f195]/60 text-[8px] uppercase tracking-wider flex-shrink-0 w-10 text-left">
        {label}
      </span>
      <span className="font-mono text-[9px] text-gray-400 group-hover:text-gray-200 transition-colors truncate max-w-[180px] sm:max-w-none">
        {value}
      </span>
      <span className={`text-[8px] w-3 ${copied ? "text-[#14f195]" : "text-transparent group-hover:text-gray-500"} transition-colors`}>
        {copied ? "✓" : "⎘"}
      </span>
    </button>
  );
}

function StatBlock({
  label,
  value,
  sub,
  color,
  tooltip,
  comparison,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
  tooltip?: string;
  comparison?: { label: string; value: string; color?: string };
}) {
  const [showTip, setShowTip] = useState(false);
  const [tipPos, setTipPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleMouseEnter = () => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setTipPos({
        top: rect.bottom + 8,
        left: Math.min(rect.left, window.innerWidth - 280),
      });
    }
    setShowTip(true);
  };

  return (
    <div className="bg-[#0d1117] rounded-lg px-3 py-2">
      <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5 flex items-center gap-1">
        {label}
        {tooltip && (
          <button
            ref={btnRef}
            type="button"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={() => setShowTip(false)}
            className="inline-flex items-center justify-center w-3 h-3 rounded-full bg-gray-800 text-gray-500 hover:text-gray-300 hover:bg-gray-700 text-[7px] font-bold transition-colors leading-none"
          >
            ?
          </button>
        )}
      </div>
      <div className={`text-sm font-semibold ${color || "text-white"}`}>
        {value}
      </div>
      {sub && <div className="text-gray-600 text-[9px] mt-0.5">{sub}</div>}
      {comparison && (
        <div className={`text-[9px] mt-0.5 ${comparison.color || "text-gray-500"}`}>
          {comparison.label}: {comparison.value}
        </div>
      )}
      {showTip && tooltip && createPortal(
        <div
          className="fixed z-[100] max-w-[260px] px-3 py-2 text-[11px] text-gray-300 bg-[#1a1f2e] border border-gray-600 rounded-lg leading-relaxed shadow-xl pointer-events-none"
          style={{ top: tipPos.top, left: tipPos.left }}
        >
          {tooltip}
        </div>,
        document.body
      )}
    </div>
  );
}

function ProgressBar({
  value,
  max,
  color,
}: {
  value: number;
  max: number;
  color: string;
}) {
  const percent = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${Math.min(percent, 100)}%` }}
      />
    </div>
  );
}

function CreditChart({ data, maxEpochCredits }: { data: [number, number][]; maxEpochCredits: Record<number, number> }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  // Unique per-instance prefix so SVG gradient ids never collide if two charts
  // render on the same page. Strip ":" for SVG url() reference compatibility.
  const gid = useId().replace(/:/g, "");

  if (data.length < 2) return null;

  const values = data.map((d) => d[1]);
  const epochs = data.map((d) => d[0]);
  const maxPerEpoch = epochs.map((e) => maxEpochCredits[e] || values[epochs.indexOf(e)]);

  const globalMax = Math.max(...maxPerEpoch, ...values);
  const range = globalMax || 1;

  const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);

  const fmtK = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toString();

  const W = 560;
  const H = 100;
  const padTop = 14;
  const padBottom = 16;
  const chartH = H - padTop - padBottom;
  const barGap = 2;
  const barW = Math.max((W - barGap * (values.length - 1)) / values.length, 3);
  const step = barW + barGap;

  const getBarH = (v: number) => Math.max((v / range) * chartH, 2);

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        preserveAspectRatio="xMidYMid meet"
        onMouseLeave={() => setHoverIndex(null)}
      >
        <defs>
          <linearGradient id={`${gid}-barEarned`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id={`${gid}-barEarnedHover`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="1" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id={`${gid}-barEarnedDim`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={`${gid}-barCapacity`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id={`${gid}-barCapacityHover`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((frac, i) => {
          const y = padTop + chartH * (1 - frac);
          const val = range * frac;
          return (
            <g key={i}>
              <line x1={0} y1={y} x2={W} y2={y} stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
              <text x={W - 2} y={y - 3} fill="rgba(255,255,255,0.12)" fontSize="7" textAnchor="end" fontFamily="monospace">
                {fmtK(Math.round(val))}
              </text>
            </g>
          );
        })}

        {values.map((earned, i) => {
          const epochMax = maxPerEpoch[i];
          const x = i * step;
          const rx = Math.min(barW / 2, 2);
          const capH = getBarH(epochMax);
          const capY = padTop + chartH - capH;
          const earnH = getBarH(earned);
          const earnY = padTop + chartH - earnH;
          const isHovered = hoverIndex === i;
          const hasSomeHover = hoverIndex !== null;
          const capFill = isHovered ? `url(#${gid}-barCapacityHover)` : `url(#${gid}-barCapacity)`;
          let earnFill = `url(#${gid}-barEarned)`;
          if (isHovered) earnFill = `url(#${gid}-barEarnedHover)`;
          else if (hasSomeHover) earnFill = `url(#${gid}-barEarnedDim)`;
          return (
            <g key={i}>
              <rect x={x} y={capY} width={barW} height={capH} rx={rx} fill={capFill} className="transition-all duration-150" />
              <rect x={x} y={earnY} width={barW} height={earnH} rx={rx} fill={earnFill} className="transition-all duration-150" />
              {isHovered && (
                <rect x={x - 1} y={earnY - 1} width={barW + 2} height={earnH + 2} rx={rx} fill="none" stroke="#14f195" strokeWidth="0.5" opacity="0.5" />
              )}
              <rect x={x - barGap / 2} y={0} width={barW + barGap} height={H} fill="transparent" onMouseEnter={() => setHoverIndex(i)} className="cursor-crosshair" />
            </g>
          );
        })}

        {hoverIndex !== null && (() => {
          const earned = values[hoverIndex];
          const epochMax = maxPerEpoch[hoverIndex];
          const missed = epochMax - earned;
          const pct = epochMax > 0 ? ((earned / epochMax) * 100).toFixed(1) : "\u2014";
          const x = hoverIndex * step + barW / 2;
          const tooltipW = 130;
          const tooltipX = Math.max(0, Math.min(x - tooltipW / 2, W - tooltipW));
          return (
            <>
              <rect x={tooltipX} y={0} width={tooltipW} height="26" rx="4" fill="rgba(13,17,23,0.92)" stroke="rgba(20,241,149,0.2)" strokeWidth="0.5" />
              <text x={tooltipX + tooltipW / 2} y={10} fill="rgba(255,255,255,0.85)" fontSize="8" textAnchor="middle" fontFamily="monospace">
                E{epochs[hoverIndex]} · {fmtK(earned)} / {fmtK(epochMax)}
              </text>
              <text x={tooltipX + tooltipW / 2} y={21} fill={missed > 0 ? "rgba(239,68,68,0.7)" : "rgba(20,241,149,0.7)"} fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                {missed > 0 ? `\u2212${fmtK(missed)} missed` : "full credits"} · {pct}%
              </text>
            </>
          );
        })()}

        <text x={0} y={H - 3} fill="rgba(255,255,255,0.18)" fontSize="7.5" fontFamily="monospace">E{epochs[0]}</text>
        {values.length > 4 && (
          <text x={Math.floor(values.length / 2) * step + barW / 2} y={H - 3} fill="rgba(255,255,255,0.12)" fontSize="7" fontFamily="monospace" textAnchor="middle">
            E{epochs[Math.floor(values.length / 2)]}
          </text>
        )}
        <text x={W} y={H - 3} fill="rgba(255,255,255,0.18)" fontSize="7.5" fontFamily="monospace" textAnchor="end">E{epochs[epochs.length - 1]}</text>
      </svg>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 mt-1 px-1">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-sm bg-[#14f195]/70" />
            <span className="text-[8px] text-gray-500 font-mono">Earned</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-sm bg-[#14f195]/10 border border-[#14f195]/20" />
            <span className="text-[8px] text-gray-500 font-mono">Epoch max</span>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <span className="text-[8px] text-gray-600 font-mono">Latest: <span className="text-white">{fmtK(values[values.length - 1])}</span></span>
          <span className="text-[8px] text-gray-600 font-mono">Best: <span className="text-[#14f195]">{fmtK(Math.max(...values))}</span></span>
          <span className="text-[8px] text-gray-600 font-mono">Low: <span className="text-gray-400">{fmtK(Math.min(...values))}</span></span>
          <span className="text-[8px] text-gray-600 font-mono">Avg: <span className="text-gray-300">{fmtK(avg)}</span></span>
        </div>
      </div>
    </div>
  );
}

function TvcBatchChart({ batches }: { batches: { timestamp: number; credits: number; maxCredits: number }[] }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  // Unique per-instance prefix for SVG gradient ids (see CreditChart).
  const gid = useId().replace(/:/g, "");

  if (batches.length < 2) return null;

  const deltas: { timestamp: number; earned: number; maxEarned: number; credits: number; maxCredits: number }[] = [];
  for (let i = 1; i < batches.length; i++) {
    const earned = batches[i].credits - batches[i - 1].credits;
    const maxEarned = batches[i].maxCredits - batches[i - 1].maxCredits;
    deltas.push({
      timestamp: batches[i].timestamp,
      earned: Math.max(earned, 0),
      maxEarned: Math.max(maxEarned, 0),
      credits: batches[i].credits,
      maxCredits: batches[i].maxCredits,
    });
  }

  const tvcPercents = deltas.map((d) =>
    d.maxEarned > 0 ? Math.min((d.earned / d.maxEarned) * 100, 100) : 0
  );

  const latestTvc = tvcPercents[tvcPercents.length - 1];
  const avgTvc = tvcPercents.reduce((a, b) => a + b, 0) / tvcPercents.length;
  const bestTvc = Math.max(...tvcPercents);
  const lowTvc = Math.min(...tvcPercents);

  const maxDelta = Math.max(...deltas.map((d) => d.maxEarned), 1);

  const fmtK = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toString());
  const fmtTime = (ts: number) => {
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
  };

  const W = 560;
  const H = 130;
  const padTop = 14;
  const padBottom = 16;
  const chartH = H - padTop - padBottom;
  const barGap = 2;
  const barW = Math.max((W - barGap * (deltas.length - 1)) / deltas.length, 3);
  const step = barW + barGap;

  const getBarH = (v: number) => Math.max((v / maxDelta) * chartH, 2);

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        preserveAspectRatio="xMidYMid meet"
        onMouseLeave={() => setHoverIndex(null)}
      >
        <defs>
          <linearGradient id={`${gid}-batchEarned`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id={`${gid}-batchEarnedHover`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="1" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id={`${gid}-batchEarnedDim`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={`${gid}-batchCapacity`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id={`${gid}-batchCapacityHover`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((frac, i) => {
          const y = padTop + chartH * (1 - frac);
          const val = maxDelta * frac;
          return (
            <g key={i}>
              <line x1={0} y1={y} x2={W} y2={y} stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
              <text x={W - 2} y={y - 3} fill="rgba(255,255,255,0.12)" fontSize="7" textAnchor="end" fontFamily="monospace">
                {fmtK(Math.round(val))}
              </text>
            </g>
          );
        })}

        {deltas.map((d, i) => {
          const x = i * step;
          const rx = Math.min(barW / 2, 2);
          const capH = getBarH(d.maxEarned);
          const capY = padTop + chartH - capH;
          const earnH = getBarH(d.earned);
          const earnY = padTop + chartH - earnH;
          const isHovered = hoverIndex === i;
          const hasSomeHover = hoverIndex !== null;
          const capFill = isHovered ? `url(#${gid}-batchCapacityHover)` : `url(#${gid}-batchCapacity)`;
          let earnFill = `url(#${gid}-batchEarned)`;
          if (isHovered) earnFill = `url(#${gid}-batchEarnedHover)`;
          else if (hasSomeHover) earnFill = `url(#${gid}-batchEarnedDim)`;
          return (
            <g key={i}>
              <rect x={x} y={capY} width={barW} height={capH} rx={rx} fill={capFill} className="transition-all duration-150" />
              <rect x={x} y={earnY} width={barW} height={earnH} rx={rx} fill={earnFill} className="transition-all duration-150" />
              {isHovered && (
                <rect x={x - 1} y={earnY - 1} width={barW + 2} height={earnH + 2} rx={rx} fill="none" stroke="#14f195" strokeWidth="0.5" opacity="0.5" />
              )}
              <rect x={x - barGap / 2} y={0} width={barW + barGap} height={H} fill="transparent" onMouseEnter={() => setHoverIndex(i)} className="cursor-crosshair" />
            </g>
          );
        })}

        {hoverIndex !== null && (() => {
          const d = deltas[hoverIndex];
          const tvc = tvcPercents[hoverIndex];
          const missed = d.maxEarned - d.earned;
          const x = hoverIndex * step + barW / 2;
          const tooltipW = 150;
          const tooltipX = Math.max(0, Math.min(x - tooltipW / 2, W - tooltipW));
          return (
            <>
              <rect x={tooltipX} y={0} width={tooltipW} height="34" rx="4" fill="rgba(13,17,23,0.92)" stroke="rgba(153,69,255,0.3)" strokeWidth="0.5" />
              <text x={tooltipX + tooltipW / 2} y={10} fill="rgba(255,255,255,0.85)" fontSize="8" textAnchor="middle" fontFamily="monospace">
                {fmtTime(d.timestamp)} · +{fmtK(d.earned)} / +{fmtK(d.maxEarned)}
              </text>
              <text x={tooltipX + tooltipW / 2} y={21} fill="rgba(153,69,255,0.9)" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                TVC: {tvc.toFixed(1)}%
              </text>
              <text x={tooltipX + tooltipW / 2} y={31} fill={missed > 0 ? "rgba(239,68,68,0.7)" : "rgba(20,241,149,0.7)"} fontSize="7" textAnchor="middle" fontFamily="monospace">
                {missed > 0 ? `\u2212${fmtK(missed)} missed` : "full credits"}
              </text>
            </>
          );
        })()}

        <text x={0} y={H - 3} fill="rgba(255,255,255,0.18)" fontSize="7.5" fontFamily="monospace">{fmtTime(deltas[0].timestamp)}</text>
        {deltas.length > 4 && (
          <text x={Math.floor(deltas.length / 2) * step + barW / 2} y={H - 3} fill="rgba(255,255,255,0.12)" fontSize="7" fontFamily="monospace" textAnchor="middle">
            {fmtTime(deltas[Math.floor(deltas.length / 2)].timestamp)}
          </text>
        )}
        <text x={W} y={H - 3} fill="rgba(255,255,255,0.18)" fontSize="7.5" fontFamily="monospace" textAnchor="end">{fmtTime(deltas[deltas.length - 1].timestamp)}</text>
      </svg>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 mt-1 px-1">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-sm bg-[#14f195]/70" />
            <span className="text-[8px] text-gray-500 font-mono">Earned</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-sm bg-[#14f195]/10 border border-[#14f195]/20" />
            <span className="text-[8px] text-gray-500 font-mono">Best validator</span>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <span className="text-[8px] text-gray-600 font-mono">Latest TVC: <span className="text-[#9945ff]">{latestTvc.toFixed(1)}%</span></span>
          <span className="text-[8px] text-gray-600 font-mono">Avg: <span className="text-gray-300">{avgTvc.toFixed(1)}%</span></span>
          <span className="text-[8px] text-gray-600 font-mono">Best: <span className="text-[#14f195]">{bestTvc.toFixed(1)}%</span></span>
          <span className="text-[8px] text-gray-600 font-mono">Low: <span className="text-gray-400">{lowTvc.toFixed(1)}%</span></span>
        </div>
      </div>
    </div>
  );
}

function TrilliumBadge() {
  return (
    <a
      href="https://trillium.so"
      target="_blank"
      rel="noopener noreferrer"
      className="ml-auto flex-shrink-0 opacity-50 hover:opacity-80 transition-opacity"
    >
      <img
        src="https://trillium.so/images/fueled-by-trillium.png"
        alt="Fueled by Trillium"
        className="h-3.5"
      />
    </a>
  );
}

function WarningBadge({ text, severity }: { text: string; severity: "warning" | "danger" | "info" }) {
  const colors = {
    warning: "bg-yellow-500/10 border-yellow-500/30 text-yellow-400",
    danger: "bg-red-500/10 border-red-500/30 text-red-400",
    info: "bg-blue-500/10 border-blue-500/30 text-blue-400",
  };

  return (
    <div className={`text-[9px] px-2 py-1 rounded border ${colors[severity]}`}>
      {text}
    </div>
  );
}

function ExplorerLinks({ votePubkey, nodePubkey }: { votePubkey: string; nodePubkey: string }) {
  const links = [
    { name: "Solscan", url: `https://solscan.io/account/${nodePubkey}` },
    { name: "Solana.fm", url: `https://solana.fm/address/${nodePubkey}` },
    { name: "Beach", url: `https://solanabeach.io/validator/${nodePubkey}` },
    { name: "Val.app", url: `https://www.validators.app/validators/${nodePubkey}` },
  ];

  return (
    <div className="flex flex-wrap gap-1">
      {links.map((link) => (
        <a
          key={link.name}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[8px] text-gray-500 hover:text-[#14f195] px-1.5 py-0.5 rounded border border-gray-800 hover:border-[#14f195]/30 transition-colors"
        >
          {link.name}
        </a>
      ))}
    </div>
  );
}

function formatStake(sol: number): string {
  return sol.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ValidatorDetail({
  validator: v,
  networkStats,
  epochInfo,
  serverEpochHistory,
  showFullPageLink = false,
  trilliumData,
  trilliumLoading,
  voteAccountBalance,
  identityBalance,
  alpenglowLive: ag,
  alpenglowCluster: agCluster,
}: ValidatorDetailProps) {
  const [showStakeForm, setShowStakeForm] = useState(false);
  const { network } = useNetwork();
  const stakingEnabled = NETWORKS[network].supportsStaking;

  // Trillium latest epoch (API returns descending order — pick max epoch)
  const tLatest: TrilliumEpochReward | null =
    trilliumData && trilliumData.epochRewards.length > 0
      ? trilliumData.epochRewards.reduce((best, cur) =>
          (cur.epoch ?? 0) > (best.epoch ?? 0) ? cur : best
        )
      : null;
  const hasTrillium = tLatest !== null;

  const skipRateColor =
    v.skipRate === null
      ? "text-gray-500"
      : v.skipRate > 30
        ? "text-red-400"
        : v.skipRate > 10
          ? "text-yellow-400"
          : "text-green-400";

  const creditsChange =
    v.previousEpochCredits > 0
      ? ((v.epochCredits - v.previousEpochCredits) / v.previousEpochCredits) * 100
      : null;

  // Compute warnings
  const warnings: { text: string; severity: "warning" | "danger" | "info" }[] = [];

  if (v.delinquent) {
    warnings.push({ text: "Validator is delinquent - not producing blocks", severity: "danger" });
  }
  if (v.softwareVersion && networkStats.latestVersions.length > 0 && !networkStats.latestVersions.includes(v.softwareVersion)) {
    warnings.push({ text: `Running outdated software v${v.softwareVersion} (latest: ${networkStats.latestVersions.map(ver => `v${ver}`).join(", ")})`, severity: "warning" });
  }
  if (v.commission > 10) {
    warnings.push({ text: `High commission (${v.commission}%) - significantly reduces delegator rewards`, severity: "warning" });
  }
  if (v.skipRate !== null && v.skipRate > 30) {
    warnings.push({ text: `Critical skip rate (${v.skipRate.toFixed(1)}%) - validator is missing many slots`, severity: "danger" });
  } else if (v.skipRate !== null && v.skipRate > 10) {
    warnings.push({ text: `Elevated skip rate (${v.skipRate.toFixed(1)}%) - above recommended threshold`, severity: "warning" });
  }
  if (v.voteLagSlots > 150) {
    warnings.push({ text: `High vote lag (${v.voteLagSlots} slots) - validator votes are falling behind`, severity: "warning" });
  }
  if (creditsChange !== null && creditsChange < -10) {
    warnings.push({ text: `Performance declining: credits dropped ${Math.abs(creditsChange).toFixed(1)}% from previous epoch`, severity: "info" });
  }

  return (
    <div>
      {/* Header */}
      <div className="px-5 py-3 border-b border-gray-800">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Avatar */}
          {v.avatarUrl ? (
            <img
              src={v.avatarUrl}
              alt={v.name || "validator"}
              className="w-10 h-10 rounded-full bg-gray-800 object-cover flex-shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <div className="w-10 h-10 rounded-full flex-shrink-0 bg-gradient-to-br from-[#14f195]/30 to-[#9945ff]/30 flex items-center justify-center text-lg text-gray-400 font-bold">
              {(v.name || "?")[0].toUpperCase()}
            </div>
          )}

          {/* Left: name + meta */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-white truncate">
                {v.name || v.votePubkey.slice(0, 12) + "..."}
              </h2>
              <span
                className={`text-[9px] uppercase font-medium px-1.5 py-0.5 rounded-full ${
                  v.delinquent
                    ? "bg-red-500/20 text-red-400"
                    : "bg-green-500/20 text-green-400"
                }`}
              >
                {v.delinquent ? "delinquent" : "active"}
              </span>
              {v.inSuperminority && (
                <span className="text-[9px] uppercase font-medium px-1.5 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400">
                  superminority
                </span>
              )}
              {v.softwareVersion && (
                <span className={`text-[9px] font-mono ${
                  networkStats.latestVersions.length > 0 && !networkStats.latestVersions.includes(v.softwareVersion)
                    ? "text-yellow-500"
                    : "text-gray-500"
                }`}>
                  v{v.softwareVersion}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-0.5">
              {v.website && (
                <a
                  href={v.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-[#14f195] hover:underline"
                >
                  {v.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>
              )}
              {v.dataCenterKey && (
                <span className="text-[9px] text-gray-500">
                  {v.dataCenterKey}
                </span>
              )}
            </div>
          </div>

          {/* Right: addresses + actions */}
          <div className="flex-shrink-0 flex flex-col items-start sm:items-end gap-1 w-full sm:w-auto">
            <InlineAddress label="Vote" value={v.votePubkey} />
            <InlineAddress label="Identity" value={v.nodePubkey} />
            <div className="flex items-center gap-2 mt-0.5">
              <ExplorerLinks votePubkey={v.votePubkey} nodePubkey={v.nodePubkey} />
              {showFullPageLink && (
                <Link
                  href={`/${network}/validator/${v.nodePubkey}`}
                  className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-[#9945ff]/10 border border-[#9945ff]/30 text-[#9945ff] hover:bg-[#9945ff]/20"
                >
                  Full Details &rarr;
                </Link>
              )}
              {stakingEnabled &&
                (!showStakeForm ? (
                  <button
                    onClick={() => setShowStakeForm(true)}
                    className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-[#14f195]/10 border border-[#14f195]/30 text-[#14f195] hover:bg-[#14f195]/20"
                  >
                    Stake SOL
                  </button>
                ) : (
                  <button
                    onClick={() => setShowStakeForm(false)}
                    className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-gray-800 border border-gray-700 text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div>
        {/* Warnings */}
        {warnings.length > 0 && (
          <div className="px-4 pt-3 flex flex-wrap gap-1.5">
            {warnings.map((w, i) => (
              <WarningBadge key={i} text={w.text} severity={w.severity} />
            ))}
          </div>
        )}

        {/* Stats Grid */}
        <div className="px-4 pt-3 pb-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
            <StatBlock
              label="Activated Stake"
              value={`${formatStake(v.activatedStake)} SOL`}
              sub={`${v.stakePercent.toFixed(4)}% of network`}
              tooltip="Total SOL delegated to this validator and its share of the total network stake."
            />
            <StatBlock
              label="Commission"
              value={`${v.commission}%`}
              color={v.commission > 10 ? "text-yellow-400" : "text-white"}
              tooltip="Percentage of staking rewards the validator keeps. The rest goes to delegators. Lower = more profitable for stakers."
              comparison={{
                label: "Network median",
                value: `${networkStats.medianCommission.toFixed(1)}%`,
                color: v.commission > networkStats.medianCommission ? "text-yellow-500" : "text-green-500",
              }}
            />
            <StatBlock
              label="Estimated APY"
              value={v.estimatedAPY !== null ? `${v.estimatedAPY.toFixed(2)}%` : "N/A"}
              color={
                v.estimatedAPY === null ? "text-gray-500" :
                v.estimatedAPY >= 6 ? "text-green-400" :
                v.estimatedAPY >= 4 ? "text-white" : "text-yellow-400"
              }
              sub={`Inflation: ${networkStats.inflationRate.toFixed(2)}%`}
              tooltip="Estimated annual percentage yield for delegators, based on current inflation rate, validator performance (TVC%), and commission. Formula: inflation * TVC% * (1 - commission)."
            />
            <StatBlock
              label="TVC %"
              value={v.tvcPercent !== null ? `${v.tvcPercent.toFixed(2)}%` : "N/A"}
              color={
                v.tvcPercent === null
                  ? "text-gray-500"
                  : v.tvcPercent >= 95
                    ? "text-green-400"
                    : v.tvcPercent >= 80
                      ? "text-yellow-400"
                      : "text-red-400"
              }
              sub={`${v.currentEpochCredits.toLocaleString()} earned${v.missedCredits !== null ? ` · ${v.missedCredits.toLocaleString()} missed` : ""}`}
              tooltip="Timely Vote Credits: percentage of credits earned relative to the best active validator. 100% = top performer."
            />
            <StatBlock
              label="Projected Credits"
              value={v.projectedEpochCredits !== null ? v.projectedEpochCredits.toLocaleString() : "N/A"}
              sub={`Max possible: ${(epochInfo.slotsInEpoch * 16).toLocaleString()}`}
              tooltip="Projected total credits at epoch end based on current earning rate. Max possible = slotsInEpoch x 16."
            />
            <StatBlock
              label="Skip Rate"
              value={v.skipRate !== null ? `${v.skipRate.toFixed(2)}%` : "N/A"}
              color={skipRateColor}
              sub={
                v.leaderSlots > 0
                  ? `${v.blocksProduced}/${v.leaderSlots} blocks`
                  : "No leader slots"
              }
              tooltip="Percentage of assigned leader slots where the validator failed to produce a block. Lower = better."
              comparison={{
                label: "Network median",
                value: `${networkStats.medianSkipRate.toFixed(2)}%`,
                color: (v.skipRate ?? 0) > networkStats.medianSkipRate ? "text-yellow-500" : "text-green-500",
              }}
            />
            <StatBlock
              label="Vote Credits Rank"
              value={`${v.voteCreditsRank}`}
              sub={v.totalScore !== null ? `Score: ${v.totalScore}/10` : undefined}
              tooltip="Validator's position by vote credits earned in the current epoch. #1 = most credits earned."
            />
            <StatBlock
              label="Vote Lag"
              value={`${v.voteLagSlots} slots`}
              color={v.voteLagSlots > 150 ? "text-yellow-400" : v.voteLagSlots > 50 ? "text-white" : "text-green-400"}
              tooltip="How many slots behind is the validator's latest vote from the current slot. Lower = faster, more responsive."
            />
            <StatBlock
              label="Epoch Trend"
              value={
                creditsChange !== null
                  ? `${creditsChange >= 0 ? "+" : ""}${creditsChange.toFixed(1)}%`
                  : "N/A"
              }
              sub={creditsChange !== null ? "Last 2 completed epochs" : "No previous data"}
              color={
                creditsChange === null
                  ? "text-gray-500"
                  : creditsChange < -5
                    ? "text-red-400"
                    : creditsChange > 0
                      ? "text-green-400"
                      : "text-white"
              }
              tooltip="Change in vote credits between the last two completed epochs. Shows whether the validator's performance is improving or degrading."
            />
            <StatBlock
              label="Last Vote / Root"
              value={v.lastVote.toLocaleString()}
              sub={`Root: ${v.rootSlot.toLocaleString()}`}
              tooltip="Last vote slot and root slot of this validator."
            />
            <StatBlock
              label="Vote Acc Balance"
              value={voteAccountBalance != null ? `${formatStake(voteAccountBalance)} SOL` : "—"}
              tooltip="SOL balance of the validator's vote account. Covers voting transaction fees."
            />
            <StatBlock
              label="Identity Balance"
              value={identityBalance != null ? `${formatStake(identityBalance)} SOL` : "—"}
              color={identityBalance != null && identityBalance < 0.5 ? "text-red-400" : "text-white"}
              tooltip="SOL balance of the validator's identity account. Must have enough SOL to pay for vote transactions."
            />
          </div>

          {/* --- Trillium Sections --- */}
          {trilliumData?.stale && hasTrillium && (
            <div className="mb-2 flex items-center gap-2 text-[9px] text-yellow-500/80 bg-yellow-500/5 border border-yellow-500/20 rounded px-2.5 py-1.5">
              <span>&#9888;</span>
              <span>
                Trillium data may be outdated
                {trilliumData.fetchedAt && (
                  <> &mdash; last updated {new Date(trilliumData.fetchedAt).toLocaleString()}</>
                )}
              </span>
            </div>
          )}
          {trilliumLoading && !trilliumData && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-orange-500 rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Loading Trillium data...
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="skeleton h-16 rounded-lg" />
                ))}
              </div>
            </div>
          )}

          {/* Section A: Revenue & APY */}
          {hasTrillium && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-orange-500 rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Revenue & APY
                </div>
                <span className="text-[8px] font-mono text-gray-600 bg-gray-800/50 px-1.5 py-0.5 rounded">
                  Trillium · E{tLatest!.epoch ?? "?"}
                </span>
                <TrilliumBadge />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <StatBlock
                  label="Overall APY"
                  value={tLatest!.compound_overall_apy != null ? `${tLatest!.compound_overall_apy.toFixed(2)}%` : "N/A"}
                  color={tLatest!.compound_overall_apy != null && tLatest!.compound_overall_apy >= 6 ? "text-green-400" : "text-white"}
                  tooltip="Compound overall APY including inflation + MEV rewards from Trillium."
                />
                <StatBlock
                  label="Inflation APY"
                  value={tLatest!.total_compound_inflation_apy != null ? `${tLatest!.total_compound_inflation_apy.toFixed(2)}%` : "N/A"}
                  tooltip="Compound APY from inflation rewards only."
                />
                <StatBlock
                  label="MEV APY"
                  value={tLatest!.total_compound_mev_apy != null ? `${tLatest!.total_compound_mev_apy.toFixed(2)}%` : "N/A"}
                  color="text-orange-400"
                  tooltip="Compound APY from MEV rewards only."
                />
                <StatBlock
                  label="Block Rewards APY"
                  value={tLatest!.delegator_compound_block_rewards_apy != null ? `${tLatest!.delegator_compound_block_rewards_apy.toFixed(2)}%` : "N/A"}
                  tooltip="Compound block rewards APY for delegators."
                />
                <StatBlock
                  label="Block Rewards"
                  value={tLatest!.rewards != null ? `${tLatest!.rewards.toFixed(4)} SOL` : "N/A"}
                  tooltip="Total block rewards earned this epoch."
                />
                <StatBlock
                  label="MEV Earned"
                  value={tLatest!.mev_earned != null ? `${tLatest!.mev_earned.toFixed(4)} SOL` : "N/A"}
                  sub={tLatest!.mev_to_stakers != null ? `To stakers: ${tLatest!.mev_to_stakers.toFixed(4)}` : undefined}
                  color="text-orange-400"
                  tooltip="Total MEV revenue earned. Sub shows portion distributed to stakers."
                />
                <StatBlock
                  label="Priority Fees"
                  value={tLatest!.priority_fee_tips != null ? `${tLatest!.priority_fee_tips.toFixed(4)} SOL` : "N/A"}
                  tooltip="Priority fee tips earned this epoch."
                />
                <StatBlock
                  label="MEV Commission"
                  value={tLatest!.mev_commission != null ? `${tLatest!.mev_commission}%` : "N/A"}
                  tooltip="Commission rate on MEV rewards."
                />
              </div>
            </div>
          )}

          {/* Section B: Jito & Programs */}
          {hasTrillium && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-[#9945ff] rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Jito & Programs
                </div>
                <TrilliumBadge />
              </div>
              {/* Badges */}
              <div className="flex flex-wrap gap-1.5 mb-2">
                {tLatest!.jito_passing_eligibility_criteria != null && (
                  <WarningBadge
                    text={tLatest!.jito_passing_eligibility_criteria ? "Jito Eligible" : "Jito Ineligible"}
                    severity={tLatest!.jito_passing_eligibility_criteria ? "info" : "warning"}
                  />
                )}
                {tLatest!.jito_is_blacklisted && (
                  <WarningBadge text="Jito Blacklisted" severity="danger" />
                )}
                {tLatest!.is_sfdp && (
                  <WarningBadge text={`SFDP${tLatest!.sfdp_state ? ` (${tLatest!.sfdp_state})` : ""}`} severity="info" />
                )}
                {tLatest!.is_dz && (
                  <WarningBadge text="DoubleZero" severity="info" />
                )}
                {tLatest!.ineligible_reason && (
                  <WarningBadge text={`Ineligible: ${tLatest!.ineligible_reason}`} severity="warning" />
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <StatBlock
                  label="Jito Rank"
                  value={tLatest!.jito_overall_rank != null ? `${tLatest!.jito_overall_rank}` : "N/A"}
                  tooltip="Overall Jito ranking among validators."
                />
                <StatBlock
                  label="JIP-25 Rank"
                  value={tLatest!.jip25_rank != null ? `${tLatest!.jip25_rank}` : "N/A"}
                  tooltip="JIP-25 ranking for MEV distribution."
                />
                <StatBlock
                  label="Priority Fee Commission"
                  value={tLatest!.priority_fee_commission != null ? `${tLatest!.priority_fee_commission}%` : "N/A"}
                  tooltip="Commission on priority fee tips."
                />
                <StatBlock
                  label="Client Type"
                  value={getClientTypeName(tLatest!.client_type)}
                  sub={tLatest!.fd_scheduler_mode ? `Scheduler: ${tLatest!.fd_scheduler_mode}` : undefined}
                  tooltip="Validator client software type detected by Trillium."
                />
              </div>
            </div>
          )}

          {/* Section C: Performance Scores */}
          {hasTrillium && (tLatest!.build_time_score != null || tLatest!.vote_packing_score != null || tLatest!.non_vote_packing_score != null || tLatest!.ibrl_score != null) && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-blue-500 rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Performance Scores
                </div>
                <TrilliumBadge />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([
                  ["Build Time", tLatest!.build_time_score],
                  ["Vote Packing", tLatest!.vote_packing_score],
                  ["Non-Vote Packing", tLatest!.non_vote_packing_score],
                  ["IBRL", tLatest!.ibrl_score],
                ] as [string, number | null | undefined][]).map(([label, score]) => (
                  <div key={label} className="bg-[#0d1117] rounded-lg px-3 py-2">
                    <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">{label}</div>
                    <div className={`text-sm font-semibold ${
                      score == null ? "text-gray-500" :
                      score >= 80 ? "text-green-400" :
                      score >= 50 ? "text-yellow-400" : "text-red-400"
                    }`}>
                      {score != null ? score.toFixed(1) : "N/A"}
                    </div>
                    {score != null && (
                      <div className="mt-1">
                        <ProgressBar
                          value={score}
                          max={100}
                          color={score >= 80 ? "bg-green-500" : score >= 50 ? "bg-yellow-500" : "bg-red-500"}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section D: Stake Pool Distribution */}
          {hasTrillium && tLatest!.stake_pools && Object.keys(tLatest!.stake_pools).length > 0 && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-teal-500 rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Stake Pool Distribution
                </div>
                <TrilliumBadge />
              </div>
              <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                {(() => {
                  const pools = Object.entries(tLatest!.stake_pools!).sort(([, a], [, b]) => b - a).slice(0, 10);
                  const totalPool = tLatest!.total_from_stake_pools ?? pools.reduce((s, [, v]) => s + v, 0);
                  const direct = tLatest!.total_not_from_stake_pools;
                  return (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-[10px] font-mono">
                          <thead>
                            <tr className="text-gray-500 text-left">
                              <th className="pb-1 pr-4">Pool</th>
                              <th className="pb-1 pr-4 text-right">SOL</th>
                              <th className="pb-1 text-right">%</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pools.map(([name, sol]) => (
                              <tr key={name} className="text-gray-300 border-t border-gray-800/50">
                                <td className="py-1 pr-4 text-teal-400 truncate max-w-[200px]">{name}</td>
                                <td className="py-1 pr-4 text-right">{formatStake(sol)}</td>
                                <td className="py-1 text-right">{totalPool > 0 ? ((sol / totalPool) * 100).toFixed(1) : "0"}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="text-[9px] text-gray-500 mt-1.5 font-mono">
                        {formatStake(totalPool)} SOL from pools
                        {direct != null && <> · {formatStake(direct)} SOL direct</>}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Section E: Infrastructure */}
          {hasTrillium && (tLatest!.city || tLatest!.country || tLatest!.provider || tLatest!.authorized_voter || tLatest!.authorized_withdrawer) && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-gray-500 rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Infrastructure
                </div>
                <TrilliumBadge />
              </div>
              <div className="bg-[#0d1117] rounded-lg px-3 py-2 space-y-2">
                {(tLatest!.city || tLatest!.country || tLatest!.provider) && (
                  <div className="flex flex-wrap gap-3 text-[10px] font-mono">
                    {(tLatest!.city || tLatest!.country) && (
                      <span className="text-gray-400">
                        <span className="text-gray-600 text-[8px] uppercase mr-1">Location</span>
                        {[tLatest!.city, tLatest!.region, tLatest!.country].filter(Boolean).join(", ")}
                      </span>
                    )}
                    {tLatest!.provider && (
                      <span className="text-gray-400">
                        <span className="text-gray-600 text-[8px] uppercase mr-1">Provider</span>
                        {tLatest!.provider}
                      </span>
                    )}
                  </div>
                )}
                {tLatest!.authorized_voter && (
                  <InlineAddress label="Voter" value={tLatest!.authorized_voter} />
                )}
                {tLatest!.authorized_withdrawer && (
                  <InlineAddress label="Wdrw" value={tLatest!.authorized_withdrawer} />
                )}
              </div>
            </div>
          )}

          {/* Section F: Trillium Epoch History */}
          {trilliumData && trilliumData.epochRewards.length > 1 && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-orange-500 rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Trillium Epoch History
                </div>
                <span className="text-[8px] font-mono text-gray-600 bg-gray-800/50 px-1.5 py-0.5 rounded">
                  {trilliumData.epochRewards.length} epochs
                </span>
                <TrilliumBadge />
              </div>
              <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-[10px] font-mono">
                    <thead>
                      <tr className="text-gray-500 text-left">
                        <th className="pb-1 pr-4">Epoch</th>
                        <th className="pb-1 pr-4 text-right">Rewards</th>
                        <th className="pb-1 pr-4 text-right">MEV</th>
                        <th className="pb-1 pr-4 text-right">APY</th>
                        <th className="pb-1 text-right">Client</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...trilliumData.epochRewards].sort((a, b) => (b.epoch ?? 0) - (a.epoch ?? 0)).map((entry, i) => (
                        <tr key={entry.epoch ?? `idx-${i}`} className="text-gray-300 border-t border-gray-800/50">
                          <td className="py-1 pr-4 text-orange-400">E{entry.epoch ?? "?"}</td>
                          <td className="py-1 pr-4 text-right">{entry.rewards != null ? entry.rewards.toFixed(4) : "—"}</td>
                          <td className="py-1 pr-4 text-right">{entry.mev_earned != null ? entry.mev_earned.toFixed(4) : "—"}</td>
                          <td className="py-1 pr-4 text-right">{entry.compound_overall_apy != null ? `${entry.compound_overall_apy.toFixed(2)}%` : "—"}</td>
                          <td className="py-1 text-right text-gray-500">{getClientTypeName(entry.client_type)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* --- Alpenglow Live Sections (alpenglow only) --- */}
          {ag && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-orange-500 rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Revenue (live)
                </div>
                <span className="text-[8px] font-mono text-gray-600 bg-gray-800/50 px-1.5 py-0.5 rounded">
                  Alpenglow · 15m
                </span>
                <TrilliumBadge />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <StatBlock
                  label="Total Revenue"
                  value={ag.totalRev != null ? `${ag.totalRev.toFixed(4)} SOL` : "—"}
                  color="text-orange-400"
                  tooltip="Total revenue earned over the last 15-minute window (Alpenglow live)."
                />
                <StatBlock
                  label="Priority Fees"
                  value={ag.priorityFees != null ? `${ag.priorityFees.toFixed(4)} SOL` : "—"}
                  tooltip="Priority fees earned over the last 15-minute window."
                />
                <StatBlock
                  label="Tip Deposits"
                  value={ag.tipDeposits != null ? `${ag.tipDeposits.toFixed(4)} SOL` : "—"}
                  tooltip="Tip deposits received over the last 15-minute window."
                />
                <StatBlock
                  label="Rev / Block"
                  value={ag.revPerBlock != null ? `${ag.revPerBlock.toFixed(6)} SOL` : "—"}
                  tooltip="Average revenue per block produced."
                />
              </div>
            </div>
          )}

          {ag && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-[#14f195] rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Performance & Latency
                </div>
                <span className="text-[8px] font-mono text-gray-600 bg-gray-800/50 px-1.5 py-0.5 rounded">
                  Alpenglow · live
                </span>
                <TrilliumBadge />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <StatBlock
                  label="Avg Latency"
                  value={ag.avgLatency != null ? `${ag.avgLatency.toFixed(0)} ms` : "—"}
                  tooltip="Average vote latency in milliseconds (Alpenglow live)."
                />
                <StatBlock
                  label="Avg Slot Time"
                  value={ag.avgSlotMs != null ? `${ag.avgSlotMs.toFixed(0)} ms` : "—"}
                  tooltip="Average slot production time in milliseconds."
                />
                <StatBlock
                  label="Skip Rate"
                  value={ag.epochSkipRate != null ? `${ag.epochSkipRate.toFixed(2)}%` : "—"}
                  color={
                    ag.epochSkipRate == null
                      ? "text-gray-500"
                      : ag.epochSkipRate > 30
                        ? "text-red-400"
                        : ag.epochSkipRate > 10
                          ? "text-yellow-400"
                          : "text-green-400"
                  }
                  tooltip="Epoch skip rate over the live window."
                />
                <StatBlock
                  label="Blocks"
                  value={ag.blocks != null ? ag.blocks.toLocaleString() : "—"}
                  tooltip="Blocks produced in the live window."
                />
                <StatBlock
                  label="Votes Cast"
                  value={ag.votesCast != null ? ag.votesCast.toLocaleString() : "—"}
                  tooltip="Votes cast in the live window."
                />
                <StatBlock
                  label="Finality p50 (5m)"
                  value={agCluster?.finalityP50Ms5m != null ? `${agCluster.finalityP50Ms5m.toFixed(0)} ms` : "—"}
                  tooltip="Cluster-wide median finality lag over the last 5 minutes."
                />
                <StatBlock
                  label="Finality p95 (5m)"
                  value={agCluster?.finalityP95Ms5m != null ? `${agCluster.finalityP95Ms5m.toFixed(0)} ms` : "—"}
                  tooltip="Cluster-wide 95th percentile finality lag over the last 5 minutes."
                />
              </div>
            </div>
          )}

          {ag && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-gray-500 rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Infrastructure
                </div>
                <span className="text-[8px] font-mono text-gray-600 bg-gray-800/50 px-1.5 py-0.5 rounded">
                  Alpenglow · live
                </span>
                <TrilliumBadge />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <StatBlock
                  label="ASN"
                  value={ag.asName ?? "—"}
                  tooltip="Autonomous system / network provider name."
                />
                <StatBlock
                  label="Metro"
                  value={ag.metro ?? "—"}
                  tooltip="Metro area where the validator is hosted."
                />
                <StatBlock
                  label="Version"
                  value={ag.version ?? "—"}
                  tooltip="Reported software version."
                />
                <StatBlock
                  label="Client"
                  value={ag.clientType ?? "—"}
                  tooltip="Validator client type."
                />
                <StatBlock
                  label="BAM"
                  value={ag.isBam ? "Yes" : "No"}
                  color={ag.isBam ? "text-orange-400" : "text-white"}
                  tooltip="Whether the validator runs Jito BAM."
                />
              </div>
            </div>
          )}

          {/* Credits History Chart */}
          {v.epochCreditsHistory.length >= 2 && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-[#14f195] rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Credits History
                </div>
                <span className="text-[8px] font-mono text-gray-600 bg-gray-800/50 px-1.5 py-0.5 rounded">
                  {v.epochCreditsHistory.length} epochs
                </span>
              </div>
              <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                <CreditChart data={v.epochCreditsHistory} maxEpochCredits={networkStats.maxEpochCredits} />
              </div>
            </div>
          )}

          {/* TVC Batch Performance (5-min snapshots) */}
          {v.tvcBatches && v.tvcBatches.length >= 2 && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-[#9945ff] rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  TVC Batch Performance
                </div>
                <span className="text-[8px] font-mono text-gray-600 bg-gray-800/50 px-1.5 py-0.5 rounded">
                  {v.tvcBatches.length - 1} batches · 5min intervals
                </span>
              </div>
              <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                <TvcBatchChart batches={v.tvcBatches} />
              </div>
            </div>
          )}

          {/* Server-side epoch history (full page only) */}
          {serverEpochHistory && serverEpochHistory.length > 0 && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-4 bg-[#14f195] rounded-full flex-shrink-0" />
                <div className="text-gray-400 text-[10px] font-mono font-medium uppercase tracking-wider">
                  Epoch Performance History
                </div>
                <span className="text-[8px] font-mono text-gray-600 bg-gray-800/50 px-1.5 py-0.5 rounded">
                  {serverEpochHistory.length} epochs tracked
                </span>
              </div>
              <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-[10px] font-mono">
                    <thead>
                      <tr className="text-gray-500 text-left">
                        <th className="pb-1 pr-4">Epoch</th>
                        <th className="pb-1 pr-4">Credits</th>
                        <th className="pb-1 pr-4">Stake (SOL)</th>
                        <th className="pb-1 pr-4">Skip Rate</th>
                        <th className="pb-1">Commission</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...serverEpochHistory].reverse().map((entry) => (
                        <tr key={entry.epoch} className="text-gray-300 border-t border-gray-800/50">
                          <td className="py-1 pr-4 text-[#14f195]">E{entry.epoch}</td>
                          <td className="py-1 pr-4">{entry.credits.toLocaleString()}</td>
                          <td className="py-1 pr-4">{formatStake(entry.stake)}</td>
                          <td className="py-1 pr-4">{entry.skipRate !== null ? `${entry.skipRate.toFixed(2)}%` : "N/A"}</td>
                          <td className="py-1">{entry.commission}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Leader Slots Progress */}
          {v.leaderSlots > 0 && (
            <div className="mb-3">
              <div className="bg-[#0d1117] rounded-lg px-3 py-2">
                <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-1.5">Leader Slots</div>
                <div className="flex items-center gap-3 text-[10px] mb-1.5">
                  <span className="text-gray-400">
                    {v.blocksProduced.toLocaleString()} / {v.leaderSlots.toLocaleString()}
                  </span>
                  <span className="text-gray-600">
                    {v.skipRate !== null ? `${(100 - v.skipRate).toFixed(1)}% success` : ""}
                  </span>
                </div>
                <ProgressBar
                  value={v.blocksProduced}
                  max={v.leaderSlots}
                  color={
                    v.skipRate !== null && v.skipRate > 30
                      ? "bg-red-500"
                      : v.skipRate !== null && v.skipRate > 10
                        ? "bg-yellow-500"
                        : "bg-green-500"
                  }
                />
              </div>
            </div>
          )}

          {/* Inline Stake Form */}
          {stakingEnabled && showStakeForm && (
            <div className="mt-2">
              <StakeForm
                votePubkey={v.votePubkey}
                validatorName={v.name || v.votePubkey.slice(0, 12) + "..."}
                commission={v.commission}
                estimatedAPY={v.estimatedAPY}
                inSuperminority={v.inSuperminority}
                onClose={() => setShowStakeForm(false)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
