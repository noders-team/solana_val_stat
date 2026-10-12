import type { ValidatorData } from "@/lib/types";

let next = 0;

/** A complete validator with plain values. Each call gets new keys. */
export function makeValidator(overrides: Partial<ValidatorData> = {}): ValidatorData {
  next += 1;
  const id = String(next).padStart(4, "0");
  return {
    votePubkey: `Vote${id}AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`.slice(0, 44),
    nodePubkey: `Node${id}BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB`.slice(0, 44),
    activatedStake: 150_000,
    commission: 5,
    lastVote: 1000,
    rootSlot: 970,
    currentEpochCredits: 200_000,
    epochCredits: 430_000,
    previousEpochCredits: 425_000,
    epochVoteAccount: true,
    delinquent: false,
    tvcPercent: 97.5,
    missedCredits: 1000,
    projectedEpochCredits: 430_000,
    skipRate: 2.5,
    leaderSlots: 40,
    blocksProduced: 39,
    voteCreditsRank: next,
    stakePercent: 0.04,
    estimatedAPY: 6.8,
    creditEfficiency: 98,
    voteLagSlots: 20,
    inSuperminority: false,
    epochCreditsHistory: [],
    tvcBatches: null,
    name: `Validator ${id}`,
    avatarUrl: null,
    website: null,
    details: null,
    softwareVersion: "2.2.1",
    dataCenterKey: "24940-DE-Falkenstein",
    totalScore: 9,
    ...overrides,
  };
}
