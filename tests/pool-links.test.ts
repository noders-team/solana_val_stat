import { describe, expect, it } from "vitest";
import { getPoolCatalogue } from "@/lib/pools";
import { POOL_PROFILES } from "@/lib/pool-profiles";
import { currentPoolUrl, poolApplicationUrl } from "@/lib/pool-links";

describe("pool links", () => {
  it("replaces obsolete registry destinations while leaving valid sources alone", () => {
    expect(currentPoolUrl("https://dynosol.xyz/")).toBe("https://www.dynosol.io/");
    expect(currentPoolUrl("https://aeropool.io/apply")).toBe("https://phase.cc/apply");
    expect(currentPoolUrl("https://docs.jpool.one/technical-details/smart-strategy/inclusion-and-removal-criteria"))
      .toBe("https://docs.jpool.one/validator-docs/delegation-strategy/inclusion-and-removal-criteria");
    expect(currentPoolUrl("https://solblaze.org/")).toBe("https://solblaze.org/");
  });

  it("uses the current official participation pages", () => {
    expect(poolApplicationUrl("jagpool", "https://docs.jagpool.xyz/"))
      .toBe("https://www.jagpool.xyz/apply");
    expect(poolApplicationUrl("jpool", "https://forms.gle/JhKfVrsivv1d1dSY9"))
      .toContain("/how-to-join-jpool-delegation-program");
    expect(poolApplicationUrl("phase", "https://aeropool.io/apply"))
      .toBe("https://phase.cc/apply");
  });

  it("does not expose known dead destinations in the catalogue or card profiles", () => {
    const urls = [
      ...Object.values(POOL_PROFILES).flatMap((profile) => [profile.website, profile.docs]),
      ...getPoolCatalogue().flatMap((entry) => [
        entry.applicationUrl,
        ...((entry.criteria ?? []).map((criterion) => criterion.sourceUrl)),
      ]),
    ].filter(Boolean);
    expect(urls).not.toContain("https://dynosol.xyz/");
    expect(urls).not.toContain("https://aeropool.io/apply");
    expect(urls).not.toContain("https://forms.gle/JhKfVrsivv1d1dSY9");
    expect(urls).not.toContain("https://docs.jpool.one/technical-details/smart-strategy/inclusion-and-removal-criteria");
  });
});
