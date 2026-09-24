import { describe, expect, it } from "vitest";
import { batchPerformance } from "@/components/ValidatorCharts";

describe("interval TVC chart", () => {
  it("compares interval increments, not cumulative counters", () => {
    expect(batchPerformance([{ timestamp: 1, credits: 100, maxCredits: 200 }, { timestamp: 2, credits: 190, maxCredits: 300 }])[0].percent).toBe(90);
  });
  it("leaves resets and zero references unavailable", () => {
    const result = batchPerformance([{ timestamp: 1, credits: 100, maxCredits: 200 }, { timestamp: 2, credits: 10, maxCredits: 20 }, { timestamp: 3, credits: 20, maxCredits: 20 }]);
    expect(result.map(p => p.percent)).toEqual([null, null]);
  });
  it("does not silently clamp a ratio above 100", () => {
    expect(batchPerformance([{ timestamp: 1, credits: 0, maxCredits: 0 }, { timestamp: 2, credits: 110, maxCredits: 100 }])[0].percent).toBeCloseTo(110);
  });
});
