import { describe, expect, it } from "vitest";
import { estimatedInflationApy } from "@/lib/vote-credits";

describe("estimated inflation APY", () => {
  it("scales the supply inflation rate to staked SOL in stake-weighted mode", () => {
    // Mainnet, epoch 1084: 3.56% inflation, 637.4M SOL supply, 433.4M SOL staked,
    // 98.71% vote efficiency, 0% commission. Trillium reported 5.41% delegator
    // inflation APY for this validator's previous epoch.
    const apy = estimatedInflationApy(3.5603, 637_432_735, 433_416_361, 98.71, 0);
    expect(apy).toBeCloseTo(5.17, 2);
  });

  it("applies commission and caps performance at 100%", () => {
    expect(estimatedInflationApy(4, 600, 400, 120, 10)).toBeCloseTo(5.4, 6);
  });

  it("stays unavailable without measured efficiency, inflation or supply", () => {
    expect(estimatedInflationApy(3.56, 637e6, 433e6, null, 0)).toBeNull();
    expect(estimatedInflationApy(null, 637e6, 433e6, 99, 0)).toBeNull();
    expect(estimatedInflationApy(3.56, null, 433e6, 99, 0)).toBeNull();
    expect(estimatedInflationApy(3.56, 100, 433e6, 99, 0)).toBeNull();
  });
});
