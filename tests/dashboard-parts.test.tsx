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
  it("renders the network stats bar with its labels and no NaN", async () => {
    const { default: NetworkStatsBar } = await import("@/components/NetworkStatsBar");
    const html = renderToStaticMarkup(<NetworkStatsBar stats={stats} epochInfo={epochInfo} />);
    for (const text of ["Epoch", "Active validators", "Total stake", "Average skip rate", "5 delinquent", "1d 1h left"]) {
      expect(html, text).toContain(text);
    }
    // The more metrics are closed at the start: a toggle button, and no more-metrics cards.
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="more-network-metrics"[^>]*>.*Show more metrics/);
    expect(html).not.toContain("Average commission");
    expect(html).not.toContain("More network metrics");
    expect(html.match(/data-slot="stat-card"/g)).toHaveLength(4);
    expect(html).toContain("410.00M");
    // The Epoch card value is the number only: the label already says "Epoch".
    expect(html).toContain(">800<");
    expect(html).not.toContain("Epoch 800");
    expect(html).not.toContain("NaN");
  });

  it("renders the more network metrics as stat cards with the look of the main cards", async () => {
    const { MoreNetworkMetrics } = await import("@/components/NetworkStatsBar");
    const html = renderToStaticMarkup(<MoreNetworkMetrics stats={stats} epochInfo={epochInfo} />);
    expect(html).toContain('id="more-network-metrics"');
    expect(html.match(/data-slot="stat-card"/g)).toHaveLength(7);
    const labels = [...html.matchAll(/data-slot="stat-card-label"[^>]*>([^<]+)</g)].map(match => match[1]);
    expect(labels).toEqual(["Average commission", "Block height", "Slot", "Epoch slot", "Current software", "Top 10 stake share", "Nakamoto coefficient"]);
    // Each card has a footer, so the values of 1 row stay on 1 line.
    expect(html.match(/data-slot="stat-card-footer"/g)).toHaveLength(7);
    for (const text of [">6.5%<", "Median 7.0%", ">320,000,000<", "Blocks since genesis", ">345,000,000<", "Slots since genesis", ">180,000<", "of 432,000 · 252,000 remaining", ">60%<", "Of validators on current versions", ">24.3%<", "Of total network stake", ">19<", "Validators controlling one third of stake"]) {
      expect(html, text).toContain(text);
    }
    expect(html).not.toContain("NaN");
  });

  it("shows a dash, not 0%, for the current software when there is no version data", async () => {
    const { MoreNetworkMetrics } = await import("@/components/NetworkStatsBar");
    const noVersions = { ...stats, latestVersions: [], versionDistribution: { unknown: 100 } };
    const html = renderToStaticMarkup(<MoreNetworkMetrics stats={noVersions} epochInfo={epochInfo} />);
    expect(html).toContain(">—<");
    expect(html).toContain("No version data");
    expect(html).not.toContain(">0%<");
  });

  it("renders the intro as the opening h1 with no metric cards", async () => {
    const { default: DashboardIntro } = await import("@/components/DashboardIntro");
    const html = renderToStaticMarkup(<DashboardIntro />);
    expect(html).toContain("SolStat by NODERS");
    expect(html).toMatch(/<h1[^>]*id="dashboard-intro-heading"[^>]*>Validator performance and pool criteria, together.<\/h1>/);
    expect(html).not.toContain('data-slot="stat-card"');
    expect(html).not.toContain("Nakamoto");
  });

  it("puts the intro first, above the page title, and the page title is an h2", async () => {
    const { default: Dashboard } = await import("@/app/[network]/Dashboard");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><Dashboard /></NetworkProvider>);
    const intro = html.indexOf("SolStat by NODERS");
    const title = html.indexOf("Solana validators");
    expect(intro).toBeGreaterThan(-1);
    expect(title).toBeGreaterThan(intro);
    expect(html).toMatch(/<h2[^>]*>Solana validators<\/h2>/);
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
  });

  it("renders the Alpenglow cluster panel", async () => {
    const { default: AlpenglowClusterPanel } = await import("@/components/AlpenglowClusterPanel");
    const html = renderToStaticMarkup(<AlpenglowClusterPanel agLive={live} />);
    for (const text of ["Alpenglow Cluster", "Finality p50 (5m)", "Anomalies", "live data delayed", "Slow finality", "Leader A"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain("150 ms");
  });

  it("hides the parts that the network does not support", async () => {
    const { default: NetworkStatsBar } = await import("@/components/NetworkStatsBar");
    const { default: AlpenglowClusterPanel } = await import("@/components/AlpenglowClusterPanel");
    const bar = renderToStaticMarkup(<NetworkStatsBar stats={stats} epochInfo={epochInfo} />);
    expect(bar).not.toContain("Trillium");
    expect(renderToStaticMarkup(<AlpenglowClusterPanel agLive={{ ...live, cluster: null }} />)).toBe("");
  });

  it("renders the analytics charts when the validators are given", async () => {
    const { default: AnalyticsDashboard } = await import("@/components/AnalyticsDashboard");
    const html = renderToStaticMarkup(<AnalyticsDashboard validators={[makeValidator()]} networkStats={stats} />);
    expect(html).toContain("Show network charts");
    expect(html).toContain('aria-expanded="false"');
    // The intro is not in the analytics part now: the dashboard puts it first.
    expect(html).not.toContain("SolStat by NODERS");
  });
});
