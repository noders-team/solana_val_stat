import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidNetwork, NETWORK_LIST } from "@/lib/networks";
import OperatorToolDirectory from "@/components/OperatorToolDirectory";
import { Alert } from "@/components/ui/ui-kit/components/alert";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/ui-kit/components/card";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";

export function generateStaticParams() {
  return NETWORK_LIST.map((item) => ({ network: item.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ network: string }> }): Promise<Metadata> {
  const { network } = await params;
  if (!isValidNetwork(network)) return {};
  return {
    title: "Validator Tools — NODERS",
    description: "Tools for Solana validator operations: SolStat utilities and open-source software for monitoring and managing validator servers.",
  };
}

export default async function ValidatorToolsPage({ params }: { params: Promise<{ network: string }> }) {
  const { network } = await params;
  if (!isValidNetwork(network)) notFound();
  return <div className="flex flex-col gap-8">
    <PageHeader
      className="pb-0"
      title="Validator Tools"
      description="An operator toolkit for deploying, monitoring and recovering Solana validators. Start with a tool on SolStat or find the source code for a project you can run yourself."
      pills={<Badge tone="info">Operator resources</Badge>}
    />

    <section aria-labelledby="solstat-tools-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="overline-text m-0 text-disabled-foreground">01 / SOLSTAT</p>
        <h2 id="solstat-tools-heading" className="headline-3 m-0">Use here</h2>
        <p className="body-sm m-0 text-muted-foreground">Available in this dashboard</p>
      </div>
      <Card className="gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="overline-text text-disabled-foreground">NODERS / SolStat</span>
          <CardTitle>Validator workspace</CardTitle>
          <CardDescription>Find a validator by name or address, review current metrics and check published stake-pool criteria on Mainnet.</CardDescription>
          <div><Badge tone="neutral">Validator lookup · Pool criteria</Badge></div>
        </div>
        <Button asChild className="shrink-0"><Link href={`/${network}/tools/validator-lookup`}>Open tool</Link></Button>
      </Card>
    </section>

    <Alert tone="info">External projects are maintained by their respective teams and do not run inside SolStat. Review version-specific documentation before applying server settings or deploying a client.</Alert>

    <OperatorToolDirectory />
  </div>;
}
