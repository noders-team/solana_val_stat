import Image from "next/image";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";
import type { NetworkStats } from "@/lib/types";

export default function DashboardIntro({ networkStats }: { networkStats: NetworkStats }) {
  return <Panel aria-labelledby="dashboard-intro-heading">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <Image className="size-20 shrink-0 rounded-lg sm:size-28" src="/noders-logo.png" alt="NODERS" width={112} height={112} priority />
      <div className="flex min-w-0 flex-col gap-2">
        <span className="overline-text text-subtle-foreground">SolStat by NODERS</span>
        <h2 id="dashboard-intro-heading" className="m-0 headline-3 text-foreground">Validator performance and pool criteria, together.</h2>
        <p className="m-0 body-base text-muted-foreground">Monitor Solana validators, compare their performance and review published stake-pool requirements. Built for validator operators, SOL delegators and pool teams.</p>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4">
      <StatCard label="Top 10 stake share" value={`${networkStats.top10StakePercent.toFixed(1)}%`} footer="Of total network stake" />
      <StatCard label="Nakamoto coefficient" value={networkStats.nakamotoCoefficient} footer="Validators controlling one third of stake" />
    </div>
  </Panel>;
}
