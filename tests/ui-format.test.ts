import { describe, expect, it } from "vitest";
import { formatCompactNumber, formatCompactStake, formatEpochEta, formatSol, truncateKey } from "@/lib/ui-format";

describe("ui-format", () => {
  it.each([
    [2_345_678, "2.35M"],
    [1_000_000, "1.00M"],
    [456_700, "456.7K"],
    [1_000, "1.0K"],
    [12.3456, "12.35"],
    [0, "0.00"],
  ])("formatCompactStake(%s) is %s", (sol, text) => {
    expect(formatCompactStake(sol)).toBe(text);
  });

  it("formats SOL with en-US separators and fixed decimals", () => {
    expect(formatSol(1234.567)).toBe("1,234.57");
    expect(formatSol(0.5, 4)).toBe("0.5000");
  });

  it("shortens a key with an ellipsis and keeps a short key", () => {
    expect(truncateKey("Abcd1234567890wxyz")).toBe("Abcd…wxyz");
    expect(truncateKey("Abcd1234567890wxyz", 8, 6)).toBe("Abcd1234…90wxyz");
    expect(truncateKey("Abcdwxyz1")).toBe("Abcdwxyz1");
  });

  it("formats compact numbers in en-US", () => {
    expect(formatCompactNumber(1_234_567)).toBe("1.23M");
    expect(formatCompactNumber(950)).toBe("950");
  });

  it("gives the epoch ETA in hours and minutes, or days and hours from 24 h", () => {
    expect(formatEpochEta(3 * 3600 + 25 * 60)).toBe("3h 25m");
    expect(formatEpochEta(26 * 3600)).toBe("1d 2h");
    expect(formatEpochEta(0)).toBe("0h 0m");
  });
});
