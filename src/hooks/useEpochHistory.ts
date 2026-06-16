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

    const entries = data.validators.slice(0, 200).map((v) => ({
      votePubkey: v.votePubkey,
      credits: v.currentEpochCredits,
      stake: v.activatedStake,
      skipRate: v.skipRate,
      commission: v.commission,
    }));

    // Update existing snapshot immutably (never mutate the parsed objects in place).
    const existingIndex = history.findIndex(
      (h) => h.epoch === data.epochInfo.epoch,
    );
    if (existingIndex !== -1) {
      const updated = history.map((h, i) =>
        i === existingIndex
          ? {
              ...h,
              timestamp: data.timestamp,
              totalStake: data.networkStats.totalStake,
              activeValidators: data.networkStats.activeValidators,
              entries,
            }
          : h,
      );
      saveHistory(data.network, updated);
      return;
    }

    // Append new epoch snapshot, keeping only the latest N epochs.
    const snapshot: EpochSnapshot = {
      epoch: data.epochInfo.epoch,
      network: data.network,
      timestamp: data.timestamp,
      totalStake: data.networkStats.totalStake,
      activeValidators: data.networkStats.activeValidators,
      entries,
    };

    const updated = [...history, snapshot].slice(-MAX_EPOCHS);
    saveHistory(data.network, updated);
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
