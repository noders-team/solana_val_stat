import Link from "next/link";
import type { ReactNode } from "react";
import ValidatorAvatar from "@/components/ValidatorAvatar";
import { validatorDisplayName } from "@/components/validator-detail/IdentitySection";
import { DashboardList, DashboardListItem } from "@/components/ui/ui-kit/components/dashboard-list";
import type { Network } from "@/lib/networks";
import { largestValidators, topPerformers } from "@/lib/top-validators";
import type { NetworkStats, ValidatorData } from "@/lib/types";
import { formatCompactStake } from "@/lib/ui-format";
import { validatorsHref } from "@/lib/validators-search";

type RowProps = { network: Network; validator: ValidatorData; summary: string; value: string; caption: string };

function ValidatorRow({ network, validator, summary, value, caption }: RowProps) {
  return (
    <DashboardListItem
      media={<ValidatorAvatar url={validator.avatarUrl} name={validator.name} size={48} />}
      title={<Link href={`/${network}/validator/${validator.nodePubkey}`}>{validatorDisplayName(validator)}</Link>}
      tag={
        validator.inSuperminority ? (
          <span title="In superminority (top 33% stake)">
            <span aria-hidden="true">SM</span>
            <span className="sr-only">In superminority</span>
          </span>
        ) : undefined
      }
      summary={summary}
      value={value}
      caption={caption}
    />
  );
}

/**
 * The 2 short lists of the dashboard: the largest validators and the top performers, each with View all to the validators page.
 * The performance value is TVC on per-slot clusters and vote efficiency (credits per SOL vs p90) on stake-weighted ones.
 */
export default function TopValidatorLists({ network, validators, creditMode, loading = false }: {
  network: Network;
  validators: ValidatorData[];
  creditMode?: NetworkStats["creditMode"];
  loading?: boolean;
}) {
  const performanceLabel = creditMode === "stake-weighted" ? "Efficiency" : "TVC";
  const viewAll = (content: ReactNode) => <Link href={validatorsHref(network)}>{content}</Link>;
  return (
    <div className="grid grid-cols-1 gap-2 sm:gap-4 xl:grid-cols-2">
      <DashboardList title="Largest validators" emptyLabel="No validators" loading={loading} renderViewAll={viewAll}>
        {largestValidators(validators).map((v, index) => (
          <ValidatorRow
            key={v.votePubkey}
            network={network}
            validator={v}
            summary={`#${index + 1} · Commission ${v.commission}%`}
            value={`${formatCompactStake(v.activatedStake)} SOL`}
            caption={`${v.stakePercent.toFixed(2)}% of stake`}
          />
        ))}
      </DashboardList>
      <DashboardList title="Top performers" emptyLabel="No performance data" loading={loading} renderViewAll={viewAll}>
        {topPerformers(validators).map((v, index) => (
          <ValidatorRow
            key={v.votePubkey}
            network={network}
            validator={v}
            summary={`#${index + 1} · Skip rate ${v.skipRate != null ? `${v.skipRate.toFixed(2)}%` : "—"}`}
            value={`${performanceLabel} ${v.tvcPercent.toFixed(2)}%`}
            caption={`${formatCompactStake(v.activatedStake)} SOL`}
          />
        ))}
      </DashboardList>
    </div>
  );
}
