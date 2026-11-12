import type { Network } from "./networks";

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
  tvcPercent: number | null; // per-slot TVC, or stake-normalized vote efficiency on reward-credit clusters
  missedCredits: number | null; // raw credits below best; unavailable for stake-weighted credits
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
  tvcBatches: { timestamp: number; credits: number; maxCredits: number; bestIntervalCredits?: number | null }[] | null;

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
  creditMode?: "per-slot" | "stake-weighted";
  totalValidators: number;
  activeValidators: number;
  delinquentValidators: number;
  totalStake: number; // in SOL
  epoch: number;
  epochProgress: number; // percentage

  avgSkipRate: number;
  avgCommission: number;

  // New fields
  epochEtaSeconds: number | null; // seconds until epoch ends, from measured slot time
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
  maxEpochCredits: Record<number, number>; // epoch -> best validator's credits in that epoch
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

export type { Network };

export interface ValidatorsResponse {
  validators: ValidatorData[];
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  network: Network;
  timestamp: number;
  isStale?: boolean;
}

export interface SingleValidatorResponse {
  validator: ValidatorData;
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  network: Network;
  timestamp: number;
  epochHistory?: EpochValidatorHistoryEntry[];
  isStale?: boolean;
  voteAccountBalance?: number | null; // SOL
  identityBalance?: number | null; // SOL
}

export interface EpochValidatorHistoryEntry {
  epoch: number;
  timestamp: number;
  votePubkey: string;
  credits: number;
  stake: number;
  skipRate: number | null;
  commission: number;
  delinquent?: boolean;
  /** Stake-weighted epochs only: credits per SOL vs the snapshot's p90, in percent. */
  voteEfficiency?: number | null;
}

// Server-side epoch snapshot (last write of each epoch wins)
export interface EpochSnapshot {
  epoch: number;
  network: Network;
  timestamp: number;
  totalStake: number;
  activeValidators: number;
  /** Absent on snapshots written before these fields existed. */
  creditMode?: "per-slot" | "stake-weighted";
  slotIndex?: number;
  slotsInEpoch?: number;
  entries: EpochValidatorSnapshot[];
}

export interface EpochValidatorSnapshot {
  votePubkey: string;
  credits: number;
  stake: number;
  skipRate: number | null;
  commission: number;
  delinquent?: boolean;
}

// --- Trillium API types ---

export interface TrilliumEpochReward {
  epoch?: number;
  // Historical validator metrics. Trillium sends skip_rate as a numeric string.
  commission?: number | string | null;
  skip_rate?: number | string | null;
  // Revenue (SOL)
  rewards?: number;
  mev_earned?: number;
  mev_to_validator?: number;
  mev_to_stakers?: number;
  priority_fee_tips?: number;
  total_priority_fees?: number;
  delegator_priority_fees?: number;
  // APY (%)
  delegator_compound_block_rewards_apy?: number;
  total_compound_inflation_apy?: number;
  total_compound_mev_apy?: number;
  compound_overall_apy?: number;
  // Stake pools
  stake_pools?: Record<string, number>;
  total_from_stake_pools?: number;
  total_not_from_stake_pools?: number;
  // Client
  client_type?: number | string | null;
  fd_scheduler_mode?: string | null;
  // Jito
  jito_overall_rank?: number | null;
  jito_passing_eligibility_criteria?: boolean | null;
  jito_is_blacklisted?: boolean | null;
  jito_is_instant_unstake?: boolean | null;
  jip25_rank?: number | null;
  ineligible_reason?: string | null;
  mev_commission?: number | null;
  priority_fee_commission?: number | null;
  // Programs
  is_sfdp?: boolean | null;
  sfdp_state?: string | null;
  is_dz?: boolean | null;
  // Performance scores
  build_time_score?: number | null;
  vote_packing_score?: number | null;
  non_vote_packing_score?: number | null;
  ibrl_score?: number | null;
  // Accounts
  authorized_voter?: string | null;
  authorized_withdrawer?: string | null;
  // Location
  city?: string | null;
  region?: string | null;
  country?: string | null;
  provider?: string | null;
}

export interface TrilliumData {
  epochRewards: TrilliumEpochReward[];
  fetchedAt: number;
  stale?: boolean;
}

// --- Alpenglow live cluster types ---

export interface AlpenglowValidatorLive {
  identityPubkey: string;
  voteAccount: string | null;
  name: string | null;
  iconUrl: string | null;
  version: string | null;
  clientType: string | null;
  activatedStake: number;
  currentEpochCredits: number;
  epochSkipRate: number | null;
  blocks: number;
  votesCast: number;
  totalRev: number;
  priorityFees: number;
  tipDeposits: number;
  revPerBlock: number;
  avgLatency: number | null;
  avgSlotMs: number | null;
  asName: string | null;
  metro: string | null;
  isBam: boolean;
  delinquent: boolean;
}

export interface AlpenglowCluster {
  consensusType: string;
  alpenglowFeatureActive: boolean;
  finalityP50Ms5m: number | null;
  finalityP95Ms5m: number | null;
  finalityP50Ms1h: number | null;
  finalityP95Ms1h: number | null;
  epoch: number;
  blockHeight: number;
}

export interface AlpenglowEpoch {
  blocksThisEpoch: number;
  pctComplete: number;
  recentSlotMs: number | null;
  recentTps: number | null;
}

export interface AlpenglowStats {
  blocks: number;
  avgSlotMs: number | null;
  totalRev: number;
  priorityFees: number;
  tipDeposits: number;
  totalCu: number;
  userTx: number;
}

export interface AlpenglowAnomaly {
  id: number;
  detectedAt: string;
  kind: string;
  severity: string;
  message: string;
  leaderName: string | null;
}

export interface AlpenglowLiveData {
  validators: AlpenglowValidatorLive[];
  cluster: AlpenglowCluster | null;
  epoch: AlpenglowEpoch | null;
  stats: AlpenglowStats | null;
  anomalies: AlpenglowAnomaly[];
  fetchedAt: number;
  stale?: boolean;
}
