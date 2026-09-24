import { describe, it, expect } from "vitest";
import { isValidatorLogoId, validatorLogoId, validatorLogoSource } from "@/lib/validator-logo-url";

const id = "paqlvqfscm27eeew8qkg5ulh2oys";

describe("validator logo registry IDs", () => {
  it("accepts only the validators.app image host and exact object IDs", () => {
    expect(validatorLogoId(validatorLogoSource(id))).toBe(id);
    expect(validatorLogoId(`http://prod-validators.nyc3.digitaloceanspaces.com/${id}`)).toBe(id);
    expect(isValidatorLogoId(id)).toBe(true);
  });

  it("rejects arbitrary hosts, paths, and URL suffixes", () => {
    expect(validatorLogoId(`https://example.com/${id}`)).toBeNull();
    expect(validatorLogoId(`https://prod-validators.nyc3.digitaloceanspaces.com/${id}/extra`)).toBeNull();
    expect(validatorLogoId(`https://prod-validators.nyc3.digitaloceanspaces.com/${id}?size=1`)).toBeNull();
    expect(validatorLogoId("file:///etc/passwd")).toBeNull();
    expect(isValidatorLogoId("../avatar")).toBe(false);
  });
});
