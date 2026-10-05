"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Network } from "@/lib/networks";
import type { RpcDirectoryNode } from "@/lib/rpc-directory";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/ui-kit/components/accordion";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Card } from "@/components/ui/ui-kit/components/card";
import { CopyButton } from "@/components/ui/ui-kit/components/copy-button";
import { EmptyState } from "@/components/ui/ui-kit/components/feedback-state";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { SearchInput } from "@/components/ui/ui-kit/components/search-input";
import { Skeleton } from "@/components/ui/ui-kit/components/skeleton";
import { truncateKey } from "@/lib/ui-format";

interface DirectoryResponse {
  nodes: RpcDirectoryNode[];
  updatedAt: number;
  stale: boolean;
}

const PAGE_SIZE = 30;

const solFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** One node card. Each copy button has a name that tells the nodes apart. */
export function RpcNodeCard({ node, network, defaultOpen = false }: { node: RpcDirectoryNode; network: Network; defaultOpen?: boolean }) {
  const owner = node.name || node.identity;
  return <Card role="listitem" className="gap-3 border border-border bg-background">
          <div className="flex min-w-0 flex-col gap-1">
            <Link href={`/${network}/validator/${node.identity}`} className="subtitle-1 text-primary hover:underline">{node.name || truncateKey(node.identity, 8, 6)}</Link>
            <span className="caption break-all text-subtle-foreground" title={node.identity}>{node.identity}</span>
            {node.stake != null && <span className="body-sm text-foreground">{solFormat.format(Math.round(node.stake))} SOL stake</span>}
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <span className="body-sm-medium text-muted-foreground">Gossip version: {node.version || "Version unverified"}</span>
            <code className="block rounded-md bg-secondary px-3 py-2 font-mono text-xs break-all text-foreground">{node.rpcUrl}</code>
            <span className="caption text-subtle-foreground">Announced in gossip · Not health-checked</span>
            <CopyButton variant="tertiary" size="small" value={node.rpcUrl} label="Copy address" aria-label={`Copy RPC address for ${owner}`} errorLabel="Copy failed. Select the address above and copy it manually." />
          </div>
          <Accordion type="single" collapsible defaultValue={defaultOpen ? "snapshots" : undefined}>
            <AccordionItem value="snapshots" className="bg-card">
              <AccordionTrigger className="px-4 py-3 subtitle-2 data-[state=open]:pb-2"><span>Snapshot URLs <span className="body-sm font-normal text-muted-foreground">(Availability not checked)</span></span></AccordionTrigger>
              <AccordionContent className="flex flex-col gap-4 px-4 pb-4 text-sm leading-6">
                {([["Full", node.fullSnapshotUrl], ["Incremental", node.incrementalSnapshotUrl]] as const).map(([label, url]) => <div key={label} className="flex min-w-0 flex-col gap-2">
                  <span className="body-sm-medium text-foreground">{label}</span>
                  <code className="block font-mono text-xs break-all text-foreground">{url}</code>
                  <CopyButton variant="tertiary" size="small" value={url} label="Copy URL" aria-label={`Copy ${label.toLowerCase()} snapshot URL for ${owner}`} errorLabel="Copy failed. Select the URL above and copy it manually." />
                </div>)}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
</Card>;
}

export default function RpcDirectoryClient({ network }: { network: Network }) {
  const [data, setData] = useState<DirectoryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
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

  const loading = !data && !error;

  return <Panel
    title="Cluster RPC nodes"
    aria-describedby="rpc-directory-note"
    actions={<span className="body-sm text-muted-foreground">{data ? `${filtered.length.toLocaleString()} ${filtered.length === 1 ? "node" : "nodes"}` : "Live directory"}</span>}
  >
    <p id="rpc-directory-note" className="body-sm m-0 text-muted-foreground">Addresses announced through Solana gossip. A listed address is not a health check or a public-service guarantee.</p>

    <SearchInput
      aria-label="Find a node"
      autoComplete="off"
      placeholder="Validator, identity or IP"
      clearLabel="Clear"
      value={query}
      onValueChange={(next) => { setQuery(next); setLimit(PAGE_SIZE); }}
    />

    {error && <Alert tone="error">
      <div className="flex flex-wrap items-center gap-3">
        <span>{error}</span>
        <Button variant="tertiary" size="small" onClick={() => { setError(null); setAttempt((value) => value + 1); }}>Try again</Button>
      </div>
    </Alert>}
    {loading && <div aria-busy="true" className="flex flex-col gap-3">
      <p role="status" className="body-sm m-0 text-muted-foreground">Loading cluster nodes…</p>
      <Skeleton height={96} />
      <Skeleton height={96} />
      <Skeleton height={96} width="60%" />
    </div>}
    {data && <>
      <p className="body-sm m-0 text-muted-foreground">{data.stale ? "Last available response" : "Gossip response"} · {new Date(data.updatedAt).toLocaleString()} · Names and stake use the latest saved validator data. Snapshot routes are generated from the RPC address; archive availability has not been checked.</p>
      {filtered.length === 0 ? <EmptyState title="No matching RPC nodes." /> : <div role="list" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.slice(0, limit).map((node) => <RpcNodeCard key={node.identity} node={node} network={network} />)}
      </div>}
      {limit < filtered.length && <div><Button variant="tertiary" onClick={() => setLimit((current) => current + PAGE_SIZE)}>Show more ({filtered.length - limit} remaining)</Button></div>}
    </>}
  </Panel>;
}
