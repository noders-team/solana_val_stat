import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EpochSnapshot } from "@/lib/types";

const efficiencies = vi.hoisted(() => ({ calls: 0 }));
vi.mock("@/lib/vote-credits", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/vote-credits")>();
  return {
    ...original,
    snapshotVoteEfficiencies: (snapshot: EpochSnapshot) => {
      efficiencies.calls += 1;
      return original.snapshotVoteEfficiencies(snapshot);
    },
  };
});

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "solstat-history-"));
  process.env.SOLSTAT_DB_PATH = join(dir, "test.db");
  // db.ts keeps its connection and its snapshot memo per module instance.
  vi.resetModules();
  efficiencies.calls = 0;
});
afterEach(() => {
  vi.useRealTimers();
  delete process.env.SOLSTAT_DB_PATH;
  rmSync(dir, { recursive: true, force: true });
});

/** 30 validators: v0 earns half the credits per SOL of the others. */
function snapshot(epoch: number, v0Rate: number): EpochSnapshot {
  return {
    epoch,
    network: "mainnet",
    timestamp: epoch,
    totalStake: 0,
    activeValidators: 30,
    creditMode: "stake-weighted",
    slotIndex: 400_000,
    slotsInEpoch: 432_000,
    entries: Array.from({ length: 30 }, (_, i) => {
      const stake = 10_000 * (i + 1);
      return { votePubkey: `v${i}`, credits: Math.round((i === 0 ? v0Rate : 160_000) * stake), stake, skipRate: 0, commission: 0 };
    }),
  };
}

describe("loadValidatorEpochHistory", () => {
  it("scores each stored snapshot once and again only after it is rewritten", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(1_000);
    const db = await import("@/lib/db");
    db.saveEpochSnapshot("mainnet", snapshot(1082, 80_000));
    db.saveEpochSnapshot("mainnet", snapshot(1083, 80_000));

    const first = db.loadValidatorEpochHistory("v0", "mainnet");
    expect(first.map(e => [e.epoch, Math.round(e.voteEfficiency ?? 0)])).toEqual([[1082, 50], [1083, 50]]);
    expect(efficiencies.calls).toBe(2);

    // Other validators and repeated requests reuse the scored snapshots.
    expect(db.loadValidatorEpochHistory("v29", "mainnet").map(e => e.voteEfficiency)).toEqual([100, 100]);
    db.loadValidatorEpochHistory("v0", "mainnet");
    expect(efficiencies.calls).toBe(2);

    // A rewrite of epoch 1083 (a new updated_at) is scored again; 1082 is not.
    vi.setSystemTime(2_000);
    db.saveEpochSnapshot("mainnet", snapshot(1083, 120_000));
    const after = db.loadValidatorEpochHistory("v0", "mainnet");
    expect(after.map(e => Math.round(e.voteEfficiency ?? 0))).toEqual([50, 75]);
    expect(efficiencies.calls).toBe(3);
  });
});

describe("loadValidatorByKey", () => {
  it("finds a stored validator by its identity or its vote key, on its network only", async () => {
    const { makeValidator } = await import("./fixtures/validators");
    const db = await import("@/lib/db");
    db.saveValidatorSnapshots("mainnet", [makeValidator({ name: "[NODERS]", nodePubkey: "Node1", votePubkey: "Vote1" })]);
    expect(db.loadValidatorByKey("Node1", "mainnet")?.name).toBe("[NODERS]");
    expect(db.loadValidatorByKey("Vote1", "mainnet")?.name).toBe("[NODERS]");
    expect(db.loadValidatorByKey("Vote1", "testnet")).toBeNull();
    expect(db.loadValidatorByKey("Other", "mainnet")).toBeNull();
  });
});
