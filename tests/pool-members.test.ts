import { describe, it } from "vitest";
import assert from "node:assert/strict";
import { poolMembers, poolSummary } from "../src/lib/pool-members";
import type { PoolIndex } from "solana-pool-fit";
import type { ValidatorData } from "../src/lib/types";

const index: PoolIndex = { pools: [{ poolAddress: "pool", poolMint: "mint", totalSol: 10, lastUpdateEpoch: 42, validators: [
  { voteAccount: "a", activeStakeLamports: BigInt(2_000_000_000), transientStakeLamports: BigInt(500_000_000), status: 0, lastUpdateEpoch: BigInt(42) },
  { voteAccount: "b", activeStakeLamports: BigInt(0), transientStakeLamports: BigInt(0), status: 0, lastUpdateEpoch: BigInt(42) },
] }] };
describe("pool membership", () => {
  it("preserves unknown identities and zero-delegation listed members", () => {
    const result = poolMembers(index, "mint", []);
    assert.equal(result?.members.length, 2);
    assert.equal(result?.members[0].activeSol, 2);
    assert.equal(result?.members[0].transientSol, 0.5);
    assert.equal(result?.members[0].identity, null);
  });
  it("distinguishes an unindexed pool from an empty pool", () => {
    assert.equal(poolMembers(index, "missing", []), null);
    assert.deepEqual(poolMembers({ pools: [{ ...index.pools[0], validators: [] }] }, "mint", [])?.members, []);
  });
  it("combines duplicate vote accounts across pool accounts", () => {
    const result = poolMembers({ pools: [...index.pools, { ...index.pools[0], poolAddress: "second" }] }, "mint", []);
    assert.equal(result?.members.length, 2);
    assert.equal(result?.members[0].activeSol, 4);
  });
  it("summarizes total SOL and unique listed validators for catalogue cards", () => {
    const duplicate = { ...index.pools[0], poolAddress: "second", totalSol: 5 };
    assert.deepEqual(poolSummary({ pools: [...index.pools, duplicate] }, "mint"), {
      epoch: 42,
      totalSol: 15,
      validatorCount: 2,
    });
    assert.equal(poolSummary(index, "missing"), null);
    assert.equal(poolSummary({ pools: [{ ...index.pools[0], validators: [] }] }, "mint")?.validatorCount, 0);
  });
  it("passes the validator name, identity and logo through to the roster", () => {
    const validator = { votePubkey: "a", nodePubkey: "identity", name: "Full Validator Name", avatarUrl: "https://example.com/logo.png" } as ValidatorData;
    const member = poolMembers(index, "mint", [validator])?.members[0];
    assert.equal(member?.name, "Full Validator Name");
    assert.equal(member?.identity, "identity");
    assert.equal(member?.avatarUrl, "https://example.com/logo.png");
  });
});
