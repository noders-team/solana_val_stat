import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AlpenglowLiveData, EpochInfo, NetworkStats } from "@/lib/types";
import { makeValidator } from "./fixtures/validators";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet",
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

const stats: NetworkStats = {
  totalValidators: 100,
  activeValidators: 95,
  delinquentValidators: 5,
  totalStake: 410_000_000,
  epoch: 800,
  epochProgress: 42.5,
  avgSkipRate: 1.234,
  avgCommission: 6.5,
  epochEtaSeconds: 90_000,
  nakamotoCoefficient: 19,
  medianSkipRate: 0.9,
  medianCommission: 7,
  top10StakePercent: 24.3,
  top20StakePercent: 40,
  superminorityCount: 19,
  superminorityStakePercent: 33.2,
  versionDistribution: { "2.2.1": 60, "2.1.0": 40 },
  latestVersions: ["2.2.1"],
  inflationRate: 4.5,
  maxEpochCredits: {},
};

const epochInfo: EpochInfo = {
  epoch: 800,
  slotIndex: 180_000,
  slotsInEpoch: 432_000,
  absoluteSlot: 345_000_000,
  blockHeight: 320_000_000,
  transactionCount: null,
};

const live: AlpenglowLiveData = {
  validators: [],
  cluster: {
    consensusType: "alpenglow", alpenglowFeatureActive: true, finalityP50Ms5m: 150.4, finalityP95Ms5m: 300,
    finalityP50Ms1h: null, finalityP95Ms1h: null, epoch: 10, blockHeight: 5,
  },
  epoch: { blocksThisEpoch: 10, pctComplete: 12.34, recentSlotMs: 400, recentTps: 3200 },
  stats: null,
  anomalies: [{ id: 1, detectedAt: "2026-01-01", kind: "slow", severity: "high", message: "Slow finality", leaderName: "Leader A" }],
  fetchedAt: 1,
  stale: true,
};

describe("dashboard parts", () => {
  it("renders the Alpenglow cluster panel", async () => {
    const { default: AlpenglowClusterPanel } = await import("@/components/AlpenglowClusterPanel");
    const html = renderToStaticMarkup(<AlpenglowClusterPanel agLive={live} />);
    for (const text of ["Alpenglow test cluster", "Finality p50 (5m)", "Anomalies", "live data delayed", "Slow finality", "Leader A"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain("150 ms");
    // A text source link: trillium.so refuses its badge image to other sites (403).
    expect(html).toContain('href="https://trillium.so"');
    expect(html).toContain("Data: Trillium");
    expect(html).not.toContain("<img");
  });

  it("renders nothing for the Alpenglow panel with no cluster data", async () => {
    const { default: AlpenglowClusterPanel } = await import("@/components/AlpenglowClusterPanel");
    expect(renderToStaticMarkup(<AlpenglowClusterPanel agLive={{ ...live, cluster: null }} />)).toBe("");
  });

  it("renders 12 metric cards with icons, in order, with no NaN", async () => {
    const { default: NetworkMetrics } = await import("@/components/NetworkMetrics");
    const html = renderToStaticMarkup(<NetworkMetrics stats={stats} epochInfo={epochInfo} />);
    expect(html.match(/data-slot="stat-card"/g)).toHaveLength(12);
    expect(html.match(/data-slot="stat-card-icon"/g)).toHaveLength(12);
    const labels = [...html.matchAll(/data-slot="stat-card-label"[^>]*>([^<]+)</g)].map(match => match[1]);
    expect(labels).toEqual([
      "Epoch", "Active validators", "Total stake", "Average skip rate",
      "Average commission", "Block height", "Slot", "Epoch slot",
      "Current software", "Top 10 stake share", "Nakamoto coefficient", "Inflation",
    ]);
    for (const text of [
      ">800<", "42.5% · 1d 1h left", ">95<", "5 delinquent", ">410.00M<", "410,000,000 SOL", ">1.23%<", "Median 0.90%",
      ">6.5%<", "Median 7.0%", ">320,000,000<", "Blocks since genesis", ">345,000,000<", "Slots since genesis",
      ">180,000<", "of 432,000 · 252,000 remaining", ">60%<", "Of validators on current versions",
      ">24.3%<", "Of total network stake", ">19<", "Validators controlling one third of stake", ">4.50%<", "Annual inflation rate",
    ]) {
      expect(html, text).toContain(text);
    }
    // Each card has a footer, so the values of 1 row stay on 1 line.
    expect(html.match(/data-slot="stat-card-footer"/g)).toHaveLength(12);
    expect(html).not.toMatch(/NaN|undefined|>null</);
  });

  it("shows a dash, not 0%, for the current software when there is no version data", async () => {
    const { default: NetworkMetrics } = await import("@/components/NetworkMetrics");
    const html = renderToStaticMarkup(<NetworkMetrics stats={{ ...stats, latestVersions: [], versionDistribution: { unknown: 100 } }} epochInfo={epochInfo} />);
    expect(html).toContain(">—<");
    expect(html).toContain("No version data");
    expect(html).not.toContain(">0%<");
  });

  it("shows the epoch progress without an ETA when slot time is unknown", async () => {
    const { default: NetworkMetrics } = await import("@/components/NetworkMetrics");
    const html = renderToStaticMarkup(<NetworkMetrics stats={{ ...stats, epochEtaSeconds: null }} epochInfo={epochInfo} />);
    expect(html).toContain("42.5%");
    expect(html).not.toContain("left");
    expect(html).not.toContain("NaN");
  });

  it("shows 12 loading cards with their icons and labels", async () => {
    const { default: NetworkMetrics } = await import("@/components/NetworkMetrics");
    const html = renderToStaticMarkup(<NetworkMetrics loading />);
    expect(html.match(/data-slot="stat-card"/g)).toHaveLength(12);
    expect(html.match(/data-slot="stat-card-icon"/g)).toHaveLength(12);
    expect(html.match(/aria-busy="true"/g)).toHaveLength(12);
    expect(html).toContain("Inflation");
  });

  it("renders the hero with the page h1 and a search form to the validators page", async () => {
    const { default: DashboardHero } = await import("@/components/DashboardHero");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><DashboardHero /></NetworkProvider>);
    expect(html).toContain("SolStat by NODERS");
    expect(html).toMatch(/<h1[^>]*id="dashboard-intro-heading"[^>]*>Validator performance and pool criteria, together.<\/h1>/);
    expect(html).toMatch(/<form[^>]*role="search"/);
    expect(html).toContain('aria-label="Search validators"');
    expect(html).toContain('action="/mainnet/validators"');
    expect(html).toContain('method="get"');
    expect(html).toMatch(/<input[^>]*name="q"/);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>.*Search/);
    expect(html).not.toContain('data-slot="stat-card"');
  });

  it("renders the 4 network charts always, with no toggle", async () => {
    const { default: NetworkCharts } = await import("@/components/NetworkCharts");
    const html = renderToStaticMarkup(<NetworkCharts validators={[makeValidator()]} networkStats={stats} />);
    expect(html).toMatch(/<h2[^>]*>Network distribution<\/h2>/);
    for (const title of ["Stake Distribution", "Data Center Distribution", "Software Version Distribution", "Commission Distribution"]) {
      expect(html, title).toContain(title);
    }
    expect(html).not.toContain("Show network charts");
    expect(html).not.toContain("aria-expanded");
  });

  it("renders the largest validators and the top performers with profile links and View all", async () => {
    const { default: TopValidatorLists } = await import("@/components/TopValidatorLists");
    const big = makeValidator({ name: "Big", activatedStake: 9_000_000, stakePercent: 2.5, tvcPercent: 95, inSuperminority: true, commission: 7 });
    const best = makeValidator({ name: "Best", activatedStake: 100_000, tvcPercent: 99.9, skipRate: null });
    const late = makeValidator({ name: "Late", activatedStake: 5_000_000, tvcPercent: 100, delinquent: true });
    const html = renderToStaticMarkup(<TopValidatorLists network="mainnet" validators={[best, big, late]} />);
    const largest = html.slice(html.indexOf("Largest validators"), html.indexOf("Top performers"));
    const top = html.slice(html.indexOf("Top performers"));
    expect(largest.indexOf(">Big<")).toBeLessThan(largest.indexOf(">Late<"));
    expect(largest.indexOf(">Late<")).toBeLessThan(largest.indexOf(">Best<"));
    expect(largest).toContain("9.00M SOL");
    expect(largest).toContain("2.50% of stake");
    expect(largest).toContain("#1 · Commission 7%");
    expect(largest).toContain('title="In superminority (top 33% stake)"');
    expect(largest).toContain('<span aria-hidden="true">SM</span><span class="sr-only">In superminority</span>');
    expect(largest).toContain(`href="/mainnet/validator/${big.nodePubkey}"`);
    expect(top.indexOf(">Best<")).toBeLessThan(top.indexOf(">Big<"));
    expect(top).not.toContain(">Late<");
    expect(top).toContain("TVC 99.90%");
    expect(top).toContain("Skip rate —");
    expect(html.match(/href="\/mainnet\/validators"/g)).toHaveLength(2);
    expect(html).not.toMatch(/NaN|undefined|>null</);
  });

  it("labels the top performers by vote efficiency on stake-weighted clusters", async () => {
    const { default: TopValidatorLists } = await import("@/components/TopValidatorLists");
    const html = renderToStaticMarkup(<TopValidatorLists network="mainnet" creditMode="stake-weighted" validators={[makeValidator({ name: "Best", tvcPercent: 99.9 })]} />);
    expect(html).toContain("Efficiency 99.90%");
    expect(html).not.toContain("TVC");
  });

  it("shows the loading rows of both lists", async () => {
    const { default: TopValidatorLists } = await import("@/components/TopValidatorLists");
    const html = renderToStaticMarkup(<TopValidatorLists network="mainnet" validators={[]} loading />);
    expect(html.match(/aria-busy="true"/g)).toHaveLength(2);
    expect(html.match(/data-slot="dashboard-list-item"/g)).toHaveLength(12);
  });
});
