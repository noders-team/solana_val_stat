"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Network } from "@/lib/networks";
import type { RpcDirectoryNode } from "@/lib/rpc-directory";
import BrandLoader from "@/components/BrandLoader";

interface DirectoryResponse {
  nodes: RpcDirectoryNode[];
  updatedAt: number;
  stale: boolean;
}

const PAGE_SIZE = 30;

export default function RpcDirectoryClient({ network }: { network: Network }) {
  const [data, setData] = useState<DirectoryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/rpc-directory?network=${network}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("The cluster directory is unavailable right now.");
        return response.json() as Promise<DirectoryResponse>;
      })
      .then((result) => { setData(result); setError(null); })
      .catch((reason) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load RPC nodes."); });
    return () => controller.abort();
  }, [network, attempt]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return data?.nodes ?? [];
    return (data?.nodes ?? []).filter((node) =>
      [node.name, node.identity, node.votePubkey, node.rpcUrl, node.version].some((value) => value?.toLowerCase().includes(term)),
    );
  }, [data, query]);

  async function copy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setCopyError(null);
    } catch {
      setCopied(null);
      setCopyError(key);
    }
  }

  return <section className={`rpc-directory${!data && !error ? " rpc-directory-loading" : ""}`} aria-labelledby="rpc-directory-heading">
    <div className="rpc-directory-head">
      <div><h2 id="rpc-directory-heading">Cluster RPC nodes</h2><p>Addresses announced through Solana gossip. A listed address is not a health check or a public-service guarantee.</p></div>
      <span>{data ? `${filtered.length.toLocaleString()} ${filtered.length === 1 ? "node" : "nodes"}` : "Live directory"}</span>
    </div>

    <div className="rpc-directory-toolbar">
      <label htmlFor="rpc-node-search">Find a node</label>
      <input id="rpc-node-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} placeholder="Validator, identity or IP" />
      {query && <button type="button" onClick={() => setQuery("")}>Clear</button>}
    </div>

    {error && <div className="rpc-directory-message" role="alert"><p>{error}</p><button type="button" className="rpc-directory-more" onClick={() => { setError(null); setAttempt((value) => value + 1); }}>Try again</button></div>}
    {!data && !error && <BrandLoader label="Loading cluster nodes…" compact />}
    {data && <>
      <p className="rpc-directory-meta">{data.stale ? "Last available response" : "Gossip response"} · {new Date(data.updatedAt).toLocaleString()} · Names and stake use the latest saved validator data. Snapshot routes are generated from the RPC address; archive availability has not been checked.</p>
      {filtered.length === 0 ? <p className="rpc-directory-message">No matching RPC nodes.</p> : <div className="rpc-directory-list" role="list">
        {filtered.slice(0, limit).map((node) => <article className="rpc-directory-row" role="listitem" key={node.identity}>
          <div className="rpc-directory-identity">
            <Link href={`/${network}/validator/${node.identity}`}>{node.name || `${node.identity.slice(0, 8)}…${node.identity.slice(-6)}`}</Link>
            <small title={node.identity}>{node.identity}</small>
            {node.stake != null && <span>{Math.round(node.stake).toLocaleString()} SOL stake</span>}
          </div>
          <div className="rpc-directory-address"><span className="rpc-directory-label">Gossip version: {node.version || "Version unverified"}</span><code>{node.rpcUrl}</code><small>Announced in gossip · Not health-checked</small><button type="button" onClick={() => copy(node.rpcUrl, `${node.identity}:rpc`)} aria-label={`Copy RPC address for ${node.name || node.identity}`}>{copied === `${node.identity}:rpc` ? "Copied" : "Copy address"}</button>{copyError === `${node.identity}:rpc` && <small role="alert">Copy failed. Select the address above and copy it manually.</small>}</div>
          <details className="rpc-directory-snapshots"><summary>Snapshot URLs <small>Availability not checked</small></summary><div><span>Full</span><code>{node.fullSnapshotUrl}</code><button type="button" onClick={() => copy(node.fullSnapshotUrl, `${node.identity}:full`)}>{copied === `${node.identity}:full` ? "Copied" : "Copy URL"}</button>{copyError === `${node.identity}:full` && <small role="alert">Copy failed. Select the URL above and copy it manually.</small>}</div><div><span>Incremental</span><code>{node.incrementalSnapshotUrl}</code><button type="button" onClick={() => copy(node.incrementalSnapshotUrl, `${node.identity}:incremental`)}>{copied === `${node.identity}:incremental` ? "Copied" : "Copy URL"}</button>{copyError === `${node.identity}:incremental` && <small role="alert">Copy failed. Select the URL above and copy it manually.</small>}</div></details>
        </article>)}
      </div>}
      {limit < filtered.length && <button className="rpc-directory-more" type="button" onClick={() => setLimit((current) => current + PAGE_SIZE)}>Show more ({filtered.length - limit} remaining)</button>}
    </>}
  </section>;
}
