import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidNetwork, NETWORK_LIST, NETWORKS } from "@/lib/networks";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import RpcDirectoryClient from "./RpcDirectoryClient";

export function generateStaticParams() {
  return NETWORK_LIST.map(({ key }) => ({ network: key }));
}

export async function generateMetadata({ params }: { params: Promise<{ network: string }> }): Promise<Metadata> {
  const { network } = await params;
  if (!isValidNetwork(network)) return {};
  return {
    title: "RPC & Snapshots — NODERS",
    description: "Discover Solana RPC nodes and copy their RPC and snapshot URLs.",
  };
}

export default async function RpcSnapshotsPage({ params }: { params: Promise<{ network: string }> }) {
  const { network } = await params;
  if (!isValidNetwork(network)) notFound();
  return <div className="flex flex-col gap-8">
    <PageHeader
      className="pb-0"
      title="RPC & Snapshots"
      description="Find RPC nodes announced on the cluster and copy their endpoint or snapshot URLs for operator use."
      pills={<Badge tone="info">Network infrastructure / {NETWORKS[network].label}</Badge>}
    />
    <RpcDirectoryClient key={network} network={network} />
    <p className="caption m-0 text-muted-foreground">Source: <a href="https://solana.com/docs/rpc/http/getclusternodes" target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">Solana getClusterNodes</a>. Snapshot links use Agave&apos;s standard full and incremental routes. They are provided as copyable URLs so opening this page never starts a large archive download.</p>
  </div>;
}
