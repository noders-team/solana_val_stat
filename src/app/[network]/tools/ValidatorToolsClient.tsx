"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { PoolVerdict } from "solana-pool-fit";
import PoolVerdictTable from "@/components/PoolVerdictTable";
import { Button } from "@/components/ui/ui-kit/components/button";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { SearchInput } from "@/components/ui/ui-kit/components/search-input";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";
import { useValidators } from "@/hooks/useValidators";
import { NETWORKS, type Network } from "@/lib/networks";
import { truncateKey } from "@/lib/ui-format";
import { findValidators } from "@/lib/validator-tools";

type PoolResult = { voteAccount: string; epoch: number; verdicts: PoolVerdict[] };

const sol = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export default function ValidatorToolsClient({ network }: { network: Network }) {
  const router = useRouter();
  const { data, loading, error, refetch } = useValidators(network);
  const [query, setQuery] = useState("");
  const [selectedVote, setSelectedVote] = useState<string | null>(null);
  const [poolResult, setPoolResult] = useState<PoolResult | null>(null);
  const [poolError, setPoolError] = useState<string | null>(null);
  const [checkingPools, setCheckingPools] = useState(false);
  const checkId = useRef(0);

  const matches = useMemo(() => findValidators(data?.validators ?? [], query), [data, query]);
  const selected = data?.validators.find((validator) => validator.votePubkey === selectedVote);
  const toolsHref = `/${network}/tools`;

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

  return <div className="flex flex-col gap-6">
    <PageHeader
      className="pb-0"
      backHref={toolsHref}
      backLabel="All tools"
      onBack={(event) => {
        // A modifier click or a middle click keeps the browser link behavior.
        const native = event.nativeEvent as MouseEvent;
        if (native.metaKey || native.ctrlKey || native.shiftKey || native.altKey || native.button !== 0) return;
        event.preventDefault();
        router.push(toolsHref);
      }}
      title="Validator workspace"
      description="Find a validator by name, identity or vote account. Review its current metrics and, on Mainnet, check published stake-pool criteria."
    />

    <Panel
      title="Find a validator"
      headlineSize={4}
      actions={<span className="caption text-muted-foreground">{data ? `${data.validators.length} validators` : NETWORKS[network].label}</span>}
    >
      <p className="body-sm m-0 text-muted-foreground">Search the current {NETWORKS[network].label} validator snapshot.</p>
      <SearchInput
        aria-label="Name, identity or vote account"
        autoComplete="off"
        placeholder="Search validators"
        clearLabel="Clear"
        value={query}
        onValueChange={(next) => { setQuery(next); select(""); }}
      />
      {loading && !data && <p className="body-sm m-0 text-muted-foreground" role="status">Loading validator snapshot…</p>}
      {error && !data && <p className="body-sm m-0 flex flex-wrap items-center gap-2 text-status-error" role="alert">Could not load validators. <Button variant="tertiary" size="small" onClick={refetch}>Retry</Button></p>}
      {data && query.trim().length < 2 && <p className="body-sm m-0 text-muted-foreground">Enter at least two characters to search.</p>}
      {data && query.trim().length >= 2 && <div className="flex flex-col gap-2" aria-live="polite">
        <p className="body-sm m-0 text-muted-foreground">{matches.length ? `${matches.length} matching validator${matches.length === 1 ? "" : "s"}${matches.length > 8 ? " · showing first 8" : ""}` : "No validators found"}</p>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {matches.slice(0, 8).map((validator) => <li key={validator.votePubkey}>
            <Button
              variant="tertiary"
              aria-pressed={selectedVote === validator.votePubkey}
              onClick={() => select(validator.votePubkey)}
              className="h-auto w-full justify-start py-3 text-left [&>span]:w-full"
            >
              <span className="flex w-full min-w-0 items-center justify-between gap-4">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <strong className="body-sm-medium">{validator.name || `node ${truncateKey(validator.nodePubkey, 8, 6)}`}</strong>
                  <span className="caption break-all text-muted-foreground">{validator.votePubkey}</span>
                </span>
                <span className="caption hidden shrink-0 min-[480px]:inline">{sol.format(validator.activatedStake)} SOL</span>
              </span>
            </Button>
          </li>)}
        </ul>
      </div>}
    </Panel>

    {selected && <Panel
      title={selected.name || "Selected validator"}
      headlineSize={4}
      actions={<Button asChild variant="secondary" size="small"><Link href={`/${network}/validator/${selected.nodePubkey}`}>Open validator profile</Link></Button>}
    >
      <p className="body-sm m-0 break-all text-muted-foreground">Vote account: {selected.votePubkey}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Activated stake" value={sol.format(selected.activatedStake)} unit="SOL" className="bg-secondary" />
        <StatCard label="Commission" value={`${selected.commission}%`} className="bg-secondary" />
        <StatCard label={data?.networkStats.creditMode === "stake-weighted" ? "Vote efficiency" : "TVC"} value={selected.tvcPercent == null ? "—" : `${selected.tvcPercent.toFixed(1)}%`} className="bg-secondary" />
        <StatCard label="Skip rate" value={selected.skipRate == null ? "—" : `${selected.skipRate.toFixed(1)}%`} className="bg-secondary" />
      </div>
      {NETWORKS[network].supportsPools && <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="subtitle-1 m-0">Stake-pool eligibility</h3>
          <p className="body-sm m-0 text-muted-foreground">Compare this validator with published pool requirements. Unmeasured criteria remain unmeasured.</p>
        </div>
        <Button disabled={checkingPools} onClick={checkPoolFit}>{checkingPools ? "Checking…" : "Check pool criteria"}</Button>
      </div>}
      {poolError && <p className="body-sm m-0 text-status-error" role="alert">{poolError}</p>}
      {poolResult && <div className="flex flex-col gap-2">
        <p className="body-sm m-0 text-muted-foreground">Epoch {poolResult.epoch} · {poolResult.verdicts.length} pools and programs evaluated</p>
        <PoolVerdictTable verdicts={poolResult.verdicts} />
      </div>}
    </Panel>}
    {!NETWORKS[network].supportsPools && <p className="body-sm m-0 text-muted-foreground">Stake-pool criteria are available on Mainnet only.</p>}
  </div>;
}
