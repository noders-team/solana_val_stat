import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isValidNetwork, NETWORKS, NETWORK_LIST } from "@/lib/networks";
import { ValidatorsPage, ValidatorsSearchPage } from "./ValidatorsPage";

export function generateStaticParams() {
  return NETWORK_LIST.map((n) => ({ network: n.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ network: string }> }): Promise<Metadata> {
  const { network } = await params;
  if (!isValidNetwork(network)) return {};
  const label = NETWORKS[network].label;
  return {
    title: `Solana ${label} Validators — NODERS`,
    description: `Real-time Solana ${label} validator statistics: vote performance, skip rate, APY, stake distribution and more.`,
  };
}

export default async function ValidatorsRoute({ params }: { params: Promise<{ network: string }> }) {
  const { network } = await params;
  if (!isValidNetwork(network)) notFound();
  // useSearchParams needs a Suspense boundary on a static page. The fallback is the page with no search.
  return (
    <Suspense fallback={<ValidatorsPage initialSearch="" />}>
      <ValidatorsSearchPage />
    </Suspense>
  );
}
