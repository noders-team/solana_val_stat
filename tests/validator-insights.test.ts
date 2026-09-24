import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EpochRibbon, StakeSources } from "@/components/ValidatorInsights";
import type { ValidatorData } from "@/lib/types";

describe("validator insight data boundaries", () => {
  it("does not imply total-stake shares when direct delegation is missing", () => {
    const html = renderToStaticMarkup(createElement(StakeSources, { reward: { stake_pools: { JITO: 10 } } }));
    expect(html).toContain("Shares below cover reported pools only");
    expect(html).toContain("100.0");
  });
  it("includes direct delegation and aggregates all remaining pool stake", () => {
    const html = renderToStaticMarkup(createElement(StakeSources, { reward: {
      total_not_from_stake_pools: 50, total_from_stake_pools: 50,
      stake_pools: { A: 10, B: 10, C: 10, D: 10, E: 10 },
    } }));
    expect(html).toContain("Direct delegation");
    expect(html).toContain("Other pools");
    expect(html).toContain("50.0");
    expect((html.match(/width:10%/g) ?? []).length).toBe(5);
  });
  it("does not turn a missing epoch reference into a zero performance score", () => {
    const validator = { epochCreditsHistory: [[10, 30]] } as ValidatorData;
    const html = renderToStaticMarkup(createElement(EpochRibbon, { validator, bestCredits: {}, currentEpoch: 11 }));
    expect(html).toContain("No reference");
    expect(html).toContain("not recorded");
    expect(html).not.toContain("NaN");
  });
});
