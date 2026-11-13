import { describe, expect, it } from "vitest";
import {
  apyTone, commissionTone, epochTrendTone, voteAccountBalanceTone, isReviewStale, performanceScoreTone,
  skipRateTone, toneTextClass, tvcTone, voteLagTone,
} from "@/lib/metric-tones";

describe("metric tones", () => {
  it.each([[95, "success"], [94.9, "warning"], [80, "warning"], [79.9, "error"], [null, "neutral"], [Number.NaN, "neutral"]] as const)("tvcTone(%s) is %s", (value, tone) => {
    expect(tvcTone(value)).toBe(tone);
  });
  it.each([[6, "success"], [5.9, "neutral"], [4, "neutral"], [3.9, "warning"], [null, "neutral"]] as const)("apyTone(%s) is %s", (value, tone) => {
    expect(apyTone(value)).toBe(tone);
  });
  it.each([[10, "neutral"], [10.1, "warning"], [0, "neutral"]] as const)("commissionTone(%s) is %s", (value, tone) => {
    expect(commissionTone(value)).toBe(tone);
  });
  it.each([[10, "success"], [10.1, "warning"], [30, "warning"], [30.1, "error"], [null, "neutral"]] as const)("skipRateTone(%s) is %s", (value, tone) => {
    expect(skipRateTone(value)).toBe(tone);
  });
  it.each([[50, "success"], [51, "neutral"], [150, "neutral"], [151, "warning"]] as const)("voteLagTone(%s) is %s", (value, tone) => {
    expect(voteLagTone(value)).toBe(tone);
  });
  it.each([[-5, "neutral"], [-5.1, "error"], [0, "neutral"], [0.1, "success"]] as const)("epochTrendTone(%s) is %s", (value, tone) => {
    expect(epochTrendTone(value)).toBe(tone);
  });
  it.each([[1.59, "error"], [1.6, "neutral"], [null, "neutral"]] as const)("voteAccountBalanceTone(%s) is %s", (value, tone) => {
    expect(voteAccountBalanceTone(value)).toBe(tone);
  });
  it.each([[80, "success"], [79, "warning"], [50, "warning"], [49, "error"]] as const)("performanceScoreTone(%s) is %s", (value, tone) => {
    expect(performanceScoreTone(value)).toBe(tone);
  });

  it("maps a tone to a kit text class", () => {
    expect(toneTextClass("success")).toBe("text-status-success");
    expect(toneTextClass("warning")).toBe("text-status-warning");
    expect(toneTextClass("error")).toBe("text-status-error");
    expect(toneTextClass("neutral")).toBe("text-foreground");
  });

  it("marks a review date older than 90 days as stale, and an invalid date as not stale", () => {
    const now = Date.parse("2026-10-05T12:00:00Z");
    expect(isReviewStale("2026-07-06", now)).toBe(true);
    expect(isReviewStale("2026-07-08", now)).toBe(false);
    expect(isReviewStale("not a date", now)).toBe(false);
  });
});
