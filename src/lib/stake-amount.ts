import { STAKE_RENT_EXEMPT } from "@/lib/staking";

const LAMPORTS_PER_SOL = 1_000_000_000;

/** Reserve for transaction fees only (0.01 SOL). The stake account rent comes from the staked amount itself. */
export const FEE_RESERVE_LAMPORTS = 10_000_000n;

/** The rent-exempt minimum of a stake account, in lamports. */
export const MIN_STAKE_LAMPORTS = BigInt(Math.round(STAKE_RENT_EXEMPT * LAMPORTS_PER_SOL));

/** The most that can be staked, in lamports; null while the balance is unknown. */
export function maxStakeLamports(balanceLamports: bigint | null): bigint | null {
  if (balanceLamports === null) return null;
  const max = balanceLamports - FEE_RESERVE_LAMPORTS;
  return max > 0n ? max : 0n;
}

/** Checks an amount in lamports. Gives "min", "max", or null when the amount is fine or empty. */
export function validateStakeAmount(amount: bigint | null, max: bigint | null): "min" | "max" | null {
  if (amount === null) return null;
  if (amount < MIN_STAKE_LAMPORTS) return "min";
  if (max !== null && amount > max) return "max";
  return null;
}
