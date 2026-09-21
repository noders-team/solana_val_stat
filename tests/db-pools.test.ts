import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";

let dir: string;
let dbFile: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "solstat-db-"));
  // SOLSTAT_DB_PATH is the full path to the database FILE, not its directory.
  dbFile = join(dir, "test.db");
  process.env.SOLSTAT_DB_PATH = dbFile;
  // db.ts caches the connection in a module-level singleton, and vitest isolates
  // per file rather than per test — without this reset every test after the first
  // would keep using the first temp database and the env var would look ignored.
  vi.resetModules();
});
afterEach(() => {
  delete process.env.SOLSTAT_DB_PATH;
  rmSync(dir, { recursive: true, force: true });
});

describe("pool index cache", () => {
  it("returns null before anything is stored", async () => {
    const { loadPoolIndex } = await import("@/lib/db");
    expect(loadPoolIndex("mainnet")).toBeNull();
  });

  it("round-trips a payload with its epoch", async () => {
    const { savePoolIndex, loadPoolIndex } = await import("@/lib/db");
    savePoolIndex("mainnet", 1039, { pools: [{ poolMint: "abc", totalSol: 1 }] });
    const got = loadPoolIndex("mainnet");
    expect(got).not.toBeNull();
    expect(got!.epoch).toBe(1039);
    expect(got!.payload).toEqual({ pools: [{ poolMint: "abc", totalSol: 1 }] });
    expect(got!.updatedAt).toBeGreaterThan(0);
  });

  it("overwrites the previous epoch rather than accumulating rows", async () => {
    const { savePoolIndex, loadPoolIndex } = await import("@/lib/db");
    savePoolIndex("mainnet", 1039, { pools: [] });
    savePoolIndex("mainnet", 1040, { pools: [{ poolMint: "x", totalSol: 2 }] });

    expect(loadPoolIndex("mainnet")!.epoch).toBe(1040);

    // The epoch check alone would also pass a buggy implementation that keeps
    // inserting rows and merely reads back the newest one. Open a second
    // connection to the same file and count rows directly to prove there is
    // exactly one row per network, not two.
    const raw = new Database(dbFile, { readonly: true });
    try {
      const { count } = raw
        .prepare("SELECT COUNT(*) as count FROM pool_index_cache WHERE network = ?")
        .get("mainnet") as { count: number };
      expect(count).toBe(1);
    } finally {
      raw.close();
    }
  });

  it("keeps networks separate", async () => {
    const { savePoolIndex, loadPoolIndex } = await import("@/lib/db");
    savePoolIndex("mainnet", 1039, { pools: [{ poolMint: "m", totalSol: 1 }] });
    expect(loadPoolIndex("testnet")).toBeNull();
  });
});
