import { describe, expect, it } from "vitest";
import { activeFilterCount, countryOf, countryOptions, DEFAULT_FILTERS, filterValidators, locationOf, versionOptions } from "@/lib/validator-filters";
import { makeValidator } from "./fixtures/validators";

describe("validator filters", () => {
  const a = makeValidator({ name: "Alpha", commission: 0, activatedStake: 2_000_000, softwareVersion: "2.2.1", dataCenterKey: "24940-DE-Falkenstein", inSuperminority: true });
  const b = makeValidator({ name: "Beta", commission: 4, activatedStake: 500_000, softwareVersion: "2.2.1", dataCenterKey: "16509-US-Ashburn" });
  const c = makeValidator({ name: null, commission: 8, activatedStake: 50_000, softwareVersion: null, dataCenterKey: null, delinquent: true });
  const d = makeValidator({ name: "Delta", commission: 100, activatedStake: 5_000, softwareVersion: "0.505.2", dataCenterKey: "24940-DE-Nuremberg" });
  const all = [a, b, c, d];

  it("parses the country and the location of a data center key", () => {
    expect(countryOf("24940-DE-Falkenstein")).toBe("DE");
    expect(countryOf(null)).toBeNull();
    expect(countryOf("nodash")).toBeNull();
    expect(locationOf("24940-DE-Falkenstein")).toBe("DE-Falkenstein");
    expect(locationOf("24940-DE")).toBe("24940-DE");
    expect(locationOf(null)).toBeNull();
  });

  it("gives the version and the country options by count, with labels", () => {
    expect(versionOptions(all)).toEqual([
      { value: "2.2.1", label: "v2.2.1 (2)", count: 2 },
      { value: "unknown", label: "Unknown (1)", count: 1 },
      { value: "0.505.2", label: "v0.505.2 (1)", count: 1 },
    ]);
    expect(versionOptions(all, 1)).toHaveLength(1);
    expect(countryOptions(all)).toEqual([
      { value: "DE", label: "DE (2)", count: 2 },
      { value: "US", label: "US (1)", count: 1 },
    ]);
  });

  it("returns all validators with the default filters", () => {
    expect(filterValidators(all, DEFAULT_FILTERS)).toEqual(all);
    expect(activeFilterCount(DEFAULT_FILTERS)).toBe(0);
  });

  it("filters by commission, stake size, version, country, superminority, and delinquency", () => {
    expect(filterValidators(all, { ...DEFAULT_FILTERS, commission: "0" })).toEqual([a]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, commission: "0-5" })).toEqual([b]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, commission: "5-10" })).toEqual([c]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, commission: "10+" })).toEqual([d]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, stakeSize: "whale" })).toEqual([a]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, stakeSize: "mid" })).toEqual([b]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, stakeSize: "small" })).toEqual([c]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, stakeSize: "micro" })).toEqual([d]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, version: "unknown" })).toEqual([c]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, country: "DE" })).toEqual([a, d]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, superminority: "in" })).toEqual([a]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, superminority: "out" })).toEqual([b, c, d]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, showDelinquent: false })).toEqual([a, b, d]);
    expect(activeFilterCount({ ...DEFAULT_FILTERS, commission: "0", country: "DE", search: "x", showDelinquent: false })).toBe(2);
  });

  it("searches the vote key, the node key, the name, and the data center key, without case", () => {
    expect(filterValidators(all, { ...DEFAULT_FILTERS, search: "alpha" })).toEqual([a]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, search: "ashburn" })).toEqual([b]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, search: c.votePubkey.slice(0, 8).toLowerCase() })).toEqual([c]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, search: "no match" })).toEqual([]);
    expect(filterValidators([], DEFAULT_FILTERS)).toEqual([]);
  });
});
