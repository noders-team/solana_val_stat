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
}

export const NETWORKS: Record<Network, NetworkConfig> = {
  mainnet: {
    key: "mainnet",
    label: "Mainnet",
    rpcUrl: "https://api.mainnet-beta.solana.com",
    supportsIdentity: true,
    supportsStaking: true,
    supportsTrillium: true,
  },
  testnet: {
    key: "testnet",
    label: "Testnet",
    rpcUrl: "https://api.testnet.solana.com",
    supportsIdentity: true,
    supportsStaking: true,
    supportsTrillium: false,
  },
  alpenglow: {
    key: "alpenglow",
    label: "Alpenglow",
    rpcUrl: "https://rpc.ag.validblocks.com/",
    supportsIdentity: false,
    supportsStaking: false,
    supportsTrillium: false,
  },
};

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
