"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { PoolVerdict, VerdictStatus } from "solana-pool-fit";
import { DataTable } from "@/components/ui/ui-kit/components/data-table";
import { EmptyState } from "@/components/ui/ui-kit/components/feedback-state";
import { StatusChip, type StatusChipMap } from "@/components/ui/ui-kit/components/status-chip";
import { criterionTitle } from "@/lib/pool-criteria";
import { isReviewStale } from "@/lib/metric-tones";
import { formatSol } from "@/lib/ui-format";

type Column = ColumnDef<PoolVerdict, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the kit DataTable takes ColumnDef<TData, any>.

const STATUS_MAP: StatusChipMap = {
  in: { tone: "success", label: "Listed in pool" },
  eligible: { tone: "info", label: "Potentially eligible" },
  blocked: { tone: "error", label: "Criteria not met" },
  closed: { tone: "neutral", label: "Closed" },
  unknown: { tone: "neutral", label: "Needs review" },
} satisfies Record<VerdictStatus, { tone: "success" | "info" | "error" | "neutral"; label: string }>;

function readableRequired(value: string): string {
  const match = /^(<=|>=|==|<|>)\s*(-?[\d.]+)$/.exec(value);
  if (!match) return value;
  const amount = Number(match[2]).toLocaleString("en-US");
  return ({ "<=": "at most", ">=": "at least", "==": "exactly", "<": "less than", ">": "more than" } as Record<string, string>)[match[1]] + ` ${amount}`;
}

function StatusCell({ verdict }: { verdict: PoolVerdict }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <StatusChip status={verdict.status} map={STATUS_MAP} />
      {verdict.status === "in" && verdict.activeStakeSol !== undefined && (
        <span className="caption text-muted-foreground">{formatSol(verdict.activeStakeSol)} SOL active</span>
      )}
    </div>
  );
}

function DetailsCell({ verdict }: { verdict: PoolVerdict }) {
  const { failed, unmeasured } = verdict;
  if (failed.length === 0 && unmeasured.length === 0 && !verdict.requiresApplication) {
    return <span className="caption text-subtle-foreground">—</span>;
  }
  return (
    <div className="flex flex-col gap-1 py-2 caption">
      {failed.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {failed.map(f => (
            <li key={f.criterionId} className="text-status-error">
              <span className="text-foreground">{criterionTitle(f.criterionId)}:</span> required {readableRequired(f.required)}; current{" "}
              {f.actual === undefined || f.actual === null ? "not available" : String(f.actual)}{" "}
              <a href={f.sourceUrl} target="_blank" rel="noreferrer" className="text-muted-foreground underline hover:text-foreground">source</a>
            </li>
          ))}
        </ul>
      )}
      {/* What SolStat did not check, spelled out by field name rather than folded into "eligible". */}
      {unmeasured.length > 0 && (
        <p className="m-0 text-muted-foreground">Not measured ({unmeasured.length}): {unmeasured.map(u => criterionTitle(u.field)).join(", ")}</p>
      )}
      {verdict.requiresApplication && (
        <p className="m-0 text-status-warning">
          Requires application
          {verdict.applicationUrl && (
            <>
              {" — "}
              <a href={verdict.applicationUrl} target="_blank" rel="noreferrer" className="underline">apply</a>
            </>
          )}
        </p>
      )}
    </div>
  );
}

function VerifiedCell({ oldestVerifiedAt }: { oldestVerifiedAt: string }) {
  const stale = isReviewStale(oldestVerifiedAt);
  return (
    <span className={stale ? "caption text-status-warning" : "caption text-muted-foreground"}>
      {oldestVerifiedAt}
      {stale && <span className="ml-1">stale</span>}
    </span>
  );
}

const COLUMNS: Column[] = [
  { id: "pool", header: "Pool", cell: ({ row }) => <span className="text-foreground">{row.original.label}</span>, meta: { width: 160 } },
  { id: "status", header: "Status", cell: ({ row }) => <StatusCell verdict={row.original} />, meta: { width: 180 } },
  { id: "details", header: "Details", cell: ({ row }) => <DetailsCell verdict={row.original} />, meta: { cellClassName: "whitespace-normal" } },
  { id: "verified", header: "Verified", cell: ({ row }) => <VerifiedCell oldestVerifiedAt={row.original.oldestVerifiedAt} />, meta: { width: 140 } },
];

export default function PoolVerdictTable({ verdicts }: { verdicts: PoolVerdict[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      data={verdicts}
      getRowId={v => v.pool}
      caption="Stake pool eligibility"
      cardsBelow="md"
      empty={<EmptyState title="No pool channels in the registry." />}
    />
  );
}
