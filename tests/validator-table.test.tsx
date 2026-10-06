import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ValidatorTable from "@/components/ValidatorTable";
import { validatorColumns } from "@/components/validator-table/columns";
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

describe("validatorColumns", () => {
  const WIDE_ONLY = "hidden min-[120rem]:table-cell";
  const MODES = ["per-slot", "stake-weighted"] as const;
  const columns = (creditMode: NetworkStats["creditMode"]) => validatorColumns({ creditMode, pageIndex: 0, pageSize: 50, referenceVersions: ["2.2.1"] });
  const wideOnly = (column: ReturnType<typeof columns>[number]) => column.meta?.cellClassName === WIDE_ONLY;
  const totalWidth = (list: ReturnType<typeof columns>) => list.reduce((sum, column) => sum + (column.meta?.width ?? 0), 0);

  it("shows Stake %, Credits, and Version only from 1920 px (120rem)", () => {
    for (const mode of MODES) {
      const wide = columns(mode).filter(wideOnly);
      expect(wide.map(column => column.id), mode).toEqual(["stakePercent", "currentEpochCredits", "softwareVersion"]);
      for (const column of wide) {
        // The kit hideBelow stops at 2xl, so the th and the td get the classes. The cards ignore both.
        expect(column.meta?.headerClassName, column.id).toBe(WIDE_ONLY);
        expect(column.meta?.hideBelow, column.id).toBeUndefined();
      }
    }
  });

  // The table box is the window - 240 (sidebar) - 2 × the page padding - 48 (panel padding), and 15 px stays free for a scrollbar.
  // At 1440 px: 1440 - 240 - 64 - 48 = 1088. At 1920 px (page padding 96): 1920 - 240 - 192 - 48 = 1440.
  it("fits the columns shown at 1440 px into the 1088 px table box", () => {
    for (const mode of MODES) {
      expect(totalWidth(columns(mode).filter(column => !wideOnly(column))), mode).toBeLessThanOrEqual(1088 - 15);
    }
  });

  it("fits all columns into the 1440 px table box of a 1920 px window", () => {
    for (const mode of MODES) {
      expect(totalWidth(columns(mode)), mode).toBeLessThanOrEqual(1440 - 15);
    }
  });

  it("hides #, Stake %, Credits, and Version in the phone cards only", () => {
    const HIDDEN = ["voteCreditsRank", "stakePercent", "currentEpochCredits", "softwareVersion"];
    for (const mode of MODES) {
      for (const column of columns(mode)) {
        expect(column.meta?.hideInCard === true, `${mode} ${column.id}`).toBe(HIDDEN.includes(column.id as string));
      }
    }
  });

  it("starts with initialSearch in the search input and filters the rows", () => {
    const large = makeValidator({ name: "Large", activatedStake: 3_000_000 });
    const small = makeValidator({ name: "Small", activatedStake: 1_000 });
    const html = renderToStaticMarkup(<ValidatorTable validators={[large, small]} networkStats={stats()} epochInfo={epochInfo} initialSearch="Large" />);
    expect(html).toMatch(/<input[^>]*value="Large"/);
    const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
    expect(table).toContain("Large");
    expect(table).not.toContain("Small");
  });
});
