import { describe, expect, it } from "vitest";
import { validatorProfileHref, validatorsHref, validatorsSearchHref } from "@/lib/validators-search";

describe("validators links", () => {
  it("gives the validators page of the network", () => {
    expect(validatorsHref("alpenglow")).toBe("/alpenglow/validators");
  });

  it("gives the page of a validator identity in the network", () => {
    expect(validatorProfileHref("testnet", "Node0001BBBB")).toBe("/testnet/validator/Node0001BBBB");
  });

  it.each([
    ["", "/mainnet/validators"],
    ["   ", "/mainnet/validators"],
    [" noders ", "/mainnet/validators?q=noders"],
    ["a b&c", "/mainnet/validators?q=a%20b%26c"],
  ])("search %j goes to %s", (query, href) => {
    expect(validatorsSearchHref("mainnet", query)).toBe(href);
  });
});
