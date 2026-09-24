import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isValidNetwork, NETWORKS, NETWORK_LIST } from "@/lib/networks";
import PoolsClient from "./PoolsClient";

// Stake pools exist on mainnet only (NETWORKS[n].supportsPools), so this
// route has no static params — and no page at all — on testnet/alpenglow.
export function generateStaticParams() {
  return NETWORK_LIST.filter((n) => n.supportsPools).map((n) => ({ network: n.key }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ network: string }>;
}): Promise<Metadata> {
  const { network } = await params;
  if (!isValidNetwork(network) || !NETWORKS[network].supportsPools) return {};
  const label = NETWORKS[network].label;
  return {
    title: `Stake Pool Eligibility — Solana ${label} — NODERS`,
    description: `Which Solana ${label} stake pools a validator can get into, and what blocks it — including criteria SolStat has not yet measured.`,
  };
}

export default async function PoolsPage({
  params,
  searchParams,
}: {
  params: Promise<{ network: string }>;
  searchParams: Promise<{ vote?: string }>;
}) {
  const { network } = await params;
  const { vote } = await searchParams;
  if (!isValidNetwork(network) || !NETWORKS[network].supportsPools) notFound();
  return <PoolsClient network={network} initialVote={typeof vote === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(vote) ? vote : undefined} />;
}
