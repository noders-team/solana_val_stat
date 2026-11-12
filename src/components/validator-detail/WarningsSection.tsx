"use client";

import { Alert } from "@/components/ui/ui-kit/components/alert";
import type { NetworkStats, ValidatorData } from "@/lib/types";
import { isValidatorVersionOutdated, referenceVersionForClient, validatorClientFamily } from "@/lib/validator-versions";
import { creditsChange } from "./MetricsSection";

type Severity = "danger" | "warning" | "info";

const TONE = { danger: "error", warning: "warning", info: "info" } as const;

/** The warnings of a validator, in the order of the page. */
export function validatorWarnings(v: ValidatorData, networkStats: NetworkStats): { text: string; severity: Severity }[] {
  const warnings: { text: string; severity: Severity }[] = [];
  if (v.delinquent) {
    warnings.push({ text: "Validator is delinquent - not producing blocks", severity: "danger" });
  }
  const versionReference = v.softwareVersion ? referenceVersionForClient(v.softwareVersion, networkStats.latestVersions) : null;
  if (v.softwareVersion && versionReference && isValidatorVersionOutdated(v.softwareVersion, networkStats.latestVersions)) {
    warnings.push({ text: `Software v${v.softwareVersion} is older than observed ${validatorClientFamily(v.softwareVersion)} v${versionReference}`, severity: "warning" });
  }
  if (v.commission > 10) {
    warnings.push({ text: `High commission (${v.commission}%) - significantly reduces delegator rewards`, severity: "warning" });
  }
  if (v.skipRate !== null && v.skipRate > 30) {
    warnings.push({ text: `Critical skip rate (${v.skipRate.toFixed(1)}%) - validator is missing many slots`, severity: "danger" });
  } else if (v.skipRate !== null && v.skipRate > 10) {
    warnings.push({ text: `Elevated skip rate (${v.skipRate.toFixed(1)}%) - above recommended threshold`, severity: "warning" });
  }
  if (v.voteLagSlots > 150) {
    warnings.push({ text: `High vote lag (${v.voteLagSlots} slots) - validator votes are falling behind`, severity: "warning" });
  }
  const trend = creditsChange(v, networkStats.creditMode === "stake-weighted");
  if (trend !== null && trend < -10) {
    warnings.push({ text: `Performance declining: credits dropped ${Math.abs(trend).toFixed(1)}% from previous epoch`, severity: "info" });
  }
  return warnings;
}

/** 1 kit Alert for each warning: danger is error, warning is warning, info is info. */
export default function WarningsSection({ validator, networkStats }: { validator: ValidatorData; networkStats: NetworkStats }) {
  const warnings = validatorWarnings(validator, networkStats);
  if (warnings.length === 0) return null;
  return (
    <div className="flex w-full flex-col gap-2">
      {warnings.map(warning => <Alert key={warning.text} tone={TONE[warning.severity]}>{warning.text}</Alert>)}
    </div>
  );
}
