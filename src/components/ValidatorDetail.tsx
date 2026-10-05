"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { cn } from "@/components/ui/ui-kit/lib/utils";
import { NetworkComparison } from "@/components/ValidatorInsights";
import StakeForm from "@/components/StakeForm";
import AlpenglowSections from "@/components/validator-detail/AlpenglowSections";
import HistorySections from "@/components/validator-detail/HistorySections";
import IdentitySection, { validatorDisplayName } from "@/components/validator-detail/IdentitySection";
import InfrastructureSection from "@/components/validator-detail/InfrastructureSection";
import MetricsSection from "@/components/validator-detail/MetricsSection";
import { surfaceClass } from "@/components/validator-detail/surfaces";
import TrilliumSections, { latestReward, TrilliumNotices } from "@/components/validator-detail/TrilliumSections";
import WarningsSection from "@/components/validator-detail/WarningsSection";
import { useNetwork } from "@/context/NetworkContext";
import { NETWORKS } from "@/lib/networks";
import type { AlpenglowCluster, AlpenglowValidatorLive, EpochInfo, EpochValidatorHistoryEntry, NetworkStats, TrilliumData, ValidatorData } from "@/lib/types";

export interface ValidatorDetailProps {
  validator: ValidatorData;
  networkStats: NetworkStats;
  epochInfo: EpochInfo;
  serverEpochHistory?: EpochValidatorHistoryEntry[];
  showFullPageLink?: boolean;
  trilliumData?: TrilliumData | null;
  trilliumLoading?: boolean;
  voteAccountBalance?: number | null;
  identityBalance?: number | null;
  alpenglowLive?: AlpenglowValidatorLive;
  alpenglowCluster?: AlpenglowCluster | null;
  /**
   * The name heading of the identity section. Default: an h2.
   * The modal gives a DialogTitle, and the page gives null because its PageHeader title is the name.
   */
  renderName?: ((name: string) => ReactNode) | null;
}

const SECTIONS = [
  { href: "#overview", label: "Overview" },
  { href: "#rewards", label: "Rewards" },
  { href: "#delegation-programs", label: "Delegation programs" },
];

/**
 * The detail of a validator. The modal mode (showFullPageLink) shows the "Full Details" link and has no anchor nav,
 * no network comparison, and no Alpenglow sections. In the modal the dialog is the surface, so the sections are flat.
 */
export default function ValidatorDetail({
  validator: v,
  networkStats,
  epochInfo,
  serverEpochHistory,
  showFullPageLink = false,
  trilliumData,
  trilliumLoading,
  voteAccountBalance,
  identityBalance,
  alpenglowLive: ag,
  alpenglowCluster: agCluster,
  renderName,
}: ValidatorDetailProps) {
  const [showStakeForm, setShowStakeForm] = useState(false);
  const stakeFormId = useId();
  const { network } = useNetwork();
  const modal = showFullPageLink;
  const weightedCredits = networkStats.creditMode === "stake-weighted";
  const stakingEnabled = NETWORKS[network].supportsStaking;
  const tLatest = latestReward(trilliumData);
  const hasTrillium = tLatest !== null;

  return (
    <div data-slot="validator-detail" className={cn("flex w-full min-w-0 flex-col", modal ? "gap-6" : "gap-2 sm:gap-4")}>
      <IdentitySection
        validator={v}
        referenceVersions={networkStats.latestVersions}
        fullPageHref={modal ? `/${network}/validator/${v.nodePubkey}` : undefined}
        stake={stakingEnabled ? { open: showStakeForm, onToggle: () => setShowStakeForm(open => !open), controls: stakeFormId } : undefined}
        renderName={renderName}
        flat={modal}
      />

      {hasTrillium && !modal && (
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
        id={modal ? undefined : "overview"}
      />

      <TrilliumNotices trilliumData={trilliumData} trilliumLoading={trilliumLoading} hasTrillium={hasTrillium} />
      {!modal && <NetworkComparison validator={v} stats={networkStats} />}
      <TrilliumSections latest={tLatest} flat={modal} anchors={!modal} />
      <InfrastructureSection latest={tLatest} trilliumData={trilliumData} flat={modal} />

      {!modal && ag && <AlpenglowSections live={ag} cluster={agCluster} />}

      <HistorySections
        validator={v}
        epochInfo={epochInfo}
        networkStats={networkStats}
        serverEpochHistory={serverEpochHistory}
        rewards={trilliumData?.epochRewards}
        weightedCredits={weightedCredits}
        flat={modal}
      />

      {stakingEnabled && showStakeForm && (
        <Panel id={stakeFormId} title="Stake SOL" className={surfaceClass(modal)}>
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
