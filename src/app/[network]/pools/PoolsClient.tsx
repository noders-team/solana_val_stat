"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Network } from "@/lib/networks";
import type { PoolCatalogueEntry } from "@/lib/pools";
import type { PoolVerdict } from "solana-pool-fit";
import PoolCatalogueTable from "@/components/PoolCatalogueTable";
import PoolVerdictTable from "@/components/PoolVerdictTable";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Label } from "@/components/ui/ui-kit/components/label";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { SearchInput } from "@/components/ui/ui-kit/components/search-input";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/ui-kit/components/segmented-control";
import { Skeleton } from "@/components/ui/ui-kit/components/skeleton";
import { useValidators } from "@/hooks/useValidators";
import { findValidators } from "@/lib/validator-tools";

type Mode = "catalogue" | "operator";

interface VerdictResult {
  voteAccount: string;
  epoch: number;
  verdicts: PoolVerdict[];
}

/**
 * Fetches the pool catalogue once per network; no domain logic, just I/O.
 * Mirrors useValidators.ts's request-id guard: a stale in-flight response
 * (e.g. from a network switch mid-fetch) is discarded rather than
 * overwriting fresher state.
 */
function useCatalogue(network: Network) {
  const [catalogue, setCatalogue] = useState<PoolCatalogueEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestReqId = useRef(0);

  const fetchCatalogue = useCallback(async () => {
    const reqId = ++latestReqId.current;
    setLoading(true);
    try {
      const res = await fetch(`/api/pools?network=${network}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      if (reqId !== latestReqId.current) return;
      setCatalogue(body.catalogue);
      setError(null);
    } catch (err) {
      if (reqId !== latestReqId.current) return;
      setError(err instanceof Error ? err.message : "Failed to load catalogue");
    } finally {
      if (reqId === latestReqId.current) setLoading(false);
    }
  }, [network]);

  useEffect(() => {
    setLoading(true);
    setCatalogue(null);
    fetchCatalogue();
  }, [fetchCatalogue]);

  return { catalogue, loading, error, refetch: fetchCatalogue };
}

function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <SegmentedControl value={mode} onValueChange={(value) => onChange(value as Mode)} aria-label="Stake pool view">
      <SegmentedControlItem value="catalogue">Catalogue</SegmentedControlItem>
      <SegmentedControlItem value="operator">Check a validator</SegmentedControlItem>
    </SegmentedControl>
  );
}

function CatalogueSection({
  catalogue,
  loading,
  error,
  onRetry,
}: {
  catalogue: PoolCatalogueEntry[] | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (loading) {
    return (
      <div role="status" aria-busy="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <span className="sr-only">Loading stake pools…</span>
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} height={320} shape="rect" />)}
      </div>
    );
  }
  if (error) {
    return (
      <Alert tone="error">
        <div className="flex flex-wrap items-center gap-2">
          <span>{error}</span>
          <Button variant="tertiary" size="small" onClick={onRetry}>Try again</Button>
        </div>
      </Alert>
    );
  }
  return <PoolCatalogueTable catalogue={catalogue ?? []} />;
}

function OperatorForm({
  voteInput,
  onVoteInputChange,
  onSubmit,
  loading,
  matches,
  selectedVote,
  onSelect,
  error,
}: {
  voteInput: string;
  onVoteInputChange: (v: string) => void;
  onSubmit: () => void;
  loading: boolean;
  matches: { name: string | null; votePubkey: string; nodePubkey: string }[];
  selectedVote: string;
  onSelect: (vote: string) => void;
  error: string | null;
}) {
  const errorId = useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex max-w-2xl flex-col gap-3"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pool-vote-account">Find by validator name, identity or vote account</Label>
        <SearchInput
          id="pool-vote-account"
          autoComplete="off"
          value={voteInput}
          onValueChange={onVoteInputChange}
          placeholder="Search validators or paste a vote account"
          clearLabel="Clear"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        {error && <p id={errorId} role="alert" className="m-0 caption text-status-error">{error}</p>}
      </div>
      {matches.length > 0 && (
        <ul aria-label="Matching validators" className="m-0 flex list-none flex-col gap-2 p-0">
          {matches.map((match) => (
            <li key={match.votePubkey}>
              <Button variant="tertiary" className="h-auto w-full justify-start text-left" aria-pressed={selectedVote === match.votePubkey} onClick={() => onSelect(match.votePubkey)}>
                <span className="flex min-w-0 flex-col items-start">
                  <strong className="body-sm-medium">{match.name || `${match.nodePubkey.slice(0, 8)}…`}</strong>
                  <small className="caption font-mono text-subtle-foreground">{match.votePubkey}</small>
                </span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <Button type="submit" variant="accent" disabled={voteInput.trim().length === 0} loading={loading} loadingLabel="Checking…">
          Check eligibility
        </Button>
      </div>
    </form>
  );
}

function OperatorResult({ result }: { result: VerdictResult | null }) {
  if (!result) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 caption text-muted-foreground">
        Epoch {result.epoch} — {result.verdicts.length} channels evaluated for{" "}
        <span className="text-foreground">{result.voteAccount}</span>
      </p>
      <PoolVerdictTable verdicts={result.verdicts} />
    </div>
  );
}

function OperatorSection({ network, initialVote }: { network: Network; initialVote?: string }) {
  const [voteInput, setVoteInput] = useState(initialVote ?? "");
  const [selectedVote, setSelectedVote] = useState(initialVote ?? "");
  const validators = useValidators(network);
  const [result, setResult] = useState<VerdictResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(async (requestedVote?: string) => {
    const vote = (requestedVote ?? (selectedVote || voteInput)).trim();
    if (!vote) return;
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(vote)) {
      setError("Select a validator from the results or enter a valid vote account address.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/pools/${encodeURIComponent(vote)}?network=${network}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      setResult(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load verdicts");
    } finally {
      setLoading(false);
    }
  }, [voteInput, selectedVote, network]);

  useEffect(() => {
    if (initialVote) void lookup(initialVote);
  // A prefilled profile link should run once; later edits remain user-controlled.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialVote, network]);

  const matches = selectedVote ? [] : findValidators(validators.data?.validators ?? [], voteInput).slice(0, 6);

  return (
    <div className="flex flex-col gap-4">
      <OperatorForm
        voteInput={voteInput}
        onVoteInputChange={(value) => { setVoteInput(value); setSelectedVote(""); }}
        onSelect={(vote) => { setVoteInput(vote); setSelectedVote(vote); setError(null); }}
        matches={matches}
        selectedVote={selectedVote}
        onSubmit={() => { void lookup(); }}
        loading={loading}
        error={error}
      />
      {validators.loading && <p className="m-0 body-sm text-muted-foreground" role="status">Loading validator names… You can still paste a vote account.</p>}
      {validators.error && <p className="m-0 body-sm text-muted-foreground">Name search is unavailable. Paste a vote account to continue.</p>}
      <OperatorResult result={result} />
    </div>
  );
}

export default function PoolsClient({ network, initialVote }: { network: Network; initialVote?: string }) {
  const [mode, setMode] = useState<Mode>(initialVote ? "operator" : "catalogue");
  const catalogueState = useCatalogue(network);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        className="pb-0"
        title="Stake pools"
        description="Explore delegation programs, their published criteria and participating validators."
      />
      <div><ModeToggle mode={mode} onChange={setMode} /></div>

      {mode === "catalogue" ? (
        <CatalogueSection
          catalogue={catalogueState.catalogue}
          loading={catalogueState.loading}
          error={catalogueState.error}
          onRetry={catalogueState.refetch}
        />
      ) : (
        <OperatorSection network={network} initialVote={initialVote} />
      )}
    </div>
  );
}
