// Single source of truth for supported networks.

export type Network = "mainnet" | "testnet" | "alpenglow";

export interface NetworkConfig {
  key: Network;
  label: string;
  rpcUrl: string;
  /** validators.app provides names/avatars/scores/software versions. */
  supportsIdentity: boolean;
  /** Wallet staking (StakeForm) is offered. */
  supportsStaking: boolean;
  /** Trillium rewards data is available. */
  supportsTrillium: boolean;
  /** Trillium Alpenglow live cluster data is available. */
  alpenglowLive: boolean;
  /** Stake pools exist on mainnet only; the /pools section is gated on this. */
  supportsPools: boolean;
  /**
   * Vote credits are stake-weighted (≈ proportional to stake), not per-slot.
   * When true, TVC% is computed from credits-per-stake so it measures
   * performance, not stake size. Alpenglow emitted such credits in mid-2026
   * (epochs before the cluster reset); since the reset (epoch ~5, Sept 2026)
   * its credits are classic per-slot ones, so the flag is off. Verify with
   * corr(credits, stake) across validators before flipping it back.
   */
  stakeWeightedCredits: boolean;
}

export const NETWORKS: Record<Network, NetworkConfig> = {
  mainnet: {
    key: "mainnet",
    label: "Mainnet",
    rpcUrl: "https://api.mainnet-beta.solana.com",
    supportsIdentity: true,
    supportsStaking: true,
    supportsTrillium: true,
    alpenglowLive: false,
    supportsPools: true,
    stakeWeightedCredits: false,
  },
  testnet: {
    key: "testnet",
    label: "Testnet",
    rpcUrl: "https://api.testnet.solana.com",
    supportsIdentity: true,
    supportsStaking: true,
    supportsTrillium: false,
    alpenglowLive: false,
    supportsPools: false,
    stakeWeightedCredits: false,
  },
  alpenglow: {
    key: "alpenglow",
    label: "Alpenglow",
    rpcUrl: "https://rpc.ag.validblocks.com/",
    supportsIdentity: false,
    supportsStaking: false,
    supportsTrillium: false,
    alpenglowLive: true,
    supportsPools: false,
    stakeWeightedCredits: false,
  },
};

/** Network used when a URL carries no valid network segment. */
export const DEFAULT_NETWORK: Network = "mainnet";

// Display/tab order.
export const NETWORK_LIST: NetworkConfig[] = [
  NETWORKS.mainnet,
  NETWORKS.testnet,
  NETWORKS.alpenglow,
];

export function isValidNetwork(value: unknown): value is Network {
  return typeof value === "string" && value in NETWORKS;
}

export function getRpcUrl(network: Network): string {
  return NETWORKS[network].rpcUrl;
}
