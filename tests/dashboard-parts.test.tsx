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
    for (const text of ["Epoch", "Active validators", "Total stake", "Average skip rate", "More network metrics", "5 delinquent", "1d 1h left"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain("410.00M");
    // The Epoch card value is the number only: the label already says "Epoch".
    expect(html).toContain(">800<");
    expect(html).not.toContain("Epoch 800");
    expect(html).not.toContain("NaN");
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
    const { default: DashboardIntro } = await import("@/components/DashboardIntro");
    const { default: AlpenglowClusterPanel } = await import("@/components/AlpenglowClusterPanel");
    const bar = renderToStaticMarkup(<NetworkStatsBar stats={stats} epochInfo={epochInfo} />);
    const intro = renderToStaticMarkup(<DashboardIntro networkStats={stats} />);
    expect(bar).not.toContain("Trillium");
    expect(intro).toContain("Nakamoto coefficient");
    expect(intro).toContain("24.3%");
    expect(renderToStaticMarkup(<AlpenglowClusterPanel agLive={{ ...live, cluster: null }} />)).toBe("");
  });

  it("renders the analytics charts when the validators are given", async () => {
    const { default: AnalyticsDashboard } = await import("@/components/AnalyticsDashboard");
    const html = renderToStaticMarkup(<AnalyticsDashboard validators={[makeValidator()]} networkStats={stats} />);
    expect(html).toContain("Show network charts");
    expect(html).toContain('aria-expanded="false"');
  });
});
