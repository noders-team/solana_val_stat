import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GET as catalogueGET } from "@/app/api/pools/route";
import type { ValidatorData } from "@/lib/types";

describe("GET /api/pools", () => {
  it("returns the eleven-channel catalogue on mainnet", async () => {
    const res = await catalogueGET(new Request("http://localhost/api/pools?network=mainnet"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.catalogue).toHaveLength(11);
  });

  it("rejects a network where pools do not exist", async () => {
    const res = await catalogueGET(new Request("http://localhost/api/pools?network=testnet"));
    expect(res.status).toBe(404);
  });

  it("rejects an unknown network", async () => {
    const res = await catalogueGET(new Request("http://localhost/api/pools?network=bogus"));
    expect(res.status).toBe(400);
  });
});

// GET /api/pools/[vote] touches the network (via getPoolIndex) and the
// database (validator snapshots, pool index cache), so it needs the same
// isolation as tests/pools-cache.test.ts: a temp SQLite file plus a mocked
// solana-pool-fit fetch layer, everything else (loadRegistry, evaluatePool,
// findMemberships) stays real.
vi.mock("solana-pool-fit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("solana-pool-fit")>();
  return {
    ...actual,
    fetchEpoch: vi.fn(),
    fetchPoolAccounts: vi.fn(),
    buildPoolIndex: vi.fn(),
  };
});

const VOTE_ACCOUNT = "94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z";
const NODE_IDENTITY = "6ZAKKcqEr5Vf7cH5xJVCC5Pc1PbY1CnLnPDkQtBpDmY7";

function fakeValidator(overrides: Partial<ValidatorData> = {}): ValidatorData {
  return {
    votePubkey: VOTE_ACCOUNT,
    nodePubkey: NODE_IDENTITY,
    activatedStake: 60000,
    commission: 0,
    lastVote: 1,
    rootSlot: 1,
    currentEpochCredits: 1,
    epochCredits: 1,
    previousEpochCredits: 1,
    epochVoteAccount: true,
    delinquent: false,
    tvcPercent: 99,
    missedCredits: 0,
    projectedEpochCredits: 1,
    skipRate: 2,
    leaderSlots: 1,
    blocksProduced: 1,
    voteCreditsRank: 1,
    stakePercent: 0.1,
    estimatedAPY: 7,
    creditEfficiency: 99,
    voteLagSlots: 0,
    inSuperminority: false,
    epochCreditsHistory: [],
    tvcBatches: null,
    name: null,
    avatarUrl: null,
    website: null,
    details: null,
    softwareVersion: null,
    dataCenterKey: null,
    totalScore: 55,
    ...overrides,
  };
}

function fakeIndex() {
  // No membership rows: verdicts below exercise the metric mapping, not
  // findMemberships, so an empty pool list keeps the fixture minimal.
  return { pools: [] };
}

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "solstat-api-pools-"));
  process.env.SOLSTAT_DB_PATH = join(dir, "test.db");
  vi.resetModules();
  vi.clearAllMocks();
});

afterEach(() => {
  delete process.env.SOLSTAT_DB_PATH;
  rmSync(dir, { recursive: true, force: true });
});

async function mockChain(epoch: number) {
  const poolFit = await import("solana-pool-fit");
  vi.mocked(poolFit.fetchEpoch).mockResolvedValue(epoch);
  vi.mocked(poolFit.fetchPoolAccounts).mockResolvedValue([]);
  vi.mocked(poolFit.buildPoolIndex).mockReturnValue(fakeIndex());
}

function getUrl(vote: string, network = "mainnet") {
  return new Request(`http://localhost/api/pools/${vote}?network=${network}`);
}

describe("GET /api/pools/[vote]", () => {
  it("returns measured verdicts and honestly reports unmeasured criteria", async () => {
    await mockChain(1039);
    const { saveValidatorSnapshots } = await import("@/lib/db");
    saveValidatorSnapshots("mainnet", [fakeValidator()]);

    const { GET } = await import("@/app/api/pools/[vote]/route");
    const res = await GET(getUrl(VOTE_ACCOUNT), { params: Promise.resolve({ vote: VOTE_ACCOUNT }) });
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.voteAccount).toBe(VOTE_ACCOUNT);
    expect(body.epoch).toBe(1039);
    expect(body.verdicts).toHaveLength(11);

    // jito's zero_inflation_commission (field: commission) is measured
    // (commission: 0 passes), while max_mev_commission and min_epochs read
    // fields SolStat never supplies — those must land as unmeasured, never
    // as a fabricated pass or a fabricated failure.
    const jito = body.verdicts.find((v: { pool: string }) => v.pool === "jito");
    expect(jito.failed).toHaveLength(0);
    const jitoUnmeasured = jito.unmeasured.map((u: { criterionId: string }) => u.criterionId);
    expect(jitoUnmeasured).toEqual(
      expect.arrayContaining(["max_mev_commission", "min_epochs"]),
    );

    // STKE's selection_metric reads wiz_score_30d_mean, which is forbidden
    // to backfill from totalScore (a different scale) per the brief — it
    // must show up unmeasured, never as a "blocked" verdict.
    const stke = body.verdicts.find((v: { pool: string }) => v.pool === "stke");
    expect(stke.status).not.toBe("blocked");
    expect(stke.unmeasured.map((u: { criterionId: string }) => u.criterionId)).toEqual([
      "selection_metric",
    ]);

    // jpool's three auto criteria (commission, activated_stake,
    // superminority) are all mappable from ValidatorData, so this validator
    // (commission 0, stake under the 750000 cap, not superminority) should
    // be fully measured and clear of blockers.
    const jpool = body.verdicts.find((v: { pool: string }) => v.pool === "jpool");
    expect(jpool.unmeasured).toHaveLength(0);
    expect(jpool.failed).toHaveLength(0);
  });

  it("treats a null skipRate as unmeasured rather than a passing zero", async () => {
    await mockChain(1039);
    const { saveValidatorSnapshots } = await import("@/lib/db");
    saveValidatorSnapshots("mainnet", [fakeValidator({ skipRate: null })]);

    const { GET } = await import("@/app/api/pools/[vote]/route");
    const res = await GET(getUrl(VOTE_ACCOUNT), { params: Promise.resolve({ vote: VOTE_ACCOUNT }) });
    const body = await res.json();

    // blazestake's tier1_skip_rate reads skip_rate. Number(null) is 0, which
    // would wrongly satisfy "< 5" if null leaked through instead of being
    // coalesced to undefined — this pins that the route converts it.
    const blaze = body.verdicts.find((v: { pool: string }) => v.pool === "blazestake");
    expect(blaze.unmeasured.map((u: { criterionId: string }) => u.criterionId)).toContain(
      "tier1_skip_rate",
    );
  });

  it("rejects an unknown network", async () => {
    const { GET } = await import("@/app/api/pools/[vote]/route");
    const res = await GET(getUrl(VOTE_ACCOUNT, "bogus"), {
      params: Promise.resolve({ vote: VOTE_ACCOUNT }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects a network where pools do not exist", async () => {
    const { GET } = await import("@/app/api/pools/[vote]/route");
    const res = await GET(getUrl(VOTE_ACCOUNT, "testnet"), {
      params: Promise.resolve({ vote: VOTE_ACCOUNT }),
    });
    expect(res.status).toBe(404);
  });

  it("rejects a malformed vote account", async () => {
    const { GET } = await import("@/app/api/pools/[vote]/route");
    const res = await GET(getUrl("too-short"), { params: Promise.resolve({ vote: "too-short" }) });
    expect(res.status).toBe(400);
  });

  it("returns 404 when the validator is not in the snapshot table", async () => {
    await mockChain(1039);
    const { GET } = await import("@/app/api/pools/[vote]/route");
    const res = await GET(getUrl(VOTE_ACCOUNT), { params: Promise.resolve({ vote: VOTE_ACCOUNT }) });
    expect(res.status).toBe(404);
  });
});
