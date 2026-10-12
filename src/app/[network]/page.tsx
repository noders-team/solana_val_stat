import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isValidNetwork, NETWORKS, NETWORK_LIST } from "@/lib/networks";
import Dashboard from "./Dashboard";

export function generateStaticParams() {
  return NETWORK_LIST.map((n) => ({ network: n.key }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ network: string }>;
}): Promise<Metadata> {
  const { network } = await params;
  if (!isValidNetwork(network)) return {};
  const label = NETWORKS[network].label;
  return {
    title: `Solana ${label} Dashboard — NODERS`,
    description: `Solana ${label} network dashboard: epoch, stake, skip rate, decentralization, top validators and distributions.`,
  };
}

export default async function NetworkPage({
  params,
}: {
  params: Promise<{ network: string }>;
}) {
  const { network } = await params;
  if (!isValidNetwork(network)) notFound();
  return <Dashboard />;
}
