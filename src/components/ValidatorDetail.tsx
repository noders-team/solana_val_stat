"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { NetworkComparison } from "@/components/ValidatorInsights";
import StakeForm from "@/components/StakeForm";
import AlpenglowSections from "@/components/validator-detail/AlpenglowSections";
import HistorySections from "@/components/validator-detail/HistorySections";
import IdentitySection, { validatorDisplayName } from "@/components/validator-detail/IdentitySection";
import InfrastructureSection from "@/components/validator-detail/InfrastructureSection";
import MetricsSection from "@/components/validator-detail/MetricsSection";
import TrilliumSections, { latestReward, TrilliumNotices } from "@/components/validator-detail/TrilliumSections";
import WarningsSection from "@/components/validator-detail/WarningsSection";
import { useNetwork } from "@/context/NetworkContext";
import { NETWORKS } from "@/lib/networks";
import type { AlpenglowLiveField } from "@/lib/display-metrics";
import type { AlpenglowCluster, AlpenglowValidatorLive, EpochInfo, EpochValidatorHistoryEntry, NetworkStats, TrilliumData, ValidatorData } from "@/lib/types";

export interface ValidatorDetailProps {
  validator: ValidatorData;
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  serverEpochHistory?: EpochValidatorHistoryEntry[];
  trilliumData?: TrilliumData | null;
  trilliumLoading?: boolean;
  voteAccountBalance?: number | null;
  identityBalance?: number | null;
  alpenglowLive?: AlpenglowValidatorLive;
  alpenglowCluster?: AlpenglowCluster | null;
  /** Live fields the Alpenglow test cluster reports for at least one validator. */
  alpenglowReported?: Set<AlpenglowLiveField>;
  /** The name heading of the identity section. Default: an h2. The page gives null because its PageHeader title is the name. */
  renderName?: ((name: string) => ReactNode) | null;
}

const SECTIONS = [
  { href: "#overview", label: "Overview" },
  { href: "#rewards", label: "Rewards" },
  { href: "#delegation-programs", label: "Delegation programs" },
];

/** The detail of a validator on its page: the identity, the anchor nav, the metrics, the network comparison, and the sections. */
export default function ValidatorDetail({
  validator: v,
  networkStats,
  epochInfo,
  serverEpochHistory,
  trilliumData,
  trilliumLoading,
  voteAccountBalance,
  identityBalance,
  alpenglowLive: ag,
  alpenglowCluster: agCluster,
  alpenglowReported,
  renderName,
}: ValidatorDetailProps) {
  const [showStakeForm, setShowStakeForm] = useState(false);
  const stakeFormId = useId();
  const { network } = useNetwork();
  const weightedCredits = networkStats.creditMode === "stake-weighted";
  const stakingEnabled = NETWORKS[network].supportsStaking;
  const tLatest = latestReward(trilliumData);
  const hasTrillium = tLatest !== null;

  return (
    <div data-slot="validator-detail" className="flex w-full min-w-0 flex-col gap-2 sm:gap-4">
      <IdentitySection
        validator={v}
        referenceVersions={networkStats.latestVersions}
        stake={stakingEnabled ? { open: showStakeForm, onToggle: () => setShowStakeForm(open => !open), controls: stakeFormId } : undefined}
        renderName={renderName}
      />

      {hasTrillium && (
        <nav aria-label="Validator sections" className="flex flex-wrap gap-2">
          {SECTIONS.map(section => (
            <Button key={section.href} asChild variant="text" size="small">
              <a href={section.href}>{section.label}</a>
            </Button>
          ))}
        </nav>
      )}

      <WarningsSection validator={v} networkStats={networkStats} />

      <MetricsSection
        validator={v}
        networkStats={networkStats}
        epochInfo={epochInfo}
        voteAccountBalance={voteAccountBalance}
        identityBalance={identityBalance}
        weightedCredits={weightedCredits}
        id="overview"
      />

      <TrilliumNotices trilliumData={trilliumData} trilliumLoading={trilliumLoading} hasTrillium={hasTrillium} />
      <NetworkComparison validator={v} stats={networkStats} />
      <TrilliumSections latest={tLatest} />
      <InfrastructureSection latest={tLatest} trilliumData={trilliumData} />

      {ag && <AlpenglowSections live={ag} cluster={agCluster} reported={alpenglowReported} />}

      <HistorySections
        validator={v}
        epochInfo={epochInfo}
        networkStats={networkStats}
        serverEpochHistory={serverEpochHistory}
        rewards={trilliumData?.epochRewards}
        weightedCredits={weightedCredits}
      />

      {stakingEnabled && showStakeForm && (
        <Panel id={stakeFormId} title="Stake SOL">
          <StakeForm
            votePubkey={v.votePubkey}
            validatorName={validatorDisplayName(v)}
            commission={v.commission}
            estimatedAPY={v.estimatedAPY}
            inSuperminority={v.inSuperminority}
            onClose={() => setShowStakeForm(false)}
          />
        </Panel>
      )}
    </div>
  );
}
