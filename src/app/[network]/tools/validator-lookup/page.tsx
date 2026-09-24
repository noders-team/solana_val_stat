import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidNetwork, NETWORKS, NETWORK_LIST } from "@/lib/networks";
import ValidatorToolsClient from "../ValidatorToolsClient";

export function generateStaticParams() {
  return NETWORK_LIST.map((item) => ({ network: item.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ network: string }> }): Promise<Metadata> {
  const { network } = await params;
  if (!isValidNetwork(network)) return {};
  return {
    title: `Validator Workspace — Solana ${NETWORKS[network].label} — NODERS`,
    description: `Find Solana ${NETWORKS[network].label} validators and review their metrics.`,
  };
}

export default async function ValidatorLookupPage({ params }: { params: Promise<{ network: string }> }) {
  const { network } = await params;
  if (!isValidNetwork(network)) notFound();
  return <ValidatorToolsClient key={network} network={network} />;
}
