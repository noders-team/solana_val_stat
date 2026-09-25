import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPoolEntry } from "@/lib/pools";
import { POOL_PROFILES } from "@/lib/pool-profiles";
import { currentPoolUrl, poolApplicationUrl } from "@/lib/pool-links";
import PoolRequirements from "@/components/PoolRequirements";
import PoolMembers from "@/components/PoolMembers";
import { criterionTitle, describeCriterionRule } from "@/lib/pool-criteria";

export default async function PoolPage({ params }: { params: Promise<{ network: string; pool: string }> }) {
  const { network, pool } = await params;
  const entry = getPoolEntry(pool);
  const profile = POOL_PROFILES[pool];
  if (network !== "mainnet" || !entry || !profile) notFound();
  const candidates: [string | undefined, string][] = [[profile.website, "Website"], [profile.docs, "Documentation"], [poolApplicationUrl(pool, entry.application_url), "Participation details"]];
  const links = [...new Map(candidates.filter((pair): pair is [string, string] => !!pair[0]?.startsWith("https://"))).entries()];
  return <main className="pool-detail-page">
    <Link href="/mainnet/pools" className="pool-back-link">All stake pools</Link>
    <header className="pool-overview-header">
      <div className="pool-overview-identity">
      <div className={`pool-logo${pool === "firedancer" ? " pool-logo-wide" : pool === "doublezero" ? " pool-logo-wordmark" : ""}`}><Image src={profile.logo} alt="" width={100} height={48} unoptimized priority /></div>
      <div><p className="pool-detail-eyebrow">{profile.symbol} · {entry.kind === "program" ? "Delegation program" : "Stake pool"}</p><h1 className="page-title">{entry.label.replace(/\s*\(.*\)$/, "")}</h1></div>
      </div>
      <nav className="pool-detail-links" aria-label="Official pool links">{links.map(([url, label]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}</nav>

    </header>
    <p className="pool-overview-description">{profile.description}</p>
    <section className="pool-criteria-summary" aria-labelledby="pool-criteria-summary-heading">
      <h2 id="pool-criteria-summary-heading">Validator criteria</h2>
      <p>Published conditions tracked by SolStat; the pool may apply additional checks.</p>
      <ul>{entry.criteria.map(c => <li key={c.id}><strong>{criterionTitle(c.id)}</strong><span>{c.rule ? describeCriterionRule(c.rule) : c.kind === "human" ? "Reviewed by the pool" : "Confirmed by the pool"}</span></li>)}</ul>
    </section>
    <div className="pool-overview-actions">
      <PoolRequirements name={entry.label}>
        <div className="pool-profile-facts"><div>
        <h3>Validator participation</h3><p>{entry.application === "form" ? "Participation involves an application. Review the published requirements and application process before applying." : entry.application === "invite" ? "Participation is invitation-based. Review the pool’s documentation for its selection process." : "Delegation follows the pool’s selection process. Meeting the criteria listed here does not guarantee delegation."}</p>
        </div>
        {entry.mint && <div className="pool-mint"><h3>Pool token mint</h3><a href={`https://explorer.solana.com/address/${entry.mint}`} target="_blank" rel="noopener noreferrer">{entry.mint}</a></div>}
        </div>
<p className="pool-detail-note">Published criteria tracked by SolStat; additional requirements may apply.</p>
        <ul className="pool-requirements-list">{entry.criteria.map(c => <li key={c.id}><h4>{criterionTitle(c.id)}</h4>{c.rule && <p className="pool-rule">{describeCriterionRule(c.rule)}</p>}{c.note && <p>{c.note}</p>}{c.rule && <details className="pool-technical-rule"><summary>Technical rule</summary><code>{c.rule.field} {c.rule.op} {String(c.rule.value)}</code></details>}<small>{c.kind === "auto" ? "Automated check" : c.kind === "human" ? "Manual review" : "Attested requirement"} · Reviewed {c.verified_at}</small>{c.source_url.startsWith("https://") && <a href={currentPoolUrl(c.source_url)} target="_blank" rel="noopener noreferrer">Read source</a>}</li>)}</ul>
      </PoolRequirements>
      <span className="pool-overview-meta">Solana Mainnet · {entry.application === "form" ? "Application process" : entry.application === "invite" ? "By invitation" : "Pool selection"}</span>
    </div>
      <section className="pool-overview-members"><PoolMembers key={pool} pool={pool} /></section>
  </main>;
}
