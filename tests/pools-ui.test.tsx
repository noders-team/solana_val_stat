import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PoolVerdict, VerdictStatus } from "solana-pool-fit";
import PoolVerdictTable from "@/components/PoolVerdictTable";
import PoolCatalogueTable, { CriteriaSheetBody } from "@/components/PoolCatalogueTable";
import { Sheet } from "@/components/ui/ui-kit/components/sheet";
import PoolRequirements from "@/components/PoolRequirements";
import { getPoolCatalogue } from "@/lib/pools";

function verdict(pool: string, status: VerdictStatus): PoolVerdict {
  return { pool, label: `Pool ${pool}`, status, failed: [], humanCriteria: [], unmeasured: [], requiresApplication: false, oldestVerifiedAt: "2026-01-01" };
}

describe("PoolVerdictTable", () => {
  it("shows the label of each status in a kit DataTable", () => {
    const statuses: VerdictStatus[] = ["in", "eligible", "blocked", "closed", "unknown"];
    const html = renderToStaticMarkup(<PoolVerdictTable verdicts={statuses.map(s => verdict(s, s))} />);
    for (const text of ["Listed in pool", "Potentially eligible", "Criteria not met", "Closed", "Needs review"]) expect(html, text).toContain(text);
    expect(html).toContain('data-slot="data-table"');
  });

  it("shows the empty state", () => {
    expect(renderToStaticMarkup(<PoolVerdictTable verdicts={[]} />)).toContain("No pool channels in the registry.");
  });
});

describe("PoolCatalogueTable", () => {
  it("shows the toolbar and the criteria button of each card", () => {
    const html = renderToStaticMarkup(<PoolCatalogueTable catalogue={getPoolCatalogue()} />);
    expect(html).toContain("pools &amp; delegation programs");
    expect(html).toContain("Search pools");
    expect(html).toContain("View criteria");
  });

  it("shows the empty state", () => {
    expect(renderToStaticMarkup(<PoolCatalogueTable catalogue={[]} />)).toContain("No pools in the catalogue.");
  });

  it("puts the unverified website note above the buttons, so the buttons of all cards in a row line up", () => {
    // Each card pushes its buttons and the text below them to the bottom. A taller text below the buttons lifts them.
    const html = renderToStaticMarkup(<PoolCatalogueTable catalogue={getPoolCatalogue()} />);
    const heading = html.indexOf(">DoubleZero</h2>");
    const note = html.indexOf("Website status unverified");
    const button = html.search(/href="\/mainnet\/pools\/doublezero"[^>]*>View pool profile</);
    expect(heading).toBeGreaterThan(-1);
    expect(note).toBeGreaterThan(heading);
    expect(note).toBeLessThan(button);
  });
});

describe("pool logos", () => {
  const imgClasses = (html: string, src: string) =>
    (html.match(new RegExp(`<img[^>]*src="${src}"[^>]*>`))?.[0].match(/class="([^"]*)"/)?.[1] ?? "").split(/\s+/);

  it("turns the black DoubleZero wordmark white on the dark theme in the card, and no other logo", () => {
    const html = renderToStaticMarkup(<PoolCatalogueTable catalogue={getPoolCatalogue()} />);
    expect(imgClasses(html, "/pools/doublezero-brand.svg")).toContain("invert");
    expect(imgClasses(html, "/pools/jito-small.webp")).not.toContain("invert");
    expect(imgClasses(html, "/pools/firedancer-small.webp")).not.toContain("invert");
  });

  it("turns the DoubleZero wordmark white in the pool page header", async () => {
    const { default: PoolPage } = await import("@/app/[network]/pools/[pool]/page");
    const html = renderToStaticMarkup(await PoolPage({ params: Promise.resolve({ network: "mainnet", pool: "doublezero" }) }));
    expect(imgClasses(html, "/pools/doublezero-brand.svg")).toContain("invert");
  });
});

describe("CriteriaSheetBody", () => {
  it("titles the drawer Delegation criteria and shows the pool label below", () => {
    const entry = getPoolCatalogue()[0];
    const html = renderToStaticMarkup(<Sheet open><CriteriaSheetBody entry={entry} /></Sheet>);
    expect(html).toMatch(/data-slot="sheet-title"[^>]*>Delegation criteria</);
    expect(html).toContain(entry.label);
  });
});

describe("PoolRequirements", () => {
  it("renders the Requirements button", () => {
    expect(renderToStaticMarkup(<PoolRequirements name="Jito"><p>x</p></PoolRequirements>)).toContain("Requirements");
  });
});
