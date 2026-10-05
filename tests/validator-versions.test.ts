import { describe, expect, it } from "vitest";
import {
  compareValidatorVersions,
  versionsFromKey,
  versionsKey,
  isValidatorVersionOutdated,
  referenceVersionForClient,
  validatorClientFamily,
} from "@/lib/validator-versions";

const references = ["4.3.0", "26.9.4", "0.1204.40300"];

describe("validator software versions", () => {
  it("keeps Agave, Firedancer and Frankendancer release lines separate", () => {
    expect(validatorClientFamily("4.3.0")).toBe("agave");
    expect(validatorClientFamily("26.09.4")).toBe("firedancer");
    expect(validatorClientFamily("0.1204.40300")).toBe("frankendancer");
    expect(validatorClientFamily("unknown")).toBe("unknown");
    expect(referenceVersionForClient("26.9.4", references)).toBe("26.9.4");
    expect(isValidatorVersionOutdated("26.9.4", references)).toBe(false);
    expect(isValidatorVersionOutdated("0.1204.40300", references)).toBe(false);
  });

  it("compares only versions of the same client and tolerates zero-padded months", () => {
    expect(compareValidatorVersions("26.09.4", "26.9.4")).toBe(0);
    expect(isValidatorVersionOutdated("26.8.5", references)).toBe(true);
    expect(isValidatorVersionOutdated("0.1202.40302", references)).toBe(true);
    expect(isValidatorVersionOutdated("4.2.2", references)).toBe(true);
    expect(isValidatorVersionOutdated("26.9.4", ["4.3.0", "0.1204.40300"])).toBe(false);
    expect(isValidatorVersionOutdated("unknown", references)).toBe(false);
  });
});

describe("reference versions memo key", () => {
  it("is equal for 2 different arrays with the same versions, so the columns keep their identity", () => {
    expect(versionsKey(["4.3.0", "26.9.4"])).toBe(versionsKey(["4.3.0", "26.9.4"]));
    expect(versionsKey(["4.3.0"])).not.toBe(versionsKey(["4.3.1"]));
  });

  it("turns a key back into the same versions", () => {
    expect(versionsFromKey(versionsKey(references))).toEqual(references);
    expect(versionsFromKey(versionsKey([]))).toEqual([]);
  });
});
