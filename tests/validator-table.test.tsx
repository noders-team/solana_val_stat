import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ValidatorTable from "@/components/ValidatorTable";
import { validatorColumns } from "@/components/validator-table/columns";
import type { NetworkStats } from "@/lib/types";
import { DEFAULT_FILTERS } from "@/lib/validator-filters";
import { saveTableView } from "@/lib/validator-table-view";
import { makeValidator } from "./fixtures/validators";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
}));

const stats = (creditMode: NetworkStats["creditMode"] = "per-slot") => ({ creditMode, latestVersions: ["2.2.1"] }) as unknown as NetworkStats;

describe("ValidatorTable", () => {
  it("renders the directory panel, the toolbar, and the column headers", () => {
    const html = renderToStaticMarkup(<ValidatorTable network="mainnet" validators={[makeValidator(), makeValidator()]} networkStats={stats()} />);
    for (const text of ["Validator directory", "Search validators", "Include delinquent", "Show filters", "Validator", "Stake", "Comm.", "Est. APY", "TVC %", "Credits", "Skip Rate", "Version", "Status"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain('data-slot="data-table"');
  });

  it("renders a validator with null fields without null, NaN, or undefined", () => {
    const v = makeValidator({ name: null, dataCenterKey: null, softwareVersion: null, skipRate: null, tvcPercent: null, estimatedAPY: null, avatarUrl: null, totalScore: null });
    const html = renderToStaticMarkup(<ValidatorTable network="mainnet" validators={[v]} networkStats={stats()} />);
    expect(html).not.toMatch(/>null<|NaN|undefined/);
    expect(html).toContain("N/A");
  });

  it("uses the stake-weighted headers, keeps Est. APY, and drops the raw credits", () => {
    const html = renderToStaticMarkup(<ValidatorTable network="mainnet" validators={[makeValidator()]} networkStats={stats("stake-weighted")} />);
    expect(html).toContain("Vote efficiency");
    expect(html).toContain("Est. APY");
    // Stake-weighted credits scale with stake: no raw credit column and no raw-credit epoch trend.
    expect(html).not.toContain("Reward credits");
    expect(html).not.toContain("Last completed:");
  });

  it("shows the empty state when there is no validator", () => {
    const html = renderToStaticMarkup(<ValidatorTable network="mainnet" validators={[]} networkStats={stats()} />);
    expect(html).toContain("No validators match");
    expect(html).toContain("Reset all filters");
  });

  it("sorts by stake, largest first, and numbers the rows by their place", () => {
    const small = makeValidator({ name: "Small", activatedStake: 1_000, voteCreditsRank: 1 });
    const large = makeValidator({ name: "Large", activatedStake: 3_000_000, voteCreditsRank: 3 });
    const mid = makeValidator({ name: "Mid", activatedStake: 200_000, voteCreditsRank: 2 });
    const html = renderToStaticMarkup(<ValidatorTable network="mainnet" validators={[small, large, mid]} networkStats={stats()} />);
    // The table and the cards render the same rows: check the order in the table only.
    const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
    expect(table.indexOf("Large")).toBeLessThan(table.indexOf("Mid"));
    expect(table.indexOf("Mid")).toBeLessThan(table.indexOf("Small"));
    // The first row is place 1 (a medal with the hidden number), not the vote credits rank 3.
    const firstRow = table.slice(table.indexOf("<tbody"), table.indexOf("Large"));
    expect(firstRow).toContain('<span class="sr-only">1</span>');
  });

  it("shows the skeleton rows while loading, with no stats and no NaN", () => {
    const html = renderToStaticMarkup(<ValidatorTable network="mainnet" validators={[]} loading />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Validator directory");
    expect(html).toContain("Skip Rate");
    expect(html).not.toContain("No validators match");
    expect(html).not.toMatch(/NaN|undefined/);
  });

  it("links the name of each row to the validator page, out of the tab order", () => {
    const v = makeValidator({ name: "Linked" });
    const html = renderToStaticMarkup(<ValidatorTable network="testnet" validators={[v]} networkStats={stats()} />);
    const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
    // A row click opens the same page. The link lets Cmd-click and a middle click open it in a new tab.
    // The row is the tab stop (Enter opens the page), so the link has tabindex -1.
    const link = table.match(/<a [^>]*>Linked<\/a>/)?.[0] ?? "";
    expect(link).toContain(`href="/testnet/validator/${v.nodePubkey}"`);
    expect(link).toContain('tabindex="-1"');
  });

  it("starts from the saved view of the same network and first search only", () => {
    const small = makeValidator({ name: "Small", activatedStake: 1_000 });
    const large = makeValidator({ name: "Large", activatedStake: 3_000_000 });
    // The view of the testnet table with no first search: stake from the smallest, and the filter panel open.
    saveTableView("testnet:", {
      filters: { ...DEFAULT_FILTERS, commission: "0-5" },
      showFilters: true,
      sorting: [{ id: "activatedStake", desc: false }],
      pagination: { pageIndex: 0, pageSize: 50 },
    });
    const render = (network: "testnet" | "alpenglow", initialSearch = "") =>
      renderToStaticMarkup(<ValidatorTable network={network} validators={[large, small]} networkStats={stats()} initialSearch={initialSearch} />);
    const order = (html: string) => {
      const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
      return table.indexOf("Small") < table.indexOf("Large") ? "small first" : "large first";
    };

    const saved = render("testnet");
    expect(saved).toContain("Hide filters");
    expect(saved).toContain('<span class="sr-only"> active</span>');
    expect(order(saved)).toBe("small first");

    for (const html of [render("alpenglow"), render("testnet", "Small")]) {
      expect(html).toContain("Show filters");
      expect(html).not.toContain('<span class="sr-only"> active</span>');
    }
    expect(order(render("alpenglow"))).toBe("large first");
  });
});

describe("validatorColumns", () => {
  const WIDE_ONLY = "hidden min-[120rem]:table-cell";
  const MODES = ["per-slot", "stake-weighted"] as const;
  const columns = (creditMode: NetworkStats["creditMode"]) => validatorColumns({ network: "mainnet", creditMode, pageIndex: 0, pageSize: 50, referenceVersions: ["2.2.1"] });
  const wideOnly = (column: ReturnType<typeof columns>[number]) => column.meta?.cellClassName === WIDE_ONLY;
  const totalWidth = (list: ReturnType<typeof columns>) => list.reduce((sum, column) => sum + (column.meta?.width ?? 0), 0);

  it("shows Stake %, Credits, and Version only from 1920 px (120rem)", () => {
    for (const mode of MODES) {
      const wide = columns(mode).filter(wideOnly);
      const expected = mode === "stake-weighted" ? ["stakePercent", "softwareVersion"] : ["stakePercent", "currentEpochCredits", "softwareVersion"];
      expect(wide.map(column => column.id), mode).toEqual(expected);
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
    const html = renderToStaticMarkup(<ValidatorTable network="mainnet" validators={[large, small]} networkStats={stats()} initialSearch="Large" />);
    expect(html).toMatch(/<input[^>]*value="Large"/);
    const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
    expect(table).toContain("Large");
    expect(table).not.toContain("Small");
  });
});
