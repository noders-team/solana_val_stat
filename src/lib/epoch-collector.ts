import { fetchValidatorsData } from "./solana";
import type { Network } from "./types";

const NETWORKS: Network[] = ["mainnet", "testnet", "alpenglow"];
const INTERVAL_MS = 5 * 60_000;
let started = false;
let collecting = false;

async function collectEpochSnapshots(): Promise<void> {
  if (collecting) return;
  collecting = true;
  try {
    for (const network of NETWORKS) {
      try {
        const response = await fetchValidatorsData(network);
        if (response.isStale) console.warn(`[epoch-collector] ${network}: RPC unavailable; snapshot not updated`);
      } catch (error) {
        console.error(`[epoch-collector] ${network}:`, error);
      }
    }
  } finally {
    collecting = false;
  }
}

export function startEpochCollector(): void {
  if (started) return;
  started = true;
  setTimeout(() => void collectEpochSnapshots(), 5_000);
  setInterval(() => void collectEpochSnapshots(), INTERVAL_MS);
}
