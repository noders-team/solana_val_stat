// Single source of truth for supported networks.

export type Network = "mainnet" | "testnet" | "alpenglow";

export interface NetworkConfig {
  key: Network;
  label: string;
  /** The Solana cluster name. The network switcher shows it next to the network type. */
  cluster: string;
  rpcUrl: string;
  /** Tried in order when rpcUrl fails with a transport error (server-side only). */
  fallbackRpcUrls: string[];
  /** Slot time used when RPC performance samples are unavailable; null = no estimate. */
  fallbackSlotSeconds: number | null;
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
}

export const NETWORKS: Record<Network, NetworkConfig> = {
  mainnet: {
    key: "mainnet",
    label: "Mainnet",
    cluster: "mainnet-beta",
    rpcUrl: "https://api.mainnet-beta.solana.com",
    fallbackRpcUrls: ["https://solana-rpc.publicnode.com"],
    fallbackSlotSeconds: 0.2, // SIMD-0525, since Oct 2026
    supportsIdentity: true,
    supportsStaking: true,
    supportsTrillium: true,
    alpenglowLive: false,
    supportsPools: true,
  },
  testnet: {
    key: "testnet",
    label: "Testnet",
    cluster: "testnet",
    rpcUrl: "https://api.testnet.solana.com",
    fallbackRpcUrls: ["https://solana-testnet-rpc.publicnode.com"],
    fallbackSlotSeconds: 0.2,
    supportsIdentity: true,
    supportsStaking: true,
    supportsTrillium: false,
    alpenglowLive: false,
    supportsPools: false,
  },
  alpenglow: {
    key: "alpenglow",
    label: "Alpenglow test cluster",
    cluster: "alpenglow",
    rpcUrl: "https://rpc.ag.validblocks.com/",
    // No independent public RPC exists for this test cluster.
    fallbackRpcUrls: [],
    // Test cluster parameters change between resets: use measured slot time only.
    fallbackSlotSeconds: null,
    supportsIdentity: false,
    supportsStaking: false,
    supportsTrillium: false,
    alpenglowLive: true,
    supportsPools: false,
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
