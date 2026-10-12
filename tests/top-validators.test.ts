import { describe, expect, it } from "vitest";
import { largestValidators, topPerformers } from "@/lib/top-validators";
import { makeValidator } from "./fixtures/validators";

describe("largestValidators", () => {
  it("takes the n validators with the most stake, largest first", () => {
    const validators = [100, 500, 300, 900, 200].map(stake => makeValidator({ activatedStake: stake }));
    expect(largestValidators(validators, 3).map(v => v.activatedStake)).toEqual([900, 500, 300]);
  });

  it("orders equal stake by the vote key and does not change the input", () => {
    const b = makeValidator({ votePubkey: "B", activatedStake: 5 });
    const a = makeValidator({ votePubkey: "A", activatedStake: 5 });
    const input = [b, a];
    expect(largestValidators(input).map(v => v.votePubkey)).toEqual(["A", "B"]);
    expect(input).toEqual([b, a]);
  });

  it("takes 10 by default", () => {
    expect(largestValidators(Array.from({ length: 12 }, () => makeValidator()))).toHaveLength(10);
  });
});

describe("topPerformers", () => {
  it("leaves out delinquent validators and validators with no TVC", () => {
    const good = makeValidator({ tvcPercent: 90 });
    const validators = [makeValidator({ tvcPercent: 99, delinquent: true }), makeValidator({ tvcPercent: null }), makeValidator({ tvcPercent: Number.NaN }), good];
    expect(topPerformers(validators)).toEqual([good]);
  });

  it("orders by TVC, then by stake, then by the vote key", () => {
    const low = makeValidator({ votePubkey: "L", tvcPercent: 95, activatedStake: 900 });
    const smallTop = makeValidator({ votePubkey: "S", tvcPercent: 99, activatedStake: 100 });
    const bigTop = makeValidator({ votePubkey: "B", tvcPercent: 99, activatedStake: 500 });
    const tieB = makeValidator({ votePubkey: "D", tvcPercent: 99, activatedStake: 100 });
    expect(topPerformers([low, smallTop, bigTop, tieB]).map(v => v.votePubkey)).toEqual(["B", "D", "S", "L"]);
  });

  it("ranks at the shown precision, then by the skip rate", () => {
    const hidden = makeValidator({ votePubkey: "A", tvcPercent: 99.996, skipRate: 1 });
    const clean = makeValidator({ votePubkey: "B", tvcPercent: 100, skipRate: 0.5 });
    expect(topPerformers([hidden, clean]).map(v => v.votePubkey)).toEqual(["B", "A"]);
    // The hidden decimals do not decide: 100 with a worse skip rate does not beat 99.996 with a better one.
    const worse = makeValidator({ votePubkey: "C", tvcPercent: 100, skipRate: 1 });
    const better = makeValidator({ votePubkey: "D", tvcPercent: 99.996, skipRate: 0.5 });
    expect(topPerformers([worse, better]).map(v => v.votePubkey)).toEqual(["D", "C"]);
  });

  it("puts a validator with no skip rate after one with a skip rate at the same shown TVC", () => {
    const none = makeValidator({ votePubkey: "A", tvcPercent: 100, skipRate: null, activatedStake: 900 });
    const some = makeValidator({ votePubkey: "B", tvcPercent: 100, skipRate: 3, activatedStake: 1 });
    expect(topPerformers([none, some]).map(v => v.votePubkey)).toEqual(["B", "A"]);
  });

  it("puts 99.994 (shown 99.99%) after 99.996 (shown 100.00%)", () => {
    const lower = makeValidator({ votePubkey: "A", tvcPercent: 99.994, skipRate: 0 });
    const higher = makeValidator({ votePubkey: "B", tvcPercent: 99.996, skipRate: 5 });
    expect(topPerformers([lower, higher]).map(v => v.votePubkey)).toEqual(["B", "A"]);
  });

  it("takes n and does not change the input", () => {
    const input = [makeValidator({ tvcPercent: 90 }), makeValidator({ tvcPercent: 99 })];
    const copy = [...input];
    expect(topPerformers(input, 1)).toHaveLength(1);
    expect(input).toEqual(copy);
  });
});
