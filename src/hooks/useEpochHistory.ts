"use client";

import { useEffect, useCallback } from "react";
import type { ValidatorsResponse, Network, EpochSnapshot } from "@/lib/types";

const STORAGE_KEY_PREFIX = "solana_epoch_history_";
const MAX_EPOCHS = 10;

function getStorageKey(network: Network): string {
  return `${STORAGE_KEY_PREFIX}${network}`;
}

function loadHistory(network: Network): EpochSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getStorageKey(network));
    if (!raw) return [];
    return JSON.parse(raw) as EpochSnapshot[];
  } catch {
    return [];
  }
}

function saveHistory(network: Network, history: EpochSnapshot[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getStorageKey(network), JSON.stringify(history));
  } catch {
    // localStorage might be full; silently ignore
  }
}

export function useEpochHistory(data: ValidatorsResponse | null) {
  useEffect(() => {
    if (!data) return;

    const history = loadHistory(data.network);

    // Check if we already have this epoch
    const existing = history.find((h) => h.epoch === data.epochInfo.epoch);
    if (existing) {
      // Update the existing snapshot with newer data
      existing.timestamp = data.timestamp;
      existing.totalStake = data.networkStats.totalStake;
      existing.activeValidators = data.networkStats.activeValidators;
      existing.entries = data.validators.slice(0, 200).map((v) => ({
        votePubkey: v.votePubkey,
        credits: v.currentEpochCredits,
        stake: v.activatedStake,
        skipRate: v.skipRate,
        commission: v.commission,
      }));
      saveHistory(data.network, history);
      return;
    }

    // Add new epoch snapshot
    const snapshot: EpochSnapshot = {
      epoch: data.epochInfo.epoch,
      network: data.network,
      timestamp: data.timestamp,
      totalStake: data.networkStats.totalStake,
      activeValidators: data.networkStats.activeValidators,
      entries: data.validators.slice(0, 200).map((v) => ({
        votePubkey: v.votePubkey,
        credits: v.currentEpochCredits,
        stake: v.activatedStake,
        skipRate: v.skipRate,
        commission: v.commission,
      })),
    };

    history.push(snapshot);

    // Keep only the latest N epochs
    while (history.length > MAX_EPOCHS) {
      history.shift();
    }

    saveHistory(data.network, history);
  }, [data]);

  const getValidatorHistory = useCallback(
    (votePubkey: string, network: Network) => {
      const history = loadHistory(network);
      return history
        .map((snapshot) => {
          const entry = snapshot.entries.find((e) => e.votePubkey === votePubkey);
          if (!entry) return null;
          return {
            epoch: snapshot.epoch,
            timestamp: snapshot.timestamp,
            ...entry,
          };
        })
        .filter(Boolean);
    },
    []
  );

  const getNetworkHistory = useCallback((network: Network) => {
    return loadHistory(network).map((snapshot) => ({
      epoch: snapshot.epoch,
      timestamp: snapshot.timestamp,
      totalStake: snapshot.totalStake,
      activeValidators: snapshot.activeValidators,
      validatorCount: snapshot.entries.length,
    }));
  }, []);

  return { getValidatorHistory, getNetworkHistory };
}
