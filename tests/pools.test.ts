import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { getPoolCatalogue, verdictsFor } from "@/lib/pools";

const NODERS = "94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z";
const index = JSON.parse(readFileSync("tests/fixtures/pool-index.json", "utf8"));

const metrics = {
  voteAccount: NODERS,
  activated_stake: 110662,
  commission: 0,
  mev_commission_bps: 0,
  epochs_active: 262,
  skip_rate: 0,
  vote_success: 99.82,
  wiz_score_30d_mean: 89.85,
  superminority: false,
  is_jito: true,
};

describe("getPoolCatalogue", () => {
  it("lists all twelve channels with their application mode", () => {
    const c = getPoolCatalogue();
    expect(c).toHaveLength(12);
    const byPool = Object.fromEntries(c.map((e) => [e.pool, e]));
    expect(byPool.shinobi.application).toBe("none");
    expect(byPool.phase.application).toBe("form");
  });

  it("reports how many criteria of each kind a channel carries", () => {
    const jito = getPoolCatalogue().find((e) => e.pool === "jito")!;
    expect(jito.criteriaCounts.auto + jito.criteriaCounts.attested + jito.criteriaCounts.human)
      .toBe(jito.criteriaTotal);
    expect(jito.criteriaTotal).toBeGreaterThan(0);
  });

  it("carries the oldest verification date so the UI can flag staleness", () => {
    for (const e of getPoolCatalogue()) {
      expect(e.oldestVerifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("verdictsFor", () => {
  it("returns one verdict per channel", () => {
    expect(verdictsFor(index, metrics)).toHaveLength(12);
  });

  it("reports the pools NODERS actually holds stake in", () => {
    const v = verdictsFor(index, metrics);
    const inPools = v.filter((x) => x.status === "in").map((x) => x.pool).sort();
    expect(inPools).toEqual(
      ["blazestake", "doublezero", "jagpool", "jito", "jpool", "vault"],
    );
  });

  it("blocks STKE on the Wiz Score cutoff and names the criterion", () => {
    const stke = verdictsFor(index, metrics).find((x) => x.pool === "stke")!;
    expect(stke.status).toBe("blocked");
    expect(stke.failed[0].criterionId).toBe("selection_metric");
  });

  it("never reports blocked for a channel with no machine-checkable criteria", () => {
    const v = verdictsFor(index, metrics);
    const shinobi = v.find((x) => x.pool === "shinobi")!;
    expect(shinobi.status).not.toBe("blocked");
    expect(shinobi.failed).toHaveLength(0);
  });

  it("does not invent a blocker from a metric the caller did not supply", () => {
    const partial = { voteAccount: NODERS, commission: 0 };
    for (const v of verdictsFor(index, partial)) {
      for (const f of v.failed) {
        expect(f.actual).not.toBeUndefined();
      }
    }
  });
});
