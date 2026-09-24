import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidNetwork, NETWORK_LIST } from "@/lib/networks";
import OperatorToolDirectory from "@/components/OperatorToolDirectory";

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
  return <main className="site-page validator-tools-page">
    <header className="validator-tools-intro">
      <p className="tool-eyebrow">Operator resources</p>
      <h1 className="page-title">Validator Tools</h1>
      <p className="page-description">An operator toolkit for deploying, monitoring and recovering Solana validators. Start with a tool on SolStat or find the source code for a project you can run yourself.</p>
    </header>

    <section className="tool-directory-section" aria-labelledby="solstat-tools-heading">
      <div className="tool-directory-heading"><div><p className="tool-section-index">01 / SOLSTAT</p><h2 id="solstat-tools-heading">Use here</h2></div><p>Available in this dashboard</p></div>
      <div className="tool-directory-row tool-directory-native">
        <div className="tool-directory-identity"><span className="tool-directory-maker">NODERS / SolStat</span><h3>Validator workspace</h3><p>Find a validator by name or address, review current metrics and check published stake-pool criteria on Mainnet.</p></div>
        <div className="tool-directory-purpose">Validator lookup · Pool criteria</div>
        <Link className="tool-directory-action" href={`/${network}/tools/validator-lookup`}>Open tool</Link>
      </div>
    </section>

    <div className="tool-directory-note">External projects are maintained by their respective teams and do not run inside SolStat. Review version-specific documentation before applying server settings or deploying a client.</div>

    <OperatorToolDirectory />
  </main>;
}
