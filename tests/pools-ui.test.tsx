import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PoolVerdict, VerdictStatus } from "solana-pool-fit";
import PoolVerdictTable from "@/components/PoolVerdictTable";
import PoolCatalogueTable from "@/components/PoolCatalogueTable";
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
});

describe("PoolRequirements", () => {
  it("renders the Requirements button", () => {
    expect(renderToStaticMarkup(<PoolRequirements name="Jito"><p>x</p></PoolRequirements>)).toContain("Requirements");
  });
});
