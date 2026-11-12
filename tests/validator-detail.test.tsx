import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ValidatorDetail, { type ValidatorDetailProps } from "@/components/ValidatorDetail";
import { NetworkProvider } from "@/context/NetworkContext";
import { NETWORK_LIST } from "@/lib/networks";
import type { AlpenglowCluster, AlpenglowValidatorLive, EpochInfo, NetworkStats, TrilliumData } from "@/lib/types";
import { makeValidator } from "./fixtures/validators";

// NetworkProvider reads the network from the path. Each render sets the path first.
const navigation = vi.hoisted(() => ({ pathname: "/mainnet" }));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

const stats: NetworkStats = {
  creditMode: "per-slot",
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
  versionDistribution: { "2.2.1": 60 },
  latestVersions: ["2.2.1"],
  inflationRate: 4.5,
  maxEpochCredits: { 798: 440_000, 799: 435_000 },
};

const epochInfo: EpochInfo = { epoch: 800, slotIndex: 180_000, slotsInEpoch: 432_000, absoluteSlot: 345_000_000, blockHeight: 320_000_000, transactionCount: null };

const alpenglowLive: AlpenglowValidatorLive = {
  identityPubkey: "Node", voteAccount: null, name: null, iconUrl: null, version: "0.1.0", clientType: "agave", activatedStake: 1, currentEpochCredits: 1,
  epochSkipRate: 1.5, blocks: 10, votesCast: 20, totalRev: 0.5, priorityFees: 0.1, tipDeposits: 0.2, revPerBlock: 0.05, avgLatency: 120, avgSlotMs: 400,
  asName: "Hetzner", metro: "Falkenstein", isBam: false, delinquent: false,
};
const alpenglowCluster: AlpenglowCluster = { consensusType: "alpenglow", alpenglowFeatureActive: true, finalityP50Ms5m: 150, finalityP95Ms5m: 300, finalityP50Ms1h: null, finalityP95Ms1h: null, epoch: 10, blockHeight: 5 };

const trilliumData: TrilliumData = {
  fetchedAt: 1,
  epochRewards: [
    { epoch: 799, rewards: 1.5, compound_overall_apy: 7.1, jito_passing_eligibility_criteria: true, build_time_score: 85, stake_pools: { JITO: 10 }, total_not_from_stake_pools: 90 },
    { epoch: 798, rewards: 1.4, compound_overall_apy: 7.0 },
  ],
};

function render(props: Partial<ValidatorDetailProps>, network = "mainnet") {
  navigation.pathname = `/${network}`;
  return renderToStaticMarkup(
    <NetworkProvider>
      <ValidatorDetail validator={makeValidator({ name: "Noders Test" })} networkStats={stats} epochInfo={epochInfo} {...props} />
    </NetworkProvider>,
  );
}

describe("ValidatorDetail", () => {
  it("shows the name and the primary metrics, with no link to the page it is on", () => {
    const html = render({});
    for (const text of ["Noders Test", "Activated Stake", "Commission", "Estimated APY", "TVC %", "Skip Rate", "Vote Lag"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain('data-slot="stat-card"');
    expect(html).not.toContain("Full Details");
  });

  it("keeps Estimated APY on stake-weighted clusters", () => {
    const html = render({ networkStats: { ...stats, creditMode: "stake-weighted" }, validator: makeValidator({ name: "Noders Test", estimatedAPY: 5.2 }) });
    expect(html).toContain("Estimated APY");
    expect(html).toContain("5.20%");
    expect(html).toContain("Vote efficiency");
  });

  it("hides Alpenglow live fields the test cluster does not report, and empty panels", () => {
    const html = render({ alpenglowLive: { ...alpenglowLive, clientType: "3" }, alpenglowCluster: { ...alpenglowCluster, finalityP50Ms5m: null, finalityP95Ms5m: null }, alpenglowReported: new Set(["blocks", "votesCast"]) }, "alpenglow");
    expect(html).not.toContain("Revenue (live)");
    expect(html).not.toContain("Avg Latency");
    expect(html).not.toContain("Finality p50");
    expect(html).toContain("Votes Cast");
    expect(html).toContain("Test cluster · live");
    expect(html).toContain("Agave");
  });

  it("shows the validators.app score on its 13-point scale", () => {
    const html = render({ validator: makeValidator({ name: "Noders Test", totalScore: 13 }) });
    expect(html).toContain("validators.app score: 13/13");
    expect(html).not.toContain("/10");
  });

  it("drops the raw-credit epoch trend and its warning on stake-weighted clusters", () => {
    const validator = makeValidator({ name: "Noders Test", epochCredits: 340_000, previousEpochCredits: 425_000 });
    expect(render({ validator })).toContain("Performance declining");
    const html = render({ validator, networkStats: { ...stats, creditMode: "stake-weighted" } });
    expect(html).not.toContain("Epoch Trend");
    expect(html).not.toContain("Performance declining");
  });

  it("shows the comparison, the anchor nav, and the Alpenglow sections", () => {
    const html = render({ trilliumData, alpenglowLive, alpenglowCluster });
    for (const text of ["Against the network", "Overview", "Delegation programs", 'href="#rewards"', 'id="rewards"', "Revenue (live)", "Performance &amp; Latency"]) {
      expect(html, text).toContain(text);
    }
    expect(html).not.toContain("Full Details");
  });

  it("shows the Trillium sections with Trillium data", () => {
    const html = render({ trilliumData });
    for (const text of ["Revenue &amp; APY", "Trillium · E799", "Jito &amp; Programs", "Jito Eligible", "Performance Scores", "Stake Pool Distribution", "Trillium Epoch History"]) {
      expect(html, text).toContain(text);
    }
  });

  it("hides Trillium and staking parts", () => {
    for (const { key, supportsStaking } of NETWORK_LIST) {
      const html = render({ trilliumData: null }, key);
      expect(html, key).not.toMatch(/Revenue (&amp;|&) APY/);
      expect(html.includes("Stake SOL"), key).toBe(supportsStaking);
    }
  });

  it("shows the TVC batch chart with 3 snapshots", () => {
    const tvcBatches = [
      { timestamp: 1_700_000_000_000, credits: 100, maxCredits: 100 },
      { timestamp: 1_700_000_300_000, credits: 200, maxCredits: 200, bestIntervalCredits: 100 },
      { timestamp: 1_700_000_600_000, credits: 290, maxCredits: 300, bestIntervalCredits: 100 },
    ];
    const html = render({ validator: makeValidator({ tvcBatches }) });
    expect(html).toContain("TVC Batch Performance");
    expect(html).toContain('data-slot="line-chart"');
    expect(html).toContain('aria-label="Interval TVC compared with the network best"');
  });

  it("shows each warning as a kit Alert", () => {
    const validator = makeValidator({ delinquent: true, commission: 12, skipRate: 35, voteLagSlots: 200, epochCredits: 80, previousEpochCredits: 100 });
    const html = render({ validator });
    for (const text of [
      "Validator is delinquent - not producing blocks",
      "High commission (12%) - significantly reduces delegator rewards",
      "Critical skip rate (35.0%) - validator is missing many slots",
      "High vote lag (200 slots) - validator votes are falling behind",
      "Performance declining: credits dropped 20.0% from previous epoch",
    ]) {
      expect(html, text).toContain(text);
    }
    expect((html.match(/data-slot="alert"/g) ?? []).length).toBe(5);
  });

  it("renders a validator with null fields without null, NaN, or undefined", () => {
    const validator = makeValidator({ name: null, dataCenterKey: null, softwareVersion: null, skipRate: null, tvcPercent: null, estimatedAPY: null, avatarUrl: null, totalScore: null });
    const html = render({ validator, voteAccountBalance: null, identityBalance: null });
    expect(html).not.toMatch(/>null<|NaN|undefined/);
    expect(html).toContain("N/A");
  });
});
