"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PoolCatalogueEntry } from "@/lib/pools";
import { POOL_PROFILES } from "@/lib/pool-profiles";

type PoolStats = Record<string, { totalSol: number; validatorCount: number; epoch: number } | null>;

const compactSol = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const exactSol = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function external(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try { return new URL(url).protocol === "https:" ? url : undefined; } catch { return undefined; }
}

export default function PoolCatalogueTable({ catalogue }: { catalogue: PoolCatalogueEntry[] }) {
  const [stats, setStats] = useState<PoolStats | null>(null);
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
  const [selected, setSelected] = useState<PoolCatalogueEntry | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!selected) return;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [selected]);
  const [query, setQuery] = useState("");
  const [checkedAt] = useState(() => Date.now());
  const entries = catalogue.filter(entry => `${entry.label} ${POOL_PROFILES[entry.pool]?.description ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  if (!catalogue.length) return <p className="text-muted text-sm">No pools in the catalogue.</p>;
  return <div>
    <div className="pool-catalogue-toolbar"><p>{entries.length} {entries.length === 1 ? "pool or delegation program" : "pools & delegation programs"}</p><div className="pool-catalogue-search"><label htmlFor="pool-search">Search pools</label><div><input id="pool-search" type="search" placeholder="Name or description" value={query} onChange={event => setQuery(event.target.value)} />{query && <button type="button" onClick={() => setQuery("")}>Clear</button>}</div></div></div>
    <div className="pool-card-grid">{entries.map((entry, index) => {
      const profile = POOL_PROFILES[entry.pool];
      const site = external(profile?.website);
      const docs = external(profile?.docs);
      const apply = external(entry.applicationUrl);
      const stale = (checkedAt - Date.parse(`${entry.oldestVerifiedAt}T00:00:00Z`)) / 86400000 > 90;
      const poolStats = stats?.[entry.pool];
      const statFallback = stats === null ? "…" : "—";
      return <article key={entry.pool} className="pool-card">
        <Link href={`/mainnet/pools/${entry.pool}`} className="pool-card-heading">
          <div className={`pool-logo${entry.pool === "firedancer" ? " pool-logo-wide" : entry.pool === "doublezero" ? " pool-logo-wordmark" : ""}`}>
            {profile?.logo && <Image src={profile.logo} alt={`${entry.label} logo`} width={["firedancer", "doublezero"].includes(entry.pool) ? 100 : 48} height={48} unoptimized loading={index < 3 ? "eager" : "lazy"} fetchPriority={index < 3 ? "high" : undefined} decoding="async" />}
          </div>
          <div><h2>{entry.label.replace(/\s*\(.*\)$/, "")}</h2><span>{profile?.symbol ?? entry.kind} · {entry.kind === "program" ? "Delegation program" : "Stake pool"}</span></div>
        </Link>
        <p className="pool-description">{profile?.description ?? "Explore this pool’s delegation criteria and participation information."}</p>
        <div className="pool-card-stats" aria-label={`On-chain statistics for ${entry.label}`}>
          <div><span>TVL</span><strong title={poolStats ? `${exactSol.format(poolStats.totalSol)} SOL` : undefined}>{poolStats ? `${compactSol.format(poolStats.totalSol)} SOL` : statFallback}</strong></div>
          <div><span>Validators</span><strong>{poolStats ? poolStats.validatorCount.toLocaleString("en-US") : statFallback}</strong></div>
        </div>
        <div className="pool-participation"><span>Validator participation</span><strong>{entry.application === "form" ? "Application process" : entry.application === "invite" ? "By invitation" : "See delegation criteria"}</strong></div>
        <div className="pool-card-links">
          {site && site !== docs && site !== apply && <a href={site} target="_blank" rel="noopener noreferrer">Website</a>}
          {docs && <a href={docs} target="_blank" rel="noopener noreferrer">Documentation</a>}
          {apply && apply !== docs && <a href={apply} target="_blank" rel="noopener noreferrer">Participation details</a>}
        </div>
        <Link href={`/mainnet/pools/${entry.pool}`} className="pool-card-detail-link">View pool profile</Link>
        <button type="button" className="pool-criteria-trigger" aria-haspopup="dialog" aria-label={`View criteria for ${entry.label}`} onClick={() => setSelected(entry)}>
          <span>{entry.criteriaTotal} tracked criteria</span><span className="pool-criteria-action">View criteria</span>
        </button>
        <footer><span className={stale ? "text-amber-700" : ""}>Criteria reviewed {entry.oldestVerifiedAt}{stale ? " · Needs review" : ""}</span>{profile?.unverified && <span>Website status unverified. Confirm current terms with the pool.</span>}</footer>
      </article>;
    })}</div>
    <dialog ref={dialogRef} className="pool-criteria-dialog" aria-labelledby="pool-criteria-title" onClose={() => setSelected(null)} onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialogRef.current?.close();
    }}>
      {selected && <>
        <header className="pool-criteria-dialog-header">
          <div><p>Delegation criteria</p><h2 id="pool-criteria-title">{selected.label}</h2></div>
          <button type="button" aria-label="Close criteria" onClick={() => dialogRef.current?.close()}>×</button>
        </header>
        <p className="pool-criteria-intro">{selected.criteriaTotal} tracked criteria. The pool may have additional requirements.</p>
        <ul className="pool-criteria-list">{selected.criteria?.map((criterion, index) => <li key={criterion.id}>
          <span className="pool-criterion-number">{String(index + 1).padStart(2, "0")}</span>
          {external(criterion.sourceUrl) ? <a href={external(criterion.sourceUrl)} target="_blank" rel="noopener noreferrer"><span>{criterion.id.replaceAll("_", " ")}</span></a> : <span>{criterion.id.replaceAll("_", " ")}</span>}
        </li>)}</ul>
        <footer className="pool-criteria-dialog-footer">
          <p>{selected.criteriaCounts.auto} automated · {selected.criteriaCounts.attested} attested · {selected.criteriaCounts.human} manually reviewed</p>
          <p>Criteria reviewed {selected.oldestVerifiedAt}</p>
        </footer>
      </>}
    </dialog>
    {!entries.length && <p className="text-muted py-8">No matching pools. Try another name.</p>}
  </div>;
}
