"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Card } from "@/components/ui/ui-kit/components/card";
import { DetailItem, DetailList } from "@/components/ui/ui-kit/components/detail-list";
import { EmptyState } from "@/components/ui/ui-kit/components/feedback-state";
import { Label } from "@/components/ui/ui-kit/components/label";
import { SearchInput } from "@/components/ui/ui-kit/components/search-input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/ui-kit/components/sheet";
import { isReviewStale } from "@/lib/metric-tones";
import type { PoolCatalogueEntry } from "@/lib/pools";
import { POOL_PROFILES } from "@/lib/pool-profiles";
import { formatCompactNumber } from "@/lib/ui-format";

type PoolStats = Record<string, { totalSol: number; validatorCount: number; epoch: number } | null>;

const exactSol = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function external(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try { return new URL(url).protocol === "https:" ? url : undefined; } catch { return undefined; }
}

/** The drawer content. The title is the drawer name; the pool label is the line below it. */
export function CriteriaSheetBody({ entry }: { entry: PoolCatalogueEntry }) {
  return (
    <>
        <SheetHeader>
          <SheetTitle>Delegation criteria</SheetTitle>
          <SheetDescription>{entry.label}</SheetDescription>
        </SheetHeader>
        <p className="m-0 body-sm text-muted-foreground">{entry.criteriaTotal} tracked criteria. The pool may have additional requirements.</p>
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {entry.criteria?.map((criterion, index) => {
            const label = criterion.id.replaceAll("_", " ");
            const source = external(criterion.sourceUrl);
            return (
              <li key={criterion.id} className="flex items-baseline gap-3 border-b border-neutral-200 pb-2 body-sm">
                <span className="caption font-mono text-subtle-foreground">{String(index + 1).padStart(2, "0")}</span>
                {source ? <a href={source} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{label}</a> : <span>{label}</span>}
              </li>
            );
          })}
        </ol>
        <div className="mt-auto flex flex-col gap-1 caption text-subtle-foreground">
          <p className="m-0">{entry.criteriaCounts.auto} automated · {entry.criteriaCounts.attested} attested · {entry.criteriaCounts.human} manually reviewed</p>
          <p className="m-0">Criteria reviewed {entry.oldestVerifiedAt}</p>
        </div>
    </>
  );
}

function CriteriaSheet({ entry }: { entry: PoolCatalogueEntry }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="tertiary" className="w-full">
          {entry.criteriaTotal} tracked criteria · View criteria<span className="sr-only"> for {entry.label}</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" closeLabel="Close criteria" className="w-full sm:w-[480px]">
        <CriteriaSheetBody entry={entry} />
      </SheetContent>
    </Sheet>
  );
}

function PoolCard({ entry, index, stats, checkedAt }: { entry: PoolCatalogueEntry; index: number; stats: PoolStats | null; checkedAt: number }) {
  const profile = POOL_PROFILES[entry.pool];
  const site = external(profile?.website);
  const docs = external(profile?.docs);
  const apply = external(entry.applicationUrl);
  const stale = isReviewStale(entry.oldestVerifiedAt, checkedAt);
  const poolStats = stats?.[entry.pool];
  const statFallback = stats === null ? "…" : "—";
  const logoShape = profile?.logoShape;
  return (
    <Card className="gap-3">
      <Link href={`/mainnet/pools/${entry.pool}`} className="flex min-w-0 items-center gap-3 text-foreground no-underline">
        <span className={`flex h-12 shrink-0 items-center justify-center ${logoShape ? "w-[100px]" : "w-12"}`}>
          {profile?.logo && (
            <Image
              src={profile.logo}
              alt={`${entry.label} logo`}
              width={logoShape ? 100 : 48}
              height={48}
              className={`size-full object-contain${logoShape === "wordmark" ? " invert" : ""}`}
              unoptimized
              loading={index < 3 ? "eager" : "lazy"}
              fetchPriority={index < 3 ? "high" : undefined}
              decoding="async"
            />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <h2 className="m-0 headline-4">{entry.label.replace(/\s*\(.*\)$/, "")}</h2>
          <span className="caption text-subtle-foreground">{profile?.symbol ?? entry.kind} · {entry.kind === "program" ? "Delegation program" : "Stake pool"}</span>
        </span>
      </Link>
      <p className="m-0 body-sm text-muted-foreground">{profile?.description ?? "Explore this pool’s delegation criteria and participation information."}</p>
      <DetailList orientation="horizontal" aria-label={`On-chain statistics for ${entry.label}`}>
        <DetailItem label="TVL">
          <span title={poolStats ? `${exactSol.format(poolStats.totalSol)} SOL` : undefined}>{poolStats ? `${formatCompactNumber(poolStats.totalSol)} SOL` : statFallback}</span>
        </DetailItem>
        <DetailItem label="Validators">{poolStats ? poolStats.validatorCount.toLocaleString("en-US") : statFallback}</DetailItem>
      </DetailList>
      <div className="flex flex-col gap-0.5">
        <span className="overline-text text-disabled-foreground">Validator participation</span>
        <strong className="body-sm-medium">{entry.application === "form" ? "Application process" : entry.application === "invite" ? "By invitation" : "See delegation criteria"}</strong>
      </div>
      <div className="flex flex-wrap gap-2">
        {site && site !== docs && site !== apply && <Button asChild variant="text" size="small"><a href={site} target="_blank" rel="noopener noreferrer">Website</a></Button>}
        {docs && <Button asChild variant="text" size="small"><a href={docs} target="_blank" rel="noopener noreferrer">Documentation</a></Button>}
        {apply && apply !== docs && <Button asChild variant="text" size="small"><a href={apply} target="_blank" rel="noopener noreferrer">Participation details</a></Button>}
      </div>
      {/* Above the buttons: the text below the buttons has the same height in each card, so the buttons of a row line up. */}
      {profile?.unverified && <p className="m-0 caption text-subtle-foreground">Website status unverified. Confirm current terms with the pool.</p>}
      <div className="mt-auto flex flex-col gap-2">
        <Button asChild variant="secondary" className="w-full"><Link href={`/mainnet/pools/${entry.pool}`}>View pool profile</Link></Button>
        <CriteriaSheet entry={entry} />
      </div>
      <div className="flex flex-col gap-1 caption text-subtle-foreground">
        <span className="flex flex-wrap items-center gap-2">
          Criteria reviewed {entry.oldestVerifiedAt}
          {stale && <Badge tone="warning" size="small">Needs review</Badge>}
        </span>
      </div>
    </Card>
  );
}

export default function PoolCatalogueTable({ catalogue }: { catalogue: PoolCatalogueEntry[] }) {
  const searchId = useId();
  const [stats, setStats] = useState<PoolStats | null>(null);
  const [query, setQuery] = useState("");
  const [checkedAt] = useState(() => Date.now());
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/pools/stats", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then(body => setStats(body.stats))
      .catch(() => { if (!controller.signal.aborted) setStats({}); });
    return () => controller.abort();
  }, []);
  const entries = catalogue.filter(entry => `${entry.label} ${POOL_PROFILES[entry.pool]?.description ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  if (!catalogue.length) return <EmptyState title="No pools in the catalogue." />;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="m-0 body-sm text-muted-foreground">{entries.length} {entries.length === 1 ? "pool or delegation program" : "pools & delegation programs"}</p>
        <div className="flex w-full flex-col gap-1.5 sm:w-80">
          <Label htmlFor={searchId}>Search pools</Label>
          <SearchInput id={searchId} placeholder="Name or description" value={query} onValueChange={setQuery} clearLabel="Clear" />
        </div>
      </div>
      {entries.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry, index) => <PoolCard key={entry.pool} entry={entry} index={index} stats={stats} checkedAt={checkedAt} />)}
        </div>
      ) : (
        <EmptyState title="No matching pools. Try another name." />
      )}
    </div>
  );
}
