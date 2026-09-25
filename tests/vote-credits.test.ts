import { describe, expect, it } from "vitest";
import { parseEpochCredits, stakeWeightedCredits, weightedCreditReference } from "@/lib/vote-credits";

describe("vote credit formats", () => {
  it("does not mistake the testnet migration separator for an epoch or compare across formats", () => {
    const credits: [number, number, number][] = [
      [1040, 100, 0], [1041, 200, 100], [1042, 260, 200],
      [Number.MAX_SAFE_INTEGER + 1, 0, 0], [1042, 500_000_000, 0],
    ];
    expect(parseEpochCredits(credits, 1042)).toEqual({
      history: [[1042, 500_000_000]],
      current: 500_000_000,
      last: 0,
      previous: 0,
      hasSeparator: true,
    });
  });

  it("uses actual epoch numbers on classic clusters instead of array positions", () => {
    expect(parseEpochCredits([[9, 90, 0], [11, 210, 90], [12, 260, 210]], 12)).toEqual({
      history: [[9, 90], [11, 120], [12, 50]],
      current: 50,
      last: 120,
      previous: 0,
      hasSeparator: false,
    });
  });

  it("detects a stake-proportional stream and ignores an extreme reference outlier", () => {
    const samples = Array.from({ length: 30 }, (_, i) => ({
      activatedStake: 10_000 * (i + 1),
      currentEpochCredits: 5_000_000_000 * (i + 1),
      delinquent: false,
    }));
    expect(stakeWeightedCredits(samples, 200_000, false)).toBe(true);
    expect(stakeWeightedCredits(samples.map(v => ({ ...v, currentEpochCredits: 200_000 })), 200_000, false)).toBe(false);
    samples[0].currentEpochCredits *= 10;
    expect(weightedCreditReference(samples)).toBe(500_000);
  });
});
