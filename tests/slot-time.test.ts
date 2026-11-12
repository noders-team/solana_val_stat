import { describe, expect, it } from "vitest";
import { slotSeconds } from "@/lib/slot-time";
import { NETWORKS } from "@/lib/networks";

describe("slot time for the epoch ETA", () => {
  it("measures seconds per slot from recent performance samples", () => {
    // Mainnet, Nov 2026: ~275 slots per 60s sample (~218 ms slots).
    const samples = Array.from({ length: 10 }, () => ({ numSlots: 275, samplePeriodSecs: 60 }));
    expect(slotSeconds(samples, 0.2)).toBeCloseTo(0.218, 3);
  });

  it("uses only the 10 newest valid samples", () => {
    const samples = [
      ...Array.from({ length: 10 }, () => ({ numSlots: 300, samplePeriodSecs: 60 })),
      { numSlots: 150, samplePeriodSecs: 60 },
    ];
    expect(slotSeconds(samples, null)).toBeCloseTo(0.2, 6);
    expect(slotSeconds([{ numSlots: 0, samplePeriodSecs: 60 }, { numSlots: 300, samplePeriodSecs: 60 }], null)).toBeCloseTo(0.2, 6);
  });

  it("falls back to 200 ms on mainnet and testnet, and to no estimate on the Alpenglow test cluster", () => {
    expect(slotSeconds(null, NETWORKS.mainnet.fallbackSlotSeconds)).toBe(0.2);
    expect(slotSeconds([], NETWORKS.testnet.fallbackSlotSeconds)).toBe(0.2);
    expect(slotSeconds(null, NETWORKS.alpenglow.fallbackSlotSeconds)).toBeNull();
    // Implausible measurements (e.g. a stalled cluster) are not trusted.
    expect(slotSeconds([{ numSlots: 1, samplePeriodSecs: 60 }], 0.2)).toBe(0.2);
  });
});
