import type { Metadata } from "next";
import ValidatorPageClient from "./ValidatorPageClient";

interface PageProps {
  params: Promise<{ identity: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { identity } = await params;
  const shortId = identity.slice(0, 8) + "..." + identity.slice(-4);

  // Try to fetch validator data for richer metadata
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/validator/${identity}?network=testnet`, {
      next: { revalidate: 60 },
    });

    if (res.ok) {
      const data = await res.json();
      const v = data.validator;
      const name = v.name || shortId;
      const description = [
        v.tvcPercent !== null ? `TVC: ${v.tvcPercent.toFixed(1)}%` : null,
        v.skipRate !== null ? `Skip: ${v.skipRate.toFixed(1)}%` : null,
        `Stake: ${v.activatedStake.toLocaleString()} SOL`,
        `Commission: ${v.commission}%`,
      ].filter(Boolean).join(" | ");

      return {
        title: `${name} — Solana Validator — NODERS`,
        description: `Solana validator ${name}: ${description}`,
        openGraph: {
          title: `${name} — Solana Validator`,
          description,
        },
      };
    }
  } catch {
    // Fall through to default metadata
  }

  return {
    title: `Validator ${shortId} — Solana — NODERS`,
    description: `Solana validator statistics for ${shortId}`,
  };
}

export default async function ValidatorPage({ params }: PageProps) {
  const { identity } = await params;

  return <ValidatorPageClient identity={identity} />;
}
