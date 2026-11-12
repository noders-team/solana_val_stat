import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidNetwork, NETWORKS } from "@/lib/networks";
import ValidatorPageClient from "./ValidatorPageClient";

interface PageProps {
  params: Promise<{ network: string; identity: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { network, identity } = await params;
  if (!isValidNetwork(network)) return {};
  const label = NETWORKS[network].label;
  const shortId = identity.slice(0, 8) + "..." + identity.slice(-4);

  // Try to fetch validator data for richer metadata
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/validator/${identity}?network=${network}`, {
      next: { revalidate: 60 },
    });

    if (res.ok) {
      const data = await res.json();
      const v = data.validator;
      const name = v.name || shortId;
      const description = [
        v.tvcPercent !== null
          ? `${data.networkStats?.creditMode === "stake-weighted" ? "Vote efficiency" : "TVC"}: ${v.tvcPercent.toFixed(1)}%`
          : null,
        v.skipRate !== null ? `Skip: ${v.skipRate.toFixed(1)}%` : null,
        `Stake: ${v.activatedStake.toLocaleString()} SOL`,
        `Commission: ${v.commission}%`,
      ].filter(Boolean).join(" | ");

      return {
        title: `${name} — Solana ${label} Validator — NODERS`,
        description: `Solana ${label} validator ${name}: ${description}`,
        openGraph: {
          title: `${name} — Solana ${label} Validator`,
          description,
        },
      };
    }
  } catch {
    // Fall through to default metadata
  }

  return {
    title: `Validator ${shortId} — Solana ${label} — NODERS`,
    description: `Solana ${label} validator statistics for ${shortId}`,
  };
}

export default async function ValidatorPage({ params }: PageProps) {
  const { network, identity } = await params;
  if (!isValidNetwork(network)) notFound();
  return <ValidatorPageClient key={`${network}-${identity}`} identity={identity} />;
}
