import { describe, expect, it } from "vitest";
import { batchPerformance } from "@/components/ValidatorCharts";
import { bestIntervalCredits } from "@/lib/tvc-batches";

describe("interval TVC chart", () => {
  it("compares interval increments, not cumulative counters", () => {
    expect(batchPerformance([{ timestamp: 1, credits: 100, maxCredits: 200 }, { timestamp: 2, credits: 190, maxCredits: 300, bestIntervalCredits: 100 }])[0].percent).toBe(90);
  });
  it("leaves resets and zero references unavailable", () => {
    const result = batchPerformance([{ timestamp: 1, credits: 100, maxCredits: 200 }, { timestamp: 2, credits: 10, maxCredits: 20, bestIntervalCredits: 50 }, { timestamp: 3, credits: 20, maxCredits: 20 }]);
    expect(result.map(p => p.percent)).toEqual([null, null]);
  });
  it("uses the highest interval gain, even when the cumulative leader gains less", () => {
    const before = new Map([["leader", 4_604_095], ["challenger", 4_602_861]]);
    const after = new Map([["leader", 4_613_231], ["challenger", 4_612_013]]);
    const reference = bestIntervalCredits(before, after);
    expect(reference).toBe(9_152);
    const point = batchPerformance([
      { timestamp: 1, credits: 4_602_861, maxCredits: 4_604_095 },
      { timestamp: 2, credits: 4_612_013, maxCredits: 4_613_231, bestIntervalCredits: reference },
    ])[0];
    expect(point).toMatchObject({ earned: 9_152, reference: 9_152, percent: 100 });
  });
  it("does not present an incomplete or inconsistent reference as a percentage", () => {
    expect(batchPerformance([{ timestamp: 1, credits: 0, maxCredits: 0 }, { timestamp: 2, credits: 110, maxCredits: 100 }])[0].percent).toBeNull();
    expect(batchPerformance([{ timestamp: 1, credits: 0, maxCredits: 0 }, { timestamp: 2, credits: 110, maxCredits: 100, bestIntervalCredits: 100 }])[0].percent).toBeNull();
  });
});
