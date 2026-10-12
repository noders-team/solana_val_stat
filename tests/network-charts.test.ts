import { describe, expect, it } from "vitest";
import { commissionDistribution, dataCenterDistribution, stakeDistribution, versionDistribution } from "@/lib/network-charts";
import type { NetworkStats } from "@/lib/types";
import { makeValidator } from "./fixtures/validators";

describe("network charts data", () => {
  it("counts active validators in the commission buckets and leaves out the empty ones", () => {
    const validators = [0, 0, 3, 8, 15, 30, 100].map(commission => makeValidator({ commission }));
    validators.push(makeValidator({ commission: 0, delinquent: true }));
    const result = commissionDistribution(validators);
    expect(result.items.map(item => [item.label, item.value])).toEqual([
      ["0%", 2], ["1-5%", 1], ["6-10%", 1], ["11-20%", 1], ["21-50%", 1], ["51-100%", 1],
    ]);
    expect(result.items[0].sub).toBe("2 (28.6%)");
    expect(result.max).toBe(2);
    expect(commissionDistribution([makeValidator({ commission: 7 })]).items.map(item => item.label)).toEqual(["6-10%"]);
    expect(commissionDistribution([])).toMatchObject({ items: [], max: 0 });
  });

  it("lists the top 20 by stake and groups the rest as Others", () => {
    const validators = Array.from({ length: 22 }, (_, i) => makeValidator({ activatedStake: 1000 - i, stakePercent: 1, name: `V${i}` }));
    validators.push(makeValidator({ delinquent: true, activatedStake: 99999, name: "Down" }));
    const result = stakeDistribution(validators);
    expect(result.items).toHaveLength(21);
    expect(result.items[0]).toMatchObject({ label: "V0", sub: "1.00%" });
    expect(result.items[20]).toMatchObject({ label: "Others (2)", value: 2, sub: "2.00%", tone: "muted" });
    expect(result.max).toBe(2);
    expect(stakeDistribution([])).toMatchObject({ items: [], max: 0 });
  });

  it("groups by location, sorts by count, and names a missing key Unknown", () => {
    const result = dataCenterDistribution([
      makeValidator({ dataCenterKey: "1-DE-Falkenstein", stakePercent: 1 }),
      makeValidator({ dataCenterKey: "2-DE-Falkenstein", stakePercent: 0.5 }),
      makeValidator({ dataCenterKey: "3-US-Ashburn", stakePercent: 2 }),
      makeValidator({ dataCenterKey: null, stakePercent: 1 }),
    ]);
    expect(result.items.map(item => item.label)).toEqual(["DE-Falkenstein", "US-Ashburn", "Unknown"]);
    expect(result.items[0].sub).toBe("2 (1.5% stake)");
    expect(result.max).toBe(2);
    expect(dataCenterDistribution([]).items).toEqual([]);
  });

  it("sorts versions by count and marks the latest ones", () => {
    const stats = {
      totalValidators: 10,
      versionDistribution: { "2.2.1": 6, "2.1.0": 3, unknown: 1 },
      latestVersions: ["2.2.1"],
    } as unknown as NetworkStats;
    const result = versionDistribution(stats);
    expect(result.items.map(item => [item.label, item.tone, item.sub])).toEqual([
      ["v2.2.1", "chart", "6 (60.0%)"], ["v2.1.0", "muted", "3 (30.0%)"], ["Unknown", "muted", "1 (10.0%)"],
    ]);
    expect(result.sub).toBe("Latest: v2.2.1");
    expect(result.max).toBe(6);
    expect(versionDistribution({ ...stats, versionDistribution: {}, latestVersions: [] }).items).toEqual([]);
  });
});
