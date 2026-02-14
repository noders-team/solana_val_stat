export interface ValidatorData {
  votePubkey: string;
  nodePubkey: string;
  activatedStake: number; // in SOL
  commission: number; // percentage
  lastVote: number;
  rootSlot: number;
  currentEpochCredits: number; // credits in current in-progress epoch
  epochCredits: number; // credits in last completed epoch
  previousEpochCredits: number; // credits in second-to-last completed epoch
  epochVoteAccount: boolean;
  delinquent: boolean;

  // Computed fields
  tvcPercent: number | null; // TVC: earned credits / theoretical max (16 per slot) * 100
  missedCredits: number | null; // theoretical max credits - earned credits in current epoch
  projectedEpochCredits: number | null; // projected credits at epoch end based on current rate
  skipRate: number | null; // percentage
  leaderSlots: number;
  blocksProduced: number;
  voteCreditsRank: number;
  stakePercent: number; // % of total stake

  // New computed fields
  estimatedAPY: number | null; // estimated annual yield for delegators
  creditEfficiency: number | null; // credits earned / slots passed in epoch * 100
  voteLagSlots: number; // absoluteSlot - lastVote
  inSuperminority: boolean; // whether validator is in the superminority set

  // Epoch credits history for sparklines: [epoch, creditsEarned][]
  epochCreditsHistory: [number, number][];

  // TVC batch snapshots (5-min intervals, server-side ring buffer)
  tvcBatches: { timestamp: number; credits: number; maxCredits: number }[] | null;

  // Identity info (from validators.app)
  name: string | null;
  avatarUrl: string | null;
  website: string | null;
  details: string | null;
  softwareVersion: string | null;
  dataCenterKey: string | null;
  totalScore: number | null;
}

export interface EpochInfo {
  epoch: number;
  slotIndex: number;
  slotsInEpoch: number;
  absoluteSlot: number;
  blockHeight: number;
  transactionCount: number | null;
}

export interface NetworkStats {
  totalValidators: number;
  activeValidators: number;
  delinquentValidators: number;
  totalStake: number; // in SOL
  epoch: number;
  epochProgress: number; // percentage

  avgSkipRate: number;
  avgCommission: number;

  // New fields
  epochEtaSeconds: number; // seconds until epoch ends
  nakamotoCoefficient: number; // min validators controlling 33% stake
  medianSkipRate: number;
  medianCommission: number;
  top10StakePercent: number;
  top20StakePercent: number;
  superminorityCount: number; // validators in superminority
  superminorityStakePercent: number;
  versionDistribution: Record<string, number>; // version -> count
  latestVersions: string[]; // latest versions per client (Agave, Firedancer, etc.)
  inflationRate: number; // current annual inflation %
  maxEpochCredits: Record<number, number>; // epoch -> theoretical max credits (slotsInEpoch * 16)
}

export type SortParam =
  | "activatedStake"
  | "commission"
  | "skipRate"
  | "epochCredits"
  | "tvcPercent"
  | "voteCreditsRank"
  | "stakePercent"
  | "name"
  | "estimatedAPY"
  | "creditEfficiency"
  | "voteLagSlots";

export type SortDirection = "asc" | "desc";

export type Network = "testnet" | "mainnet";

export interface ValidatorsResponse {
  validators: ValidatorData[];
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  network: Network;
  timestamp: number;
}

// Epoch history for localStorage tracking
export interface EpochSnapshot {
  epoch: number;
  network: Network;
  timestamp: number;
  totalStake: number;
  activeValidators: number;
  entries: EpochValidatorSnapshot[];
}

export interface EpochValidatorSnapshot {
  votePubkey: string;
  credits: number;
  stake: number;
  skipRate: number | null;
  commission: number;
}
