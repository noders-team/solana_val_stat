import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EpochInfo, NetworkStats, ValidatorsResponse } from "@/lib/types";
import { cacheValidators, cachedValidators } from "@/lib/validators-cache";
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

const response: ValidatorsResponse = {
  validators: [makeValidator({ name: "Aurora" }), makeValidator({ name: "Borealis" })],
  networkStats: stats,
  epochInfo,
  network: "mainnet",
  timestamp: 1_700_000_000_000,
};

describe("validators cache", () => {
  it("is empty at the start, then returns the response of its network only", () => {
    expect(cachedValidators("mainnet")).toBeNull();
    cacheValidators("mainnet", response);
    expect(cachedValidators("mainnet")).toBe(response);
    expect(cachedValidators("testnet")).toBeNull();
  });

  it("shows the Dashboard data at once from the cache, with no loading state", async () => {
    cacheValidators("mainnet", response);
    const { default: Dashboard } = await import("@/app/[network]/Dashboard");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><Dashboard /></NetworkProvider>);
    expect(html).toContain("800");
    expect(html).toContain("Aurora");
    expect(html).not.toContain('aria-busy="true"');
  });
});
