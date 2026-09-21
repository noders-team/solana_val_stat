import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";

// getPoolIndex is the one function in src/lib/pools.ts that touches the
// network, via solana-pool-fit's fetchEpoch/fetchPoolAccounts/buildPoolIndex.
// Those three are mocked so this file never dials out; everything else
// (loadRegistry, evaluatePool, findMemberships, ...) stays real, though
// getPoolIndex itself does not call any of them.
vi.mock("solana-pool-fit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("solana-pool-fit")>();
  return {
    ...actual,
    fetchEpoch: vi.fn(),
    fetchPoolAccounts: vi.fn(),
    buildPoolIndex: vi.fn(),
  };
});

let dir: string;
let dbFile: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "solstat-pools-cache-"));
  // SOLSTAT_DB_PATH is the full path to the database FILE, not its directory
  // (see tests/db-pools.test.ts).
  dbFile = join(dir, "test.db");
  process.env.SOLSTAT_DB_PATH = dbFile;
  // db.ts caches its connection in a module singleton; reset so each test
  // gets a fresh one bound to this test's temp file. The mocked
  // solana-pool-fit functions are vi.fn() instances shared across the whole
  // file (vi.mock's factory runs once), so their call history is cleared
  // too — otherwise a later test would inherit an earlier test's call count.
  vi.resetModules();
  vi.clearAllMocks();
});

afterEach(() => {
  delete process.env.SOLSTAT_DB_PATH;
  rmSync(dir, { recursive: true, force: true });
});

/**
 * A PoolIndex shaped like the real decoded chain data: per-validator lamport
 * fields are genuine bigints, and the value exceeds Number.MAX_SAFE_INTEGER
 * (9_007_199_254_740_991) so a lossy `Number(bigint)` cast during caching
 * would silently corrupt it instead of merely throwing.
 */
// BigInt(...) rather than a `123n` literal: this project's tsconfig targets
// ES2017, where BigInt literal syntax is a compile error even though the
// BigInt() constructor itself works fine at runtime.
const ACTIVE_STAKE_LAMPORTS = BigInt("20000000000000000");

function fakeIndex() {
  return {
    pools: [
      {
        poolAddress: "poolAddr1",
        poolMint: "mint1",
        totalSol: 42,
        lastUpdateEpoch: 100,
        validators: [
          {
            voteAccount: "vote1",
            activeStakeLamports: ACTIVE_STAKE_LAMPORTS,
            transientStakeLamports: BigInt(0),
            lastUpdateEpoch: BigInt(100),
            status: 0,
          },
        ],
      },
    ],
  };
}

describe("getPoolIndex", () => {
  it("fetches on a cold cache and serves a same-epoch call from cache without refetching", async () => {
    const poolFit = await import("solana-pool-fit");
    const fetchEpoch = vi.mocked(poolFit.fetchEpoch);
    const fetchPoolAccounts = vi.mocked(poolFit.fetchPoolAccounts);
    const buildPoolIndex = vi.mocked(poolFit.buildPoolIndex);
    fetchEpoch.mockResolvedValue(1039);
    fetchPoolAccounts.mockResolvedValue([]);
    buildPoolIndex.mockReturnValue(fakeIndex());

    const { getPoolIndex } = await import("@/lib/pools");

    await getPoolIndex("mainnet");
    expect(fetchPoolAccounts).toHaveBeenCalledTimes(1);

    const second = await getPoolIndex("mainnet");
    // Same epoch: getProgramAccounts (fetchPoolAccounts) must not run again —
    // that is the entire reason the per-epoch cache exists.
    expect(fetchPoolAccounts).toHaveBeenCalledTimes(1);
    expect(second.pools[0].validators[0].activeStakeLamports).toBe(ACTIVE_STAKE_LAMPORTS);
    expect(typeof second.pools[0].validators[0].activeStakeLamports).toBe("bigint");
  });

  it("refetches once the chain has moved to a new epoch", async () => {
    const poolFit = await import("solana-pool-fit");
    const fetchEpoch = vi.mocked(poolFit.fetchEpoch);
    const fetchPoolAccounts = vi.mocked(poolFit.fetchPoolAccounts);
    vi.mocked(poolFit.buildPoolIndex).mockReturnValue(fakeIndex());
    fetchEpoch.mockResolvedValueOnce(1039).mockResolvedValueOnce(1040);
    fetchPoolAccounts.mockResolvedValue([]);

    const { getPoolIndex } = await import("@/lib/pools");
    await getPoolIndex("mainnet");
    await getPoolIndex("mainnet");

    expect(fetchPoolAccounts).toHaveBeenCalledTimes(2);
  });

  it("persists bigint fields losslessly, tagged rather than cast to Number", async () => {
    const poolFit = await import("solana-pool-fit");
    vi.mocked(poolFit.fetchEpoch).mockResolvedValue(1039);
    vi.mocked(poolFit.fetchPoolAccounts).mockResolvedValue([]);
    vi.mocked(poolFit.buildPoolIndex).mockReturnValue(fakeIndex());

    const { getPoolIndex } = await import("@/lib/pools");
    await getPoolIndex("mainnet");

    // Read the row through a second, independent connection so this checks
    // what actually landed in SQLite, not what the module happens to hold
    // in memory.
    const raw = new Database(dbFile, { readonly: true });
    try {
      const row = raw
        .prepare("SELECT payload_json FROM pool_index_cache WHERE network = ?")
        .get("mainnet") as { payload_json: string };
      expect(row.payload_json).toContain('"__bigint__":"20000000000000000"');
      // A naive `Number(bigint)` cast would have serialized this as the
      // (wrong, truncated) plain JSON number below — assert it did not.
      expect(row.payload_json).not.toContain('"activeStakeLamports":20000000000000000');
    } finally {
      raw.close();
    }
  });

  it("coalesces two concurrent cold-cache calls into a single fetchPoolAccounts call", async () => {
    const poolFit = await import("solana-pool-fit");
    const fetchEpoch = vi.mocked(poolFit.fetchEpoch);
    const fetchPoolAccounts = vi.mocked(poolFit.fetchPoolAccounts);
    const buildPoolIndex = vi.mocked(poolFit.buildPoolIndex);
    fetchEpoch.mockResolvedValue(1039);
    fetchPoolAccounts.mockResolvedValue([]);
    // A fresh object per call, not a fixed mockReturnValue: if the guard were
    // missing and buildPoolIndex ran twice, `first` and `second` below would
    // be two distinct objects and toBe(second) would catch it.
    buildPoolIndex.mockImplementation(() => fakeIndex());

    const { getPoolIndex } = await import("@/lib/pools");

    // Two callers arriving before either resolves — the scenario at an
    // epoch rollover on a public dashboard with concurrent visitors.
    const [first, second] = await Promise.all([
      getPoolIndex("mainnet"),
      getPoolIndex("mainnet"),
    ]);

    expect(fetchPoolAccounts).toHaveBeenCalledTimes(1);
    expect(first).toBe(second);
  });

  it("clears the in-flight entry after a rejected fetch, so the next call retries", async () => {
    const poolFit = await import("solana-pool-fit");
    const fetchEpoch = vi.mocked(poolFit.fetchEpoch);
    const fetchPoolAccounts = vi.mocked(poolFit.fetchPoolAccounts);
    const buildPoolIndex = vi.mocked(poolFit.buildPoolIndex);
    fetchEpoch.mockResolvedValue(1039);
    buildPoolIndex.mockImplementation(() => fakeIndex());
    fetchPoolAccounts.mockRejectedValueOnce(new Error("RPC down"));
    fetchPoolAccounts.mockResolvedValueOnce([]);

    const { getPoolIndex } = await import("@/lib/pools");

    await expect(getPoolIndex("mainnet")).rejects.toThrow("RPC down");
    expect(fetchPoolAccounts).toHaveBeenCalledTimes(1);

    // If the in-flight entry were not cleared on rejection, this call would
    // hang on (or re-reject from) the dead promise instead of retrying.
    const index = await getPoolIndex("mainnet");
    expect(fetchPoolAccounts).toHaveBeenCalledTimes(2);
    expect(index.pools).toHaveLength(1);
  });
});
