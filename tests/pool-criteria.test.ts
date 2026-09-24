import { describe, expect, it } from "vitest";
import { criterionTitle, describeCriterionRule } from "@/lib/pool-criteria";

describe("pool criterion copy", () => {
  it("turns known validator checks into readable conditions", () => {
    expect(criterionTitle("jito_client")).toBe("Jito client");
    expect(describeCriterionRule({ field: "is_jito", op: "==", value: true })).toBe("Validator runs the Jito client");
    expect(describeCriterionRule({ field: "activated_stake", op: ">=", value: 44502 })).toBe("At least 44,502 SOL in active stake");
  });
});
