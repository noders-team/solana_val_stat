import { describe, expect, it } from "vitest";
import { amountToBaseUnits } from "@/components/ui/ui-kit/components/amount-input";
import { FEE_RESERVE_LAMPORTS, MIN_STAKE_LAMPORTS, maxStakeLamports, validateStakeAmount } from "@/lib/stake-amount";

const lamports = (sol: string) => amountToBaseUnits(sol, 9);

describe("maxStakeLamports", () => {
  it("is the balance minus the fee reserve, never below 0", () => {
    expect(maxStakeLamports(1_000_000_000n)).toBe(1_000_000_000n - FEE_RESERVE_LAMPORTS);
    expect(maxStakeLamports(5n)).toBe(0n);
  });

  it("is null while the balance is unknown", () => {
    expect(maxStakeLamports(null)).toBeNull();
  });
});

describe("validateStakeAmount", () => {
  it("accepts the Max value of a balance whose float round trip is above the max (65.841214806 SOL)", () => {
    const max = maxStakeLamports(65_851_214_806n);
    expect(max).toBe(lamports("65.841214806"));
    expect(validateStakeAmount(lamports("65.841214806"), max)).toBeNull();
  });

  it("rejects 1 lamport above the max", () => {
    const max = maxStakeLamports(65_851_214_806n);
    expect(validateStakeAmount(lamports("65.841214807"), max)).toBe("max");
  });

  it("rejects a value below the rent-exempt minimum, and accepts the minimum", () => {
    expect(validateStakeAmount(MIN_STAKE_LAMPORTS - 1n, 10n ** 9n)).toBe("min");
    expect(validateStakeAmount(MIN_STAKE_LAMPORTS, 10n ** 9n)).toBeNull();
  });

  it("gives no error for an empty value", () => {
    expect(validateStakeAmount(null, 10n ** 9n)).toBeNull();
  });

  it("checks only the minimum when the balance is unknown", () => {
    expect(validateStakeAmount(10n ** 12n, null)).toBeNull();
    expect(validateStakeAmount(1n, null)).toBe("min");
  });
});
