import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPoolEntry } from "@/lib/pools";
import { POOL_PROFILES } from "@/lib/pool-profiles";
import { currentPoolUrl, poolApplicationUrl } from "@/lib/pool-links";
import PoolRequirements from "@/components/PoolRequirements";
import PoolMembers from "@/components/PoolMembers";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/ui-kit/components/accordion";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/ui-kit/components/breadcrumb";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/ui-kit/components/card";
import { CodeBlock } from "@/components/ui/ui-kit/components/code-block";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { criterionTitle, describeCriterionRule } from "@/lib/pool-criteria";

/** The pool label without its parenthesized suffix, for example "BlazeStake" from "BlazeStake (bSOL)". */
function poolLabel(label: string): string {
  return label.replace(/\s*\(.*\)$/, "");
}

export async function generateMetadata({ params }: { params: Promise<{ network: string; pool: string }> }): Promise<Metadata> {
  const { network, pool } = await params;
  const entry = getPoolEntry(pool);
  if (network !== "mainnet" || !entry || !POOL_PROFILES[pool]) return {};
  const label = poolLabel(entry.label);
  return {
    title: `${label} Stake Pool Requirements — Solana Mainnet — NODERS`,
    description: `The published conditions ${label} sets for Solana validators to receive its stake, tracked by SolStat.`,
  };
}

export default async function PoolPage({ params }: { params: Promise<{ network: string; pool: string }> }) {
  const { network, pool } = await params;
  const entry = getPoolEntry(pool);
  const profile = POOL_PROFILES[pool];
  if (network !== "mainnet" || !entry || !profile) notFound();
  const candidates: [string | undefined, string][] = [[profile.website, "Website"], [profile.docs, "Documentation"], [poolApplicationUrl(pool, entry.application_url), "Participation details"]];
  const links = [...new Map(candidates.filter((pair): pair is [string, string] => !!pair[0]?.startsWith("https://"))).entries()];
  const label = poolLabel(entry.label);
  const logoShape = profile.logoShape;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        className="pb-0"
        breadcrumbs={
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbLink asChild><Link href="/mainnet/pools">Stake pools</Link></BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>{label}</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        }
        title={
          <span className="flex min-w-0 items-center gap-4">
            <span className={`flex h-12 shrink-0 items-center justify-center ${logoShape ? "w-[100px]" : "w-12"}`}>
              <Image src={profile.logo} alt="" width={logoShape ? 100 : 48} height={48} className={`size-full object-contain${logoShape === "wordmark" ? " invert" : ""}`} unoptimized priority />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="overline-text text-disabled-foreground">{profile.symbol} · {entry.kind === "program" ? "Delegation program" : "Stake pool"}</span>
              <span>{label}</span>
            </span>
          </span>
        }
        description={profile.description}
        actions={
          <nav aria-label="Official pool links" className="flex flex-wrap items-center gap-2">
            {links.map(([url, text]) => (
              <Button key={url} asChild variant="secondary" size="small"><a href={url} target="_blank" rel="noopener noreferrer">{text}</a></Button>
            ))}
          </nav>
        }
      />

      <section aria-labelledby="pool-criteria-summary-heading" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="pool-criteria-summary-heading" className="m-0 headline-4">Validator criteria</h2>
          <p className="m-0 body-sm text-muted-foreground">Published conditions tracked by SolStat; the pool may apply additional checks.</p>
        </div>
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {entry.criteria.map(c => (
            <li key={c.id} className="flex">
              <Card className="w-full gap-1">
                <CardTitle className="subtitle-1">{criterionTitle(c.id)}</CardTitle>
                <CardDescription>{c.rule ? describeCriterionRule(c.rule) : c.kind === "human" ? "Reviewed by the pool" : "Confirmed by the pool"}</CardDescription>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <PoolRequirements name={entry.label}>
          <div className="flex flex-col gap-1">
            <h3 className="m-0 subtitle-1">Validator participation</h3>
            <p className="m-0 body-sm text-muted-foreground">{entry.application === "form" ? "Participation involves an application. Review the published requirements and application process before applying." : entry.application === "invite" ? "Participation is invitation-based. Review the pool’s documentation for its selection process." : "Delegation follows the pool’s selection process. Meeting the criteria listed here does not guarantee delegation."}</p>
          </div>
          {entry.mint && (
            <div className="flex flex-col gap-1">
              <h3 className="m-0 subtitle-1">Pool token mint</h3>
              <a href={`https://explorer.solana.com/address/${entry.mint}`} target="_blank" rel="noopener noreferrer" className="body-sm font-mono text-primary [overflow-wrap:anywhere] hover:underline">{entry.mint}</a>
            </div>
          )}
          <p className="m-0 caption text-subtle-foreground">Published criteria tracked by SolStat; additional requirements may apply.</p>
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {entry.criteria.map(c => (
              <li key={c.id} className="flex flex-col gap-2 border-b border-neutral-200 pb-4">
                <h4 className="m-0 subtitle-1">{criterionTitle(c.id)}</h4>
                {c.rule && <p className="m-0 body-sm">{describeCriterionRule(c.rule)}</p>}
                {c.note && <p className="m-0 body-sm text-muted-foreground">{c.note}</p>}
                {c.rule && (
                  <Accordion type="single" collapsible>
                    <AccordionItem value="rule" className="border border-neutral-200">
                      <AccordionTrigger className="px-3 py-2 headline-5!">Technical rule</AccordionTrigger>
                      <AccordionContent className="px-3 pb-3"><CodeBlock code={`${c.rule.field} ${c.rule.op} ${String(c.rule.value)}`} /></AccordionContent>
                    </AccordionItem>
                  </Accordion>
                )}
                <small className="caption text-subtle-foreground">{c.kind === "auto" ? "Automated check" : c.kind === "human" ? "Manual review" : "Attested requirement"} · Reviewed {c.verified_at}</small>
                {c.source_url.startsWith("https://") && (
                  <a href={currentPoolUrl(c.source_url)} target="_blank" rel="noopener noreferrer" className="body-sm text-primary hover:underline">Read source</a>
                )}
              </li>
            ))}
          </ul>
        </PoolRequirements>
        <span className="body-sm text-muted-foreground">Solana Mainnet · {entry.application === "form" ? "Application process" : entry.application === "invite" ? "By invitation" : "Pool selection"}</span>
      </div>

      <section><PoolMembers key={pool} pool={pool} /></section>
    </div>
  );
}
