import { describe, expect, it } from "vitest";
import { formatCommissionPercent, reportedAlpenglowFields } from "@/lib/display-metrics";
import { NETWORKS } from "@/lib/networks";
import type { AlpenglowValidatorLive } from "@/lib/types";

describe("formatCommissionPercent", () => {
  it("shows valid percentages and hides values with ambiguous units", () => {
    expect(formatCommissionPercent(5)).toBe("5%");
    expect(formatCommissionPercent(2.5)).toBe("2.50%");
    expect(formatCommissionPercent(10000)).toBe("Units unverified");
    expect(formatCommissionPercent(-1)).toBe("Units unverified");
    expect(formatCommissionPercent(null)).toBe("N/A");
  });
});

describe("Alpenglow test cluster live fields", () => {
  // Shape of the live feed in Nov 2026: revenue all zero, latency all null,
  // votes cast reported by a few validators.
  const row = (votesCast: number, epochSkipRate: number) => ({
    totalRev: 0, priorityFees: 0, tipDeposits: 0, revPerBlock: 0,
    avgLatency: null, avgSlotMs: null, epochSkipRate, blocks: 264, votesCast,
  }) as unknown as AlpenglowValidatorLive;

  it("reports only fields that are non-zero for at least one validator", () => {
    const reported = reportedAlpenglowFields([row(0, 0), row(12, 0), row(0, 4.5)]);
    expect([...reported].sort()).toEqual(["blocks", "epochSkipRate", "votesCast"]);
  });

  it("labels the separate cluster as a test cluster without changing its URL key", () => {
    expect(NETWORKS.alpenglow.key).toBe("alpenglow");
    expect(NETWORKS.alpenglow.label).toBe("Alpenglow test cluster");
  });
});
