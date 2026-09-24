import { describe, expect, it } from "vitest";
import type { ValidatorData } from "@/lib/types";
import { findValidators } from "@/lib/validator-tools";

const validators = [
  { name: "North Node", nodePubkey: "identity-north", votePubkey: "vote-north", activatedStake: 100 },
  { name: "South Node", nodePubkey: "identity-south", votePubkey: "vote-south", activatedStake: 200 },
  { name: null, nodePubkey: "identity-unknown", votePubkey: "vote-unknown", activatedStake: 50 },
  { name: "vote-south operator", nodePubkey: "identity-operator", votePubkey: "vote-operator", activatedStake: 300 },
] as ValidatorData[];

describe("findValidators", () => {
  it("matches names, identities and vote accounts without case sensitivity", () => {
    expect(findValidators(validators, "NORTH").map((item) => item.votePubkey)).toEqual(["vote-north"]);
    expect(findValidators(validators, "identity-south").map((item) => item.votePubkey)).toEqual(["vote-south"]);
    expect(findValidators(validators, "vote-unknown").map((item) => item.votePubkey)).toEqual(["vote-unknown"]);
  });

  it("requires at least two characters and puts exact addresses before partial matches", () => {
    expect(findValidators(validators, "n")).toEqual([]);
    expect(findValidators(validators, "vote-south").map((item) => item.votePubkey)).toEqual(["vote-south", "vote-operator"]);
  });
});
