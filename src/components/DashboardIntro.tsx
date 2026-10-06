import Image from "next/image";
import { Panel } from "@/components/ui/ui-kit/components/panel";

/** The opening introduction of the dashboard. Its heading is the page h1. The metrics are in NetworkStatsBar. */
export default function DashboardIntro() {
  return <Panel aria-labelledby="dashboard-intro-heading">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <Image className="size-20 shrink-0 rounded-lg sm:size-28" src="/noders-logo.png" alt="NODERS" width={112} height={112} priority />
      <div className="flex min-w-0 flex-col gap-2">
        <span className="overline-text text-subtle-foreground">SolStat by NODERS</span>
        <h1 id="dashboard-intro-heading" className="m-0 headline-3 text-foreground">Validator performance and pool criteria, together.</h1>
        <p className="m-0 body-base text-muted-foreground">Monitor Solana validators, compare their performance and review published stake-pool requirements. Built for validator operators, SOL delegators and pool teams.</p>
      </div>
    </div>
  </Panel>;
}
