"use client";

import { useEffect, useState } from "react";
import type { ValidatorData, NetworkStats, EpochInfo, EpochValidatorHistoryEntry, SingleValidatorResponse } from "@/lib/types";
import { useNetwork } from "@/context/NetworkContext";
import ValidatorDetail from "@/components/ValidatorDetail";
import { useTrillium } from "@/hooks/useTrillium";
import { NETWORKS } from "@/lib/networks";

interface Props {
  validator: ValidatorData;
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  onClose: () => void;
}

export default function ValidatorModal({ validator, networkStats, epochInfo, onClose }: Props) {
  const { network } = useNetwork();
  const [balances, setBalances] = useState<{ voteAccountBalance?: number | null; identityBalance?: number | null }>({});
  const [epochHistory, setEpochHistory] = useState<EpochValidatorHistoryEntry[]>();
  const { data: trilliumData, loading: trilliumLoading } = useTrillium(
    NETWORKS[network].supportsTrillium ? validator.nodePubkey : null,
  );

  // The single-validator endpoint supplies both balances and stored epoch snapshots.
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/validator/${validator.nodePubkey}?network=${network}`, { signal: controller.signal })
      .then((r) => r.ok ? r.json() as Promise<SingleValidatorResponse> : null)
      .then((data) => {
        if (data) {
          setBalances({
            voteAccountBalance: data.voteAccountBalance ?? null,
            identityBalance: data.identityBalance ?? null,
          });
          setEpochHistory(data.epochHistory);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [validator.nodePubkey, network]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  // Prevent body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-ink/30 backdrop-blur-sm modal-backdrop" />

      {/* Modal wrapper — relative for close button positioning */}
      <div className="relative w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        {/* Close button — outside modal, top-right corner */}
        <button
          onClick={onClose}
          aria-label="Close validator details"
          className="absolute -top-3 -right-3 sm:-top-4 sm:-right-4 z-20 w-8 h-8 flex items-center justify-center rounded-full bg-surface border border-line text-ink hover:text-ink hover:border-brand transition-colors shadow-lg"
        >
          &#x2715;
        </button>

        {/* Modal content */}
        <div
          className="bg-surface rounded-t-2xl sm:rounded-2xl border border-line/50 max-h-[100dvh] sm:max-h-[90vh] overflow-y-auto overflow-x-hidden shadow-2xl modal-content"
        >
          <ValidatorDetail
            validator={validator}
            networkStats={networkStats}
            epochInfo={epochInfo}
            showFullPageLink={true}
            serverEpochHistory={epochHistory}
            trilliumData={trilliumData}
            trilliumLoading={trilliumLoading}
            voteAccountBalance={balances.voteAccountBalance}
            identityBalance={balances.identityBalance}
          />
        </div>
      </div>
    </div>
  );
}
