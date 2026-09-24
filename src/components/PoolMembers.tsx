"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import BrandLoader from "@/components/BrandLoader";

type Member = { voteAccount: string; identity: string | null; name: string | null; avatarUrl: string | null; activeSol: number; transientSol: number };
type Result = { status: "available" | "unavailable" | "unsupported"; epoch?: number; totalSol?: number; members?: Member[] };
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function MemberAvatar({ url, name }: { url: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  return <span className="pool-member-avatar" aria-hidden="true">
    {url && !failed ? <img src={url} alt="" onError={() => setFailed(true)} /> : <span>{name.charAt(0).toUpperCase()}</span>}
  </span>;
}

export default function PoolMembers({ pool }: { pool: string }) {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [visibleCount, setVisibleCount] = useState(25);
  const [sort, setSort] = useState<{ key: "name" | "activeSol" | "transientSol"; ascending: boolean }>({ key: "activeSol", ascending: false });
  function changeSort(key: typeof sort.key) { setSort(current => ({ key, ascending: current.key === key ? !current.ascending : key === "name" })); setVisibleCount(25); }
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
  const members = result?.members?.filter(v => `${v.name ?? ""} ${v.voteAccount} ${v.identity ?? ""}`.toLowerCase().includes(query.toLowerCase())) ?? [];
  members.sort((a, b) => {
    const comparison = sort.key === "name" ? (a.name ?? a.voteAccount).localeCompare(b.name ?? b.voteAccount) : a[sort.key] - b[sort.key];
    return sort.ascending ? comparison : -comparison;
  });
  return <>
    {!result && !error && <BrandLoader label="Loading on-chain membership…" compact />}
    {error && <div role="alert"><p>{error}</p><button className="pool-retry" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry</button></div>}
    {result && result.status !== "available" && <p className="pool-members-notice">{result.status === "unsupported" ? "This program’s participant list is not covered by the SPL stake-pool index. A verified roster is not yet available in SolStat." : "This pool was not found in the current SPL stake-pool index. Its membership is unavailable; this does not mean it has no validators."}</p>}
    {result?.status === "available" && <>
      <div className="pool-member-stats"><div><strong>{result.members?.length}</strong><span>Listed validators</span></div><div><strong>{number.format(result.totalSol ?? 0)}</strong><span>Total pool SOL</span></div><div><strong>{result.epoch}</strong><span>Pool update epoch</span></div></div>
      <div className="pool-table-toolbar"><div><h2>Participating validators <span>{result.members?.length}</span></h2><p>{query ? `${members.length} matching validators` : "Sorted by active delegation"}</p></div>
      <div className="pool-member-search-field"><label htmlFor="pool-member-search">Search validators</label><div><input id="pool-member-search" type="search" className="pool-member-search" placeholder="Name or address" value={query} onChange={e => { setQuery(e.target.value); setVisibleCount(25); }} />{query && <button type="button" onClick={() => setQuery("")}>Clear</button>}</div></div></div>
      <div className="pool-member-table"><table><thead><tr>{([ ["name", "Validator"], ["activeSol", "Active SOL"], ["transientSol", "Transient SOL"] ] as const).map(([key, label]) => <th key={key} aria-sort={sort.key === key ? sort.ascending ? "ascending" : "descending" : "none"}><button type="button" onClick={() => changeSort(key)}>{label}</button></th>)}</tr></thead><tbody>{members.slice(0, visibleCount).map(v => {
        const displayName = v.name || v.identity || v.voteAccount;
        return <tr key={v.voteAccount} className="pool-member-row"><td><div className="pool-member-identity"><MemberAvatar url={v.avatarUrl} name={displayName} /><div className="pool-member-identity-text">{v.identity ? <Link className="pool-member-row-link" href={`/mainnet/validator/${v.identity}`} aria-label={`Open validator ${displayName}`}>{displayName}</Link> : <a className="pool-member-row-link" href={`https://explorer.solana.com/address/${v.voteAccount}`} target="_blank" rel="noopener noreferrer" aria-label={`Open vote account ${v.voteAccount} in Solana Explorer`}>{displayName}</a>}<small>{v.voteAccount}</small></div></div></td><td data-label="Active SOL">{number.format(v.activeSol)}</td><td data-label="Transient SOL">{number.format(v.transientSol)}</td></tr>;
      })}</tbody></table></div>
      {members.length > visibleCount && <button className="pool-retry" onClick={() => setVisibleCount(count => count + 25)}>Show more validators ({Math.min(visibleCount, members.length)} of {members.length})</button>}
      <p className="pool-table-footnote">On-chain list, including validators with no active delegation. Names and logos come from the latest local snapshot. Rows without a known validator identity open the vote account in Solana Explorer.</p>
      {!members.length && <p>{result.members?.length ? "No matching validators." : "No validators listed in this pool account."}</p>}
    </>}
  </>;
}
