"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Network } from "@/lib/networks";
import type { PoolCatalogueEntry } from "@/lib/pools";
import type { PoolVerdict } from "solana-pool-fit";
import PoolCatalogueTable from "@/components/PoolCatalogueTable";
import PoolVerdictTable from "@/components/PoolVerdictTable";
import BrandLoader from "@/components/BrandLoader";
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
    <div className="pool-mode-toggle" aria-label="Stake pool view">
      {(["catalogue", "operator"] as const).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => onChange(m)}
          className="pool-mode-option"
        >
          {m === "catalogue" ? "Catalogue" : "Check a validator"}
        </button>
      ))}
    </div>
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
  if (loading) return <BrandLoader label="Loading stake pools…" />;
  if (error) return <ErrorBox message={error} onRetry={onRetry} />;
  return <PoolCatalogueTable catalogue={catalogue ?? []} />;
}

function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6">
      <p className="text-red-700 text-sm">{message}</p>
      {onRetry && <button type="button" onClick={onRetry} className="text-red-700 text-sm underline mt-2">Try again</button>}
    </div>
  );
}

function OperatorForm({
  voteInput,
  onVoteInputChange,
  onSubmit,
  loading,
  matches,
  onSelect,
}: {
  voteInput: string;
  onVoteInputChange: (v: string) => void;
  onSubmit: () => void;
  loading: boolean;
  matches: { name: string | null; votePubkey: string; nodePubkey: string }[];
  onSelect: (vote: string) => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="pool-operator-form"
    >
      <label htmlFor="pool-vote-account">Find by validator name, identity or vote account</label>
      <input
        id="pool-vote-account"
        type="text"
        autoComplete="off"
        value={voteInput}
        onChange={(e) => onVoteInputChange(e.target.value)}
        placeholder="Search validators or paste a vote account"
      />
      {matches.length > 0 && <ul className="pool-operator-matches" aria-label="Matching validators">{matches.map((match) => <li key={match.votePubkey}><button type="button" onClick={() => onSelect(match.votePubkey)}><strong>{match.name || `${match.nodePubkey.slice(0, 8)}…`}</strong><small>{match.votePubkey}</small></button></li>)}</ul>}
      <button
        type="submit"
        disabled={loading || voteInput.trim().length === 0}
        className="pool-operator-submit"
      >
        {loading ? "Checking…" : "Check eligibility"}
      </button>
    </form>
  );
}

function OperatorResult({ result }: { result: VerdictResult | null }) {
  if (!result) return null;
  return (
    <div>
      <p className="text-muted text-xs mb-2">
        Epoch {result.epoch} — {result.verdicts.length} channels evaluated for{" "}
        <span className="text-ink">{result.voteAccount}</span>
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
    <div>
      <OperatorForm
        voteInput={voteInput}
        onVoteInputChange={(value) => { setVoteInput(value); setSelectedVote(""); }}
        onSelect={(vote) => { setVoteInput(vote); setSelectedVote(vote); setError(null); }}
        matches={matches}
        onSubmit={() => { void lookup(); }}
        loading={loading}
      />
      {validators.loading && <p className="text-muted text-sm mb-3" role="status">Loading validator names… You can still paste a vote account.</p>}
      {validators.error && <p className="text-muted text-sm mb-3">Name search is unavailable. Paste a vote account to continue.</p>}
      {error && <ErrorBox message={error} />}
      <OperatorResult result={result} />
    </div>
  );
}

export default function PoolsClient({ network, initialVote }: { network: Network; initialVote?: string }) {
  const [mode, setMode] = useState<Mode>(initialVote ? "operator" : "catalogue");
  const catalogueState = useCatalogue(network);

  return (
    <main className={`site-page pools-page${mode === "catalogue" && catalogueState.loading ? " page-initial-loading" : ""}`}>
      <div className="mb-6">
        <h1 className="page-title">Stake pools</h1>
        <p className="page-description">
          Explore delegation programs, their published criteria and participating validators.
        </p>
      </div>

      <ModeToggle mode={mode} onChange={setMode} />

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
    </main>
  );
}
