"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { PoolVerdict } from "solana-pool-fit";
import PoolVerdictTable from "@/components/PoolVerdictTable";
import { useValidators } from "@/hooks/useValidators";
import { NETWORKS, type Network } from "@/lib/networks";
import { findValidators } from "@/lib/validator-tools";

type PoolResult = { voteAccount: string; epoch: number; verdicts: PoolVerdict[] };

const sol = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export default function ValidatorToolsClient({ network }: { network: Network }) {
  const { data, loading, error, refetch } = useValidators(network);
  const [query, setQuery] = useState("");
  const [selectedVote, setSelectedVote] = useState<string | null>(null);
  const [poolResult, setPoolResult] = useState<PoolResult | null>(null);
  const [poolError, setPoolError] = useState<string | null>(null);
  const [checkingPools, setCheckingPools] = useState(false);
  const checkId = useRef(0);

  const matches = useMemo(() => findValidators(data?.validators ?? [], query), [data, query]);
  const selected = data?.validators.find((validator) => validator.votePubkey === selectedVote);

  function select(votePubkey: string) {
    checkId.current += 1;
    setSelectedVote(votePubkey);
    setPoolResult(null);
    setPoolError(null);
    setCheckingPools(false);
  }

  async function checkPoolFit() {
    if (!selected || !NETWORKS[network].supportsPools) return;
    const requestId = ++checkId.current;
    setCheckingPools(true);
    setPoolResult(null);
    setPoolError(null);
    try {
      const response = await fetch(`/api/pools/${encodeURIComponent(selected.votePubkey)}?network=${network}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || `HTTP ${response.status}`);
      if (requestId === checkId.current) setPoolResult(body as PoolResult);
    } catch (cause) {
      if (requestId === checkId.current) setPoolError(cause instanceof Error ? cause.message : "Pool check failed");
    } finally {
      if (requestId === checkId.current) setCheckingPools(false);
    }
  }

  return <main className="site-page validator-tools-page">
    <header className="validator-tools-intro">
      <Link className="tool-back-link" href={`/${network}/tools`}>All tools</Link>
      <h1 className="page-title">Validator workspace</h1>
      <p className="page-description">Find a validator by name, identity or vote account. Review its current metrics and, on Mainnet, check published stake-pool criteria.</p>
    </header>

    <section className="validator-tool-section" aria-labelledby="validator-lookup-heading">
      <div className="validator-tool-heading"><div><h2 id="validator-lookup-heading">Find a validator</h2><p>Search the current {NETWORKS[network].label} validator snapshot.</p></div><span>{data ? `${data.validators.length} validators` : NETWORKS[network].label}</span></div>
      <div className="validator-tool-search"><label htmlFor="validator-tool-query">Name, identity or vote account</label><div><input id="validator-tool-query" type="search" autoComplete="off" placeholder="Search validators" value={query} onChange={(event) => { setQuery(event.target.value); select(""); }} />{query && <button type="button" onClick={() => { setQuery(""); select(""); }}>Clear</button>}</div></div>
      {loading && !data && <p className="validator-tool-message" role="status">Loading validator snapshot…</p>}
      {error && !data && <p className="validator-tool-message" role="alert">Could not load validators. <button type="button" onClick={refetch}>Retry</button></p>}
      {data && query.trim().length < 2 && <p className="validator-tool-message">Enter at least two characters to search.</p>}
      {data && query.trim().length >= 2 && <div className="validator-tool-results" aria-live="polite">
        <p>{matches.length ? `${matches.length} matching validator${matches.length === 1 ? "" : "s"}${matches.length > 8 ? " · showing first 8" : ""}` : "No validators found"}</p>
        <ul>{matches.slice(0, 8).map((validator) => <li key={validator.votePubkey}><button type="button" aria-pressed={selectedVote === validator.votePubkey} onClick={() => select(validator.votePubkey)}><span><strong>{validator.name || `${validator.nodePubkey.slice(0, 8)}…${validator.nodePubkey.slice(-6)}`}</strong><small>{validator.votePubkey}</small></span><span>{sol.format(validator.activatedStake)} SOL</span></button></li>)}</ul>
      </div>}
    </section>

    {selected && <section className="validator-tool-section validator-tool-selected" aria-labelledby="validator-tool-selected-heading">
      <div className="validator-tool-heading"><div><h2 id="validator-tool-selected-heading">{selected.name || "Selected validator"}</h2><p className="validator-tool-address">Vote account: {selected.votePubkey}</p></div><Link href={`/${network}/validator/${selected.nodePubkey}`}>Open validator profile</Link></div>
      <div className="validator-tool-metrics"><div><span>Activated stake</span><strong>{sol.format(selected.activatedStake)} SOL</strong></div><div><span>Commission</span><strong>{selected.commission}%</strong></div><div><span>{data?.networkStats.creditMode === "stake-weighted" ? "Vote efficiency" : "TVC"}</span><strong>{selected.tvcPercent == null ? "—" : `${selected.tvcPercent.toFixed(1)}%`}</strong></div><div><span>Skip rate</span><strong>{selected.skipRate == null ? "—" : `${selected.skipRate.toFixed(1)}%`}</strong></div></div>
      {NETWORKS[network].supportsPools && <div className="validator-tool-pool-check"><div><h3>Stake-pool eligibility</h3><p>Compare this validator with published pool requirements. Unmeasured criteria remain unmeasured.</p></div><button type="button" className="pool-operator-submit" disabled={checkingPools} onClick={checkPoolFit}>{checkingPools ? "Checking…" : "Check pool criteria"}</button></div>}
      {poolError && <p className="validator-tool-message" role="alert">{poolError}</p>}
      {poolResult && <div className="validator-tool-verdicts"><p>Epoch {poolResult.epoch} · {poolResult.verdicts.length} pools and programs evaluated</p><PoolVerdictTable verdicts={poolResult.verdicts} /></div>}
    </section>}
    {!NETWORKS[network].supportsPools && <p className="validator-tool-footnote">Stake-pool criteria are available on Mainnet only.</p>}
  </main>;
}
