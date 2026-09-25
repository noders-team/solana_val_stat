import type { PoolIndex } from "solana-pool-fit";
import type { ValidatorData } from "./types";

export function poolSummary(index: PoolIndex, mint: string) {
  const pools = index.pools.filter(pool => pool.poolMint === mint);
  if (!pools.length) return null;
  const votes = new Set(pools.flatMap(pool => pool.validators.map(validator => validator.voteAccount)));
  return {
    epoch: Math.min(...pools.map(pool => pool.lastUpdateEpoch)),
    totalSol: pools.reduce((sum, pool) => sum + pool.totalSol, 0),
    validatorCount: votes.size,
  };
}

export function poolMembers(index: PoolIndex, mint: string, validators: ValidatorData[]) {
  const pools = index.pools.filter(pool => pool.poolMint === mint);
  if (!pools.length) return null;
  const identities = new Map(validators.map(v => [v.votePubkey, v]));
  const members = new Map<string, { voteAccount: string; identity: string | null; name: string | null; avatarUrl: string | null; activeSol: number; transientSol: number }>();
  for (const pool of pools) for (const entry of pool.validators) {
    const current = members.get(entry.voteAccount);
    const validator = identities.get(entry.voteAccount);
    members.set(entry.voteAccount, {
      voteAccount: entry.voteAccount,
      identity: validator?.nodePubkey ?? null,
      name: validator?.name ?? null,
      avatarUrl: validator?.avatarUrl ?? null,
      activeSol: (current?.activeSol ?? 0) + Number(entry.activeStakeLamports) / 1e9,
      transientSol: (current?.transientSol ?? 0) + Number(entry.transientStakeLamports) / 1e9,
    });
  }
  return {
    epoch: Math.min(...pools.map(pool => pool.lastUpdateEpoch)),
    totalSol: pools.reduce((sum, pool) => sum + pool.totalSol, 0),
    members: [...members.values()].sort((a, b) => b.activeSol - a.activeSol),
  };
}
