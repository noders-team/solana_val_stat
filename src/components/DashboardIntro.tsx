import Image from "next/image";
import type { NetworkStats } from "@/lib/types";

export default function DashboardIntro({ networkStats }: { networkStats: NetworkStats }) {
  return <section className="dashboard-intro-section" aria-labelledby="dashboard-intro-heading">
    <div className="dashboard-intro">
      <Image className="dashboard-intro-logo" src="/noders-logo.png" alt="NODERS" width={112} height={112} priority />
      <div className="dashboard-intro-copy">
        <span className="dashboard-intro-label">SolStat by NODERS</span>
        <h2 id="dashboard-intro-heading">Validator performance and pool criteria, together.</h2>
        <p>Monitor Solana validators, compare their performance and review published stake-pool requirements. Built for validator operators, SOL delegators and pool teams.</p>
      </div>
    </div>
    <div className="dashboard-intro-facts">
      <div><span>Top 10 stake share</span><strong>{networkStats.top10StakePercent.toFixed(1)}%</strong><small>Of total network stake</small></div>
      <div><span>Nakamoto coefficient</span><strong>{networkStats.nakamotoCoefficient}</strong><small>Validators controlling one third of stake</small></div>
    </div>
  </section>;
}
