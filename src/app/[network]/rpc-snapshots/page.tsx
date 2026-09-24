import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidNetwork, NETWORK_LIST, NETWORKS } from "@/lib/networks";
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
  return <main className="site-page rpc-snapshots-page">
    <header className="validator-tools-intro">
      <p className="tool-eyebrow">Network infrastructure / {NETWORKS[network].label}</p>
      <h1 className="page-title">RPC &amp; Snapshots</h1>
      <p className="page-description">Find RPC nodes announced on the cluster and copy their endpoint or snapshot URLs for operator use.</p>
    </header>
    <RpcDirectoryClient key={network} network={network} />
    <p className="rpc-directory-source">Source: <a href="https://solana.com/docs/rpc/http/getclusternodes" target="_blank" rel="noopener noreferrer">Solana getClusterNodes</a>. Snapshot links use Agave&apos;s standard full and incremental routes. They are provided as copyable URLs so opening this page never starts a large archive download.</p>
  </main>;
}
