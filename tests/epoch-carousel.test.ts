import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import EpochCarousel, { selectEpochs } from "@/components/EpochCarousel";
import type { ValidatorData } from "@/lib/types";

describe("epoch carousel", () => {
  it("sorts and limits to five, selecting the last completed epoch", () => {
    const result = selectEpochs([[6,60],[2,20],[5,50],[1,10],[3,30],[4,40]],6);
    expect(result.epochs.map(([id]) => id)).toEqual([2,3,4,5,6]);
    expect(result.defaultEpoch).toBe(5);
  });
  it("handles a single current epoch", () => {
    expect(selectEpochs([[9,1]],9).defaultEpoch).toBe(9);
    expect(selectEpochs([],9).defaultEpoch).toBeUndefined();
  });
  it("does not substitute live stake for missing historical values", () => {
    const validator = { epochCreditsHistory: [[10,100],[11,5]], activatedStake: 987654, commission: 8 } as ValidatorData;
    const html = renderToStaticMarkup(createElement(EpochCarousel, { validator, currentEpoch:11, bestCredits:{10:100} }));
    expect(html).toContain("Epoch 10");
    expect(html).toContain("Not recorded");
    expect(html).not.toContain("987,654");
  });
  it("shows completed-epoch metrics from Trillium with attribution", () => {
    const validator = { epochCreditsHistory: [[10,100],[11,5]], activatedStake: 987654, commission: 8 } as ValidatorData;
    const rewards = [{ epoch: 10, skip_rate: "0.25", commission: 5, total_from_stake_pools: 600, total_not_from_stake_pools: 400 }];
    const html = renderToStaticMarkup(createElement(EpochCarousel, { validator, currentEpoch: 11, bestCredits: { 10: 100 }, rewards }));
    expect(html).toContain("0.25%");
    expect(html).toContain("1,000 SOL");
    expect(html).toContain("Data: Trillium");
  });
  it("shows live vote efficiency but does not compare stake-weighted historical credits as TVC", () => {
    const validator = { epochCreditsHistory: [[12, 500_000_000]], tvcPercent: 89.5, activatedStake: 1_000, commission: 5 } as ValidatorData;
    const html = renderToStaticMarkup(createElement(EpochCarousel, {
      validator, currentEpoch: 12, bestCredits: { 12: 9_000_000_000 }, weightedCredits: true,
    }));
    expect(html).toContain("Vote efficiency");
    expect(html).toContain("89.5%");
    expect(html).not.toContain("Credits below network best");
    expect(html).toContain("90th percentile");
  });
  it("shows stake-weighted efficiency for a completed epoch from its snapshot, and Not recorded without one", () => {
    const validator = { epochCreditsHistory: [[10, 400], [11, 500], [12, 50]], tvcPercent: 90, activatedStake: 1_000, commission: 5 } as ValidatorData;
    const history = [{ epoch: 11, timestamp: 0, votePubkey: "v", credits: 490, stake: 1_000, skipRate: 0, commission: 5, voteEfficiency: 97.25 }];
    const props = { validator, currentEpoch: 12, bestCredits: {}, weightedCredits: true, history };
    const html = renderToStaticMarkup(createElement(EpochCarousel, props));
    expect(html).toContain("Epoch 11");
    expect(html).toContain("97.25%");
    expect(html).toContain("last snapshot of that epoch");
    const missing = renderToStaticMarkup(createElement(EpochCarousel, { ...props, history: [] }));
    expect(missing).toMatch(/Vote efficiency<\/div>(?:(?!stat-card-label).)*Not recorded/);
  });
});
