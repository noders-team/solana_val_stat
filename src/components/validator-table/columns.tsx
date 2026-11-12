"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { ChangeCell, RankCell } from "@/components/ui/ui-kit/components/data-table-cells";
import { StatusChip, type StatusChipMap } from "@/components/ui/ui-kit/components/status-chip";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/ui-kit/components/tooltip";
import { cn } from "@/components/ui/ui-kit/lib/utils";
import MetricBar from "@/components/local-ui/MetricBar";
import ValidatorAvatar from "@/components/ValidatorAvatar";
import { apyTone, commissionTone, skipRateTone, toneTextClass, tvcTone } from "@/lib/metric-tones";
import type { Network } from "@/lib/networks";
import type { NetworkStats, ValidatorData } from "@/lib/types";
import { formatCompactStake, truncateKey } from "@/lib/ui-format";
import { locationOf } from "@/lib/validator-filters";
import { isValidatorVersionOutdated, referenceVersionForClient } from "@/lib/validator-versions";
import { validatorProfileHref } from "@/lib/validators-search";

export type ValidatorColumnOptions = {
  /** The network of the validator page links. */
  network: Network;
  creditMode: NetworkStats["creditMode"];
  pageIndex: number;
  pageSize: number;
  /** The latest version of each client (NetworkStats.latestVersions). */
  referenceVersions: string[];
};

type Column = ColumnDef<ValidatorData, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the kit DataTable takes ColumnDef<TData, any>.

const STATUS_MAP: StatusChipMap = {
  active: { tone: "success", label: "active" },
  delinquent: { tone: "error", label: "delinquent" },
};

const WAITING_TEXT = "Waiting for enough of the epoch to measure vote efficiency";
const APY_TITLE = "Estimated annual inflation yield for delegators: inflation × (supply ÷ staked SOL) × vote performance × (1 − commission). Excludes MEV and block rewards.";

// The kit hideBelow stops at 2xl (1536 px). These columns show from 1920 px, so that the table fits its box from a 1440 px window.
// The th and the td get the classes; the cards below 768 px still show the values.
const WIDE_ONLY = "hidden min-[120rem]:table-cell";

/** Delinquent rows show their content at 60 % opacity. */
function dim(v: ValidatorData) {
  return v.delinquent ? "opacity-60" : undefined;
}

/** A null value becomes undefined: with sortUndefined "last", TanStack sorts it after the values in both directions. */
function sortValue(value: number | null) {
  return value ?? undefined;
}

function Dash({ v }: { v: ValidatorData }) {
  return <span className={cn("text-subtle-foreground", dim(v))}>-</span>;
}

function ValidatorCell({ v, network }: { v: ValidatorData; network: Network }) {
  const location = locationOf(v.dataCenterKey);
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", dim(v))}>
      <ValidatorAvatar url={v.avatarUrl} name={v.name} size={28} />
      <div className="flex min-w-0 flex-col">
        <div className="flex min-w-0 items-center gap-1.5">
          {/* A row click opens the same page. The link adds Cmd-click and a middle click (a new tab). The row is the tab stop. */}
          <Link href={validatorProfileHref(network, v.nodePubkey)} tabIndex={-1} className="truncate body-sm-medium text-foreground hover:underline">
            {v.name || truncateKey(v.votePubkey)}
          </Link>
          {v.inSuperminority && (
            <Badge tone="warning" size="small" title="In superminority (top 33% stake)" className="shrink-0">SM</Badge>
          )}
          {/* validators.app total_score, max 13: https://www.validators.app/faq ("How Does the Validator Score V1 Work?"). */}
          {v.totalScore !== null && v.totalScore >= 8 && <Badge size="small" title={`validators.app score: ${v.totalScore} of 13`} className="shrink-0">{v.totalScore}</Badge>}
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="shrink-0 caption font-mono text-subtle-foreground">{truncateKey(v.votePubkey)}</span>
          {location && <span className="truncate caption text-subtle-foreground">{location}</span>}
        </div>
      </div>
    </div>
  );
}

function versionClass(version: string, referenceVersions: string[]) {
  if (isValidatorVersionOutdated(version, referenceVersions)) return "text-status-warning";
  if (referenceVersionForClient(version, referenceVersions)) return "text-primary";
  return "text-muted-foreground";
}

/**
 * The columns of the validator directory. Version and Status do not sort.
 * Each width is the header (16 px padding, the sort icon) or the widest value, measured in Chrome, plus about 4 px.
 * All columns together stay at 1425 px or less: the table box of a 1920 px window is 1440 px.
 */
export function validatorColumns({ network, creditMode, pageIndex, pageSize, referenceVersions }: ValidatorColumnOptions): Column[] {
  const weighted = creditMode === "stake-weighted";

  const apy: Column = {
    id: "estimatedAPY",
    accessorFn: v => sortValue(v.estimatedAPY),
    header: () => <span title={APY_TITLE}>Est. APY</span>,
    enableSorting: true,
    sortUndefined: "last",
    cell: ({ row: { original: v } }) =>
      v.estimatedAPY === null ? (
        <Dash v={v} />
      ) : (
        <span className={cn("subtitle-2", toneTextClass(apyTone(v.estimatedAPY)), dim(v))}>{v.estimatedAPY.toFixed(2)}%</span>
      ),
    meta: { width: 128, align: "right", hideBelow: "sm" },
  };

  // Raw vote credits and their epoch-over-epoch change. On stake-weighted clusters credits scale with stake, so the
  // number and its trend compare stake, not voting; Vote efficiency is the comparable metric there and the column is left out.
  const credits: Column = {
    id: "currentEpochCredits",
    accessorKey: "currentEpochCredits",
    header: "Credits",
    enableSorting: true,
    cell: ({ row: { original: v } }) => (
      <span className={cn("inline-flex items-baseline justify-end gap-1", dim(v))}>
        <span className="font-mono">{v.currentEpochCredits.toLocaleString("en-US")}</span>
        {v.previousEpochCredits > 0 && (
          // The change of the last completed epoch against the epoch before it, as a ratio.
          <ChangeCell
            percent
            value={(v.epochCredits - v.previousEpochCredits) / v.previousEpochCredits}
            title={`Last completed: ${v.epochCredits.toLocaleString("en-US")} vs prev: ${v.previousEpochCredits.toLocaleString("en-US")}`}
            className="caption"
          />
        )}
      </span>
    ),
    meta: { width: 164, align: "right", headerClassName: WIDE_ONLY, cellClassName: WIDE_ONLY, hideInCard: true },
  };

  return [
    {
      id: "voteCreditsRank",
      accessorKey: "voteCreditsRank",
      header: "#",
      enableSorting: true,
      // row.index is the index in data, so the place comes from the rows of the page.
      cell: ({ row, table }) => {
        const place = table.getRowModel().rows.findIndex(pageRow => pageRow.id === row.id);
        return <RankCell rank={pageIndex * pageSize + place + 1} className={dim(row.original)} />;
      },
      meta: { width: 78, align: "center", hideBelow: "sm", hideInCard: true },
    },
    {
      id: "name",
      accessorFn: v => v.name || v.votePubkey,
      header: "Validator",
      enableSorting: true,
      cell: ({ row: { original: v } }) => <ValidatorCell v={v} network={network} />,
      meta: { width: 200 },
    },
    {
      id: "activatedStake",
      accessorKey: "activatedStake",
      header: "Stake",
      enableSorting: true,
      cell: ({ row: { original: v } }) => <span className={cn("font-mono", dim(v))}>{formatCompactStake(v.activatedStake)}</span>,
      meta: { width: 108, align: "right", hideBelow: "sm" },
    },
    {
      id: "stakePercent",
      accessorKey: "stakePercent",
      header: "Stake %",
      enableSorting: true,
      cell: ({ row: { original: v } }) => <span className={dim(v)}>{v.stakePercent.toFixed(3)}%</span>,
      meta: { width: 126, align: "right", headerClassName: WIDE_ONLY, cellClassName: WIDE_ONLY, hideInCard: true },
    },
    {
      id: "commission",
      accessorKey: "commission",
      header: "Comm.",
      enableSorting: true,
      cell: ({ row: { original: v } }) => (
        <span className={cn("subtitle-2", toneTextClass(commissionTone(v.commission)), dim(v))}>{v.commission}%</span>
      ),
      meta: { width: 118, align: "right", hideBelow: "sm" },
    },
    apy,
    {
      id: "tvcPercent",
      accessorFn: v => sortValue(v.tvcPercent),
      header: weighted ? "Vote efficiency" : "TVC %",
      enableSorting: true,
      sortUndefined: "last",
      cell: ({ row: { original: v } }) => {
        if (v.tvcPercent !== null) {
          return <span className={cn("subtitle-2", toneTextClass(tvcTone(v.tvcPercent)), dim(v))}>{v.tvcPercent.toFixed(1)}%</span>;
        }
        if (!weighted) return <Dash v={v} />;
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className={cn("text-subtle-foreground", dim(v))}>-</span>
            </TooltipTrigger>
            <TooltipContent>{WAITING_TEXT}</TooltipContent>
          </Tooltip>
        );
      },
      meta: { width: weighted ? 172 : 116, align: "right", hideBelow: "md" },
    },
    ...(weighted ? [] : [credits]),
    {
      id: "skipRate",
      accessorFn: v => sortValue(v.skipRate),
      header: "Skip Rate",
      enableSorting: true,
      sortUndefined: "last",
      cell: ({ row: { original: v } }) => <MetricBar value={v.skipRate} tone={skipRateTone(v.skipRate)} className={dim(v)} />,
      meta: { width: 152, hideBelow: "md" },
    },
    {
      id: "softwareVersion",
      accessorKey: "softwareVersion",
      header: "Version",
      cell: ({ row: { original: v } }) =>
        v.softwareVersion ? (
          <span className={cn("caption font-mono", versionClass(v.softwareVersion, referenceVersions), dim(v))}>{v.softwareVersion}</span>
        ) : (
          <Dash v={v} />
        ),
      meta: { width: 116, headerClassName: WIDE_ONLY, cellClassName: WIDE_ONLY, hideInCard: true },
    },
    {
      id: "status",
      accessorFn: v => (v.delinquent ? "delinquent" : "active"),
      header: "Status",
      cell: ({ row: { original: v } }) => (
        <StatusChip status={v.delinquent ? "delinquent" : "active"} map={STATUS_MAP} className={dim(v)} />
      ),
      meta: { width: 116 },
    },
  ];
}
