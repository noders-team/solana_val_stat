"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/ui-kit/components/accordion";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { DataTable } from "@/components/ui/ui-kit/components/data-table";
import { DetailItem, DetailList } from "@/components/ui/ui-kit/components/detail-list";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import EpochCarousel from "@/components/EpochCarousel";
import { TvcBatchChart } from "@/components/ValidatorCharts";
import type { EpochInfo, EpochValidatorHistoryEntry, NetworkStats, TrilliumEpochReward, ValidatorData } from "@/lib/types";
import { formatSol } from "@/lib/ui-format";
import { accordionClasses, surfaceClass } from "./surfaces";

type Column = ColumnDef<EpochValidatorHistoryEntry, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the kit DataTable takes ColumnDef<TData, any>.

const HISTORY_COLUMNS: Column[] = [
  { id: "epoch", header: "Epoch", cell: ({ row }) => `E${row.original.epoch}`, meta: { width: 96 } },
  { id: "credits", header: "Credits", cell: ({ row }) => row.original.credits.toLocaleString("en-US"), meta: { width: 136, align: "right" } },
  { id: "stake", header: "Stake (SOL)", cell: ({ row }) => formatSol(row.original.stake), meta: { width: 176, align: "right" } },
  {
    id: "skipRate",
    header: "Skip Rate",
    cell: ({ row }) => (row.original.skipRate !== null ? `${row.original.skipRate.toFixed(2)}%` : "N/A"),
    meta: { width: 128, align: "right" },
  },
  { id: "commission", header: "Commission", cell: ({ row }) => `${row.original.commission}%`, meta: { width: 144, align: "right" } },
];

/** Epoch statistics, TVC Batch Performance, Epoch Performance History, and Leader Slots. */
export default function HistorySections({ validator: v, epochInfo, networkStats, serverEpochHistory, rewards, weightedCredits, flat }: {
  validator: ValidatorData;
  epochInfo: EpochInfo;
  networkStats: NetworkStats;
  serverEpochHistory?: EpochValidatorHistoryEntry[];
  rewards?: TrilliumEpochReward[];
  weightedCredits: boolean;
  flat: boolean;
}) {
  // Newest epoch first.
  const history = useMemo(() => (serverEpochHistory ? [...serverEpochHistory].reverse() : []), [serverEpochHistory]);
  const accordion = accordionClasses(flat);
  const skipped = Math.max(0, v.leaderSlots - v.blocksProduced);

  return (
    <>
      {v.epochCreditsHistory.length > 0 && (
        <Panel title="Epoch statistics" actions={<Badge size="small" className="whitespace-nowrap">{Math.min(5, v.epochCreditsHistory.length)} epochs</Badge>} className={surfaceClass(flat)}>
          <EpochCarousel
            key={v.nodePubkey}
            validator={v}
            currentEpoch={epochInfo.epoch}
            bestCredits={networkStats.maxEpochCredits}
            history={serverEpochHistory}
            rewards={rewards}
            weightedCredits={weightedCredits}
          />
        </Panel>
      )}

      {!weightedCredits && v.tvcBatches && v.tvcBatches.length >= 2 && (
        <Panel title="TVC Batch Performance" actions={<Badge size="small" className="whitespace-nowrap">{v.tvcBatches.length - 1} batches · 5min intervals</Badge>} className={surfaceClass(flat)}>
          <TvcBatchChart batches={v.tvcBatches} />
        </Panel>
      )}

      {history.length > 0 && (
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="epoch-history" className={accordion.item}>
            <AccordionTrigger className={accordion.trigger}>
              <span className="flex flex-wrap items-center gap-2">
                Epoch Performance History
                <Badge size="small">{history.length} epochs tracked</Badge>
              </span>
            </AccordionTrigger>
            <AccordionContent className={accordion.content}>
              <DataTable columns={HISTORY_COLUMNS} data={history} getRowId={row => String(row.epoch)} caption="Epoch Performance History" cardsBelow={false} />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}

      {v.leaderSlots > 0 && (
        <Panel title="Leader Slots" className={surfaceClass(flat)}>
          <DetailList className="w-full">
            <DetailItem label="Produced">{v.blocksProduced.toLocaleString("en-US")}</DetailItem>
            <DetailItem label="Skipped">
              <span className={skipped > 0 ? "text-status-warning" : undefined}>{skipped.toLocaleString("en-US")}</span>
            </DetailItem>
            <DetailItem label="Success rate">{v.skipRate !== null ? `${(100 - v.skipRate).toFixed(2)}% success` : "Success rate unavailable"}</DetailItem>
          </DetailList>
        </Panel>
      )}
    </>
  );
}
