"use client";

import { useMemo, useState } from "react";
import type { ValidatorData, NetworkStats } from "@/lib/types";
import DashboardIntro from "@/components/DashboardIntro";
import BarList from "@/components/local-ui/BarList";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { commissionDistribution, dataCenterDistribution, stakeDistribution, versionDistribution, type ChartData } from "@/lib/network-charts";

interface Props {
  validators: ValidatorData[];
  networkStats: NetworkStats;
}

function ChartPanel({ title, data, empty }: { title: string; data: ChartData; empty?: string }) {
  return (
    <Panel title={title} headlineSize={5} headingLevel={3}>
      {data.sub && <p className="m-0 caption text-subtle-foreground">{data.sub}</p>}
      {data.items.length > 0
        ? <BarList items={data.items} max={data.max} />
        : <p className="m-0 body-sm text-muted-foreground">{empty ?? "No data available"}</p>}
    </Panel>
  );
}

export default function AnalyticsDashboard({ validators, networkStats }: Props) {
  const [isExpanded, setIsExpanded] = useState(false);
  const charts = useMemo(() => isExpanded ? {
    stake: stakeDistribution(validators),
    dataCenter: dataCenterDistribution(validators),
    version: versionDistribution(networkStats),
    commission: commissionDistribution(validators),
  } : null, [isExpanded, validators, networkStats]);

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      <DashboardIntro networkStats={networkStats} />
      <div>
        <Button variant="tertiary" onClick={() => setIsExpanded(!isExpanded)} aria-expanded={isExpanded}>
          {isExpanded ? "Hide network charts" : "Show network charts"}
        </Button>
      </div>
      {charts && (
        <div className="grid grid-cols-1 gap-2 sm:gap-4 md:grid-cols-2">
          <ChartPanel title="Stake Distribution" data={charts.stake} />
          <ChartPanel title="Data Center Distribution" data={charts.dataCenter} empty="No data center information available" />
          <ChartPanel title="Software Version Distribution" data={charts.version} />
          <ChartPanel title="Commission Distribution" data={charts.commission} />
        </div>
      )}
    </div>
  );
}
