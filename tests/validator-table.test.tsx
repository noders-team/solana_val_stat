import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ValidatorTable from "@/components/ValidatorTable";
import type { EpochInfo, NetworkStats } from "@/lib/types";
import { makeValidator } from "./fixtures/validators";

const epochInfo = { epoch: 700, slotIndex: 1000, slotsInEpoch: 432000, absoluteSlot: 302401000, blockHeight: 280000000, transactionCount: null } as EpochInfo;
const stats = (creditMode: NetworkStats["creditMode"] = "per-slot") => ({ creditMode, latestVersions: ["2.2.1"] }) as unknown as NetworkStats;

describe("ValidatorTable", () => {
  it("renders the directory panel, the toolbar, and the column headers", () => {
    const html = renderToStaticMarkup(<ValidatorTable validators={[makeValidator(), makeValidator()]} networkStats={stats()} epochInfo={epochInfo} />);
    for (const text of ["Validator directory", "Search validators", "Include delinquent", "Show filters", "Validator", "Stake", "Comm.", "Est. APY", "TVC %", "Credits", "Skip Rate", "Version", "Status"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain('data-slot="data-table"');
  });

  it("renders a validator with null fields without null, NaN, or undefined", () => {
    const v = makeValidator({ name: null, dataCenterKey: null, softwareVersion: null, skipRate: null, tvcPercent: null, estimatedAPY: null, avatarUrl: null, totalScore: null });
    const html = renderToStaticMarkup(<ValidatorTable validators={[v]} networkStats={stats()} epochInfo={epochInfo} />);
    expect(html).not.toMatch(/>null<|NaN|undefined/);
    expect(html).toContain("N/A");
  });

  it("uses the stake-weighted headers and hides Est. APY", () => {
    const html = renderToStaticMarkup(<ValidatorTable validators={[makeValidator()]} networkStats={stats("stake-weighted")} epochInfo={epochInfo} />);
    expect(html).toContain("Vote efficiency");
    expect(html).toContain("Reward credits");
    expect(html).not.toContain("Est. APY");
  });

  it("shows the empty state when there is no validator", () => {
    const html = renderToStaticMarkup(<ValidatorTable validators={[]} networkStats={stats()} epochInfo={epochInfo} />);
    expect(html).toContain("No validators match");
    expect(html).toContain("Reset all filters");
  });

  it("sorts by stake, largest first, and numbers the rows by their place", () => {
    const small = makeValidator({ name: "Small", activatedStake: 1_000, voteCreditsRank: 1 });
    const large = makeValidator({ name: "Large", activatedStake: 3_000_000, voteCreditsRank: 3 });
    const mid = makeValidator({ name: "Mid", activatedStake: 200_000, voteCreditsRank: 2 });
    const html = renderToStaticMarkup(<ValidatorTable validators={[small, large, mid]} networkStats={stats()} epochInfo={epochInfo} />);
    // The table and the cards render the same rows: check the order in the table only.
    const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
    expect(table.indexOf("Large")).toBeLessThan(table.indexOf("Mid"));
    expect(table.indexOf("Mid")).toBeLessThan(table.indexOf("Small"));
    // The first row is place 1 (a medal with the hidden number), not the vote credits rank 3.
    const firstRow = table.slice(table.indexOf("<tbody"), table.indexOf("Large"));
    expect(firstRow).toContain('<span class="sr-only">1</span>');
  });

  it("shows the skeleton rows while loading, with no stats and no NaN", () => {
    const html = renderToStaticMarkup(<ValidatorTable validators={[]} loading />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Validator directory");
    expect(html).toContain("Skip Rate");
    expect(html).not.toContain("No validators match");
    expect(html).not.toMatch(/NaN|undefined/);
  });
});
