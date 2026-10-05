"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/ui-kit/components/accordion";
import { AddressDisplay } from "@/components/ui/ui-kit/components/address-display";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { DataTable } from "@/components/ui/ui-kit/components/data-table";
import { DetailItem, DetailList } from "@/components/ui/ui-kit/components/detail-list";
import { getClientTypeName } from "@/lib/client-types";
import type { TrilliumData, TrilliumEpochReward } from "@/lib/types";
import { accordionClasses } from "./surfaces";

type Column = ColumnDef<TrilliumEpochReward, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the kit DataTable takes ColumnDef<TData, any>.

const fixed = (value: number | undefined, digits: number, unit = "") => (value != null ? `${value.toFixed(digits)}${unit}` : "—");

const HISTORY_COLUMNS: Column[] = [
  { id: "epoch", header: "Epoch", cell: ({ row }) => `E${row.original.epoch ?? "?"}`, meta: { width: 96 } },
  { id: "rewards", header: "Rewards", cell: ({ row }) => fixed(row.original.rewards, 4), meta: { width: 120, align: "right" } },
  { id: "mev", header: "MEV", cell: ({ row }) => fixed(row.original.mev_earned, 4), meta: { width: 120, align: "right" } },
  { id: "apy", header: "APY", cell: ({ row }) => fixed(row.original.compound_overall_apy, 2, "%"), meta: { width: 104, align: "right" } },
  {
    id: "client",
    header: "Client",
    cell: ({ row }) => <span className="text-subtle-foreground">{getClientTypeName(row.original.client_type)}</span>,
    meta: { width: 152, align: "right" },
  },
];

/** E. Infrastructure and F. Trillium Epoch History of the Trillium data, as closed accordion items. */
export default function InfrastructureSection({ latest: t, trilliumData, flat }: {
  latest: TrilliumEpochReward | null;
  trilliumData?: TrilliumData | null;
  flat: boolean;
}) {
  // Newest epoch first.
  const history = useMemo(
    () => (trilliumData && trilliumData.epochRewards.length > 1 ? [...trilliumData.epochRewards].sort((a, b) => (b.epoch ?? 0) - (a.epoch ?? 0)) : null),
    [trilliumData],
  );
  const infrastructure = t && (t.city || t.country || t.provider || t.authorized_voter || t.authorized_withdrawer) ? t : null;
  if (!infrastructure && !history) return null;
  const classes = accordionClasses(flat);

  return (
    <Accordion type="multiple" className="w-full">
      {infrastructure && (
        <AccordionItem value="infrastructure" className={classes.item}>
          <AccordionTrigger className={classes.trigger}>Infrastructure</AccordionTrigger>
          <AccordionContent className={classes.content}>
            <DetailList>
              {(infrastructure.city || infrastructure.country) && <DetailItem label="Location">{[infrastructure.city, infrastructure.region, infrastructure.country].filter(Boolean).join(", ")}</DetailItem>}
              {infrastructure.provider && <DetailItem label="Provider">{infrastructure.provider}</DetailItem>}
              {infrastructure.authorized_voter && (
                <DetailItem label="Voter"><AddressDisplay value={infrastructure.authorized_voter} copyLabel="Copy voter address" /></DetailItem>
              )}
              {infrastructure.authorized_withdrawer && (
                <DetailItem label="Withdrawer"><AddressDisplay value={infrastructure.authorized_withdrawer} copyLabel="Copy withdrawer address" /></DetailItem>
              )}
            </DetailList>
          </AccordionContent>
        </AccordionItem>
      )}
      {history && (
        <AccordionItem value="trillium-history" className={classes.item}>
          <AccordionTrigger className={classes.trigger}>
            <span className="flex flex-wrap items-center gap-2">
              Trillium Epoch History
              <Badge size="small">{history.length} epochs</Badge>
            </span>
          </AccordionTrigger>
          <AccordionContent className={classes.content}>
            <DataTable columns={HISTORY_COLUMNS} data={history} getRowId={(row, index) => String(row.epoch ?? `idx-${index}`)} caption="Trillium Epoch History" cardsBelow={false} />
          </AccordionContent>
        </AccordionItem>
      )}
    </Accordion>
  );
}
