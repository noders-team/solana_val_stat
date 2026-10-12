"use client";

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Button } from "@/components/ui/ui-kit/components/button";
import { DataTable } from "@/components/ui/ui-kit/components/data-table";
import { EmptyState, ErrorState } from "@/components/ui/ui-kit/components/feedback-state";
import { Label } from "@/components/ui/ui-kit/components/label";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { SearchInput } from "@/components/ui/ui-kit/components/search-input";
import { Skeleton } from "@/components/ui/ui-kit/components/skeleton";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";
import ValidatorAvatar from "@/components/ValidatorAvatar";

type Member = { voteAccount: string; identity: string | null; name: string | null; avatarUrl: string | null; activeSol: number; transientSol: number };
type Result = { status: "available" | "unavailable" | "unsupported"; epoch?: number; totalSol?: number; members?: Member[] };
type Column = ColumnDef<Member, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the kit DataTable takes ColumnDef<TData, any>.

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const PAGE = 25;

function MemberCell({ v }: { v: Member }) {
  const displayName = v.name || v.identity || v.voteAccount;
  const link = "truncate body-sm-medium text-foreground hover:underline";
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <ValidatorAvatar url={v.avatarUrl} name={displayName} size={28} />
      <div className="flex min-w-0 flex-col">
        {v.identity ? (
          <Link className={link} href={`/mainnet/validator/${v.identity}`} aria-label={`Open validator ${displayName}`}>{displayName}</Link>
        ) : (
          <a className={link} href={`https://explorer.solana.com/address/${v.voteAccount}`} target="_blank" rel="noopener noreferrer" aria-label={`Open vote account ${v.voteAccount} in Solana Explorer`}>{displayName}</a>
        )}
        <span className="truncate caption font-mono text-subtle-foreground">{v.voteAccount}</span>
      </div>
    </div>
  );
}

const COLUMNS: Column[] = [
  { id: "name", header: "Validator", enableSorting: true, cell: ({ row }) => <MemberCell v={row.original} /> },
  { id: "activeSol", header: "Active SOL", enableSorting: true, cell: ({ row }) => number.format(row.original.activeSol), meta: { width: 160, align: "right" } },
  { id: "transientSol", header: "Transient SOL", enableSorting: true, cell: ({ row }) => number.format(row.original.transientSol), meta: { width: 160, align: "right" } },
];

export default function PoolMembers({ pool }: { pool: string }) {
  const searchId = useId();
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const [sorting, setSorting] = useState<SortingState>([{ id: "activeSol", desc: true }]);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/pools/detail/${encodeURIComponent(pool)}`, { signal: controller.signal }).then(async response => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Unable to load validators.");
      setResult(body);
    }).catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [pool, attempt]);

  // The table gets sorted and sliced rows (manual sorting), because "Show more" pages the sorted list.
  const members = useMemo(() => {
    const [{ id, desc }] = sorting;
    const list = (result?.members ?? []).filter(v => `${v.name ?? ""} ${v.voteAccount} ${v.identity ?? ""}`.toLowerCase().includes(query.toLowerCase()));
    list.sort((a, b) => {
      const comparison = id === "name" ? (a.name ?? a.voteAccount).localeCompare(b.name ?? b.voteAccount) : a[id as "activeSol" | "transientSol"] - b[id as "activeSol" | "transientSol"];
      return desc ? -comparison : comparison;
    });
    return list;
  }, [result, sorting, query]);
  const visible = useMemo(() => members.slice(0, visibleCount), [members, visibleCount]);

  if (!result && !error) {
    return (
      <div role="status" aria-busy="true" className="flex flex-col gap-4">
        <span className="sr-only">Loading on-chain membership…</span>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard loading /><StatCard loading /><StatCard loading />
        </div>
        <Skeleton height={240} shape="rect" />
      </div>
    );
  }
  if (error) {
    return <ErrorState title={error} action={<Button variant="tertiary" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry</Button>} />;
  }
  if (result && result.status !== "available") {
    return (
      <Alert tone="info">
        {result.status === "unsupported"
          ? "This program’s participant list is not covered by the SPL stake-pool index. A verified roster is not yet available in SolStat."
          : "This pool was not found in the current SPL stake-pool index. Its membership is unavailable; this does not mean it has no validators."}
      </Alert>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard label="Listed validators" value={result?.members?.length} />
        <StatCard label="Total pool SOL" value={number.format(result?.totalSol ?? 0)} />
        <StatCard label="Pool update epoch" value={result?.epoch} />
      </div>
      <Panel title={<>Participating validators <span className="text-muted-foreground">{result?.members?.length}</span></>}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="m-0 body-sm text-muted-foreground">{query ? `${members.length} matching validators` : "Sorted by active delegation"}</p>
          <div className="flex w-full flex-col gap-1.5 sm:w-80">
            <Label htmlFor={searchId}>Search validators</Label>
            <SearchInput id={searchId} placeholder="Name or address" value={query} onValueChange={value => { setQuery(value); setVisibleCount(PAGE); }} clearLabel="Clear" />
          </div>
        </div>
        <DataTable
          columns={COLUMNS}
          data={visible}
          getRowId={v => v.voteAccount}
          caption="Participating validators"
          manualSorting
          sorting={sorting}
          onSortingChange={next => { setSorting(next); setVisibleCount(PAGE); }}
          cardsBelow="md"
          empty={<EmptyState title={result?.members?.length ? "No matching validators." : "No validators listed in this pool account."} />}
        />
        {members.length > visibleCount && (
          <Button variant="tertiary" className="self-center" onClick={() => setVisibleCount(count => count + PAGE)}>
            Show more validators ({Math.min(visibleCount, members.length)} of {members.length})
          </Button>
        )}
        <p className="m-0 caption text-subtle-foreground">On-chain list, including validators with no active delegation. Names and logos come from the latest local snapshot. Rows without a known validator identity open the vote account in Solana Explorer.</p>
      </Panel>
    </div>
  );
}
