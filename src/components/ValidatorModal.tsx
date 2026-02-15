"use client";

import { useEffect, useState } from "react";
import type { ValidatorData, NetworkStats, EpochInfo } from "@/lib/types";
import { useNetwork } from "@/context/NetworkContext";
import ValidatorDetail from "@/components/ValidatorDetail";

interface Props {
  validator: ValidatorData;
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  onClose: () => void;
}

export default function ValidatorModal({ validator, networkStats, epochInfo, onClose }: Props) {
  const { network } = useNetwork();
  const [balances, setBalances] = useState<{ voteAccountBalance?: number | null; identityBalance?: number | null }>({});

  // Fetch account balances
  useEffect(() => {
    fetch(`/api/validator/${validator.nodePubkey}?network=${network}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data) {
          setBalances({
            voteAccountBalance: data.voteAccountBalance ?? null,
            identityBalance: data.identityBalance ?? null,
          });
        }
      })
      .catch(() => {});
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
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm modal-backdrop" />

      {/* Modal wrapper — relative for close button positioning */}
      <div className="relative w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        {/* Close button — outside modal, top-right corner */}
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 sm:-top-4 sm:-right-4 z-20 w-8 h-8 flex items-center justify-center rounded-full bg-[#1a1f2e] border border-gray-600 text-gray-400 hover:text-white hover:border-gray-400 transition-colors shadow-lg"
        >
          &#x2715;
        </button>

        {/* Modal content */}
        <div
          className="bg-[#1a1f2e] rounded-t-2xl sm:rounded-2xl border border-gray-700/50 max-h-[100dvh] sm:max-h-[90vh] overflow-y-auto overflow-x-hidden shadow-2xl modal-content"
          style={{ boxShadow: "0 0 40px rgba(20, 241, 149, 0.08), 0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
        >
          <ValidatorDetail
            validator={validator}
            networkStats={networkStats}
            epochInfo={epochInfo}
            showFullPageLink={true}
            voteAccountBalance={balances.voteAccountBalance}
            identityBalance={balances.identityBalance}
          />
        </div>
      </div>
    </div>
  );
}
