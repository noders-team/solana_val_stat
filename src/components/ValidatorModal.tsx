"use client";

import { useEffect, useState } from "react";
import type { ValidatorData, NetworkStats, EpochInfo, EpochValidatorHistoryEntry, SingleValidatorResponse } from "@/lib/types";
import { useNetwork } from "@/context/NetworkContext";
import ValidatorDetail from "@/components/ValidatorDetail";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/ui-kit/components/dialog";
import { useTrillium } from "@/hooks/useTrillium";
import { NETWORKS } from "@/lib/networks";
import { truncateKey } from "@/lib/ui-format";

interface Props {
  validator: ValidatorData;
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  onClose: () => void;
}

/** The validator detail in a kit Dialog. The Dialog closes on Esc and on an outside click, and locks the page scroll. */
export default function ValidatorModal({ validator, networkStats, epochInfo, onClose }: Props) {
  const { network } = useNetwork();
  const [balances, setBalances] = useState<{ voteAccountBalance?: number | null; identityBalance?: number | null }>({});
  const [epochHistory, setEpochHistory] = useState<EpochValidatorHistoryEntry[]>();
  const { data: trilliumData, loading: trilliumLoading } = useTrillium(
    NETWORKS[network].supportsTrillium ? validator.nodePubkey : null,
  );
  // The element that opened the modal (the focused table row or card). There is no DialogTrigger, so the focus goes back here on close.
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));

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

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      {/* The kit Dialog is 560 px wide from 640 px: the detail needs up to 1024 px (max-w-5xl). */}
      <DialogContent
        aria-describedby={undefined}
        closeLabel="Close validator details"
        className="sm:w-[calc(100%-32px)] sm:max-w-5xl"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          opener?.focus();
        }}
      >
        {/* ValidatorDetail shows the name as its heading, so the dialog title is for screen readers only. */}
        <DialogTitle className="sr-only">{validator.name || truncateKey(validator.votePubkey)}</DialogTitle>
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
      </DialogContent>
    </Dialog>
  );
}
