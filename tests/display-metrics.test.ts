import { describe, expect, it } from "vitest";
import { formatCommissionPercent } from "@/lib/display-metrics";

describe("formatCommissionPercent", () => {
  it("shows valid percentages and hides values with ambiguous units", () => {
    expect(formatCommissionPercent(5)).toBe("5%");
    expect(formatCommissionPercent(2.5)).toBe("2.50%");
    expect(formatCommissionPercent(10000)).toBe("Units unverified");
    expect(formatCommissionPercent(-1)).toBe("Units unverified");
    expect(formatCommissionPercent(null)).toBe("N/A");
  });
});
