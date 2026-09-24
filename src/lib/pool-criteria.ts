export function criterionTitle(id: string): string {
  const known: Record<string, string> = {
    min_stake: "Minimum active stake",
    jito_client: "Jito client",
    ecosystem_contribution: "Ecosystem contribution",
    activated_stake: "Active stake",
    is_jito: "Jito client",
    vote_success: "Vote success rate",
    skip_rate: "Skipped leader slots",
    mev_commission_bps: "MEV commission",
    epochs_active: "Active epochs",
    superminority: "Superminority status",
    zero_inflation_commission: "Inflation commission",
    not_superminority: "Outside the superminority",
    max_stake: "Maximum active stake",
    tier1_skip_rate: "Skip rate",
    tier1_vote_success: "Vote success rate",
  };
  return known[id] ?? id.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function describeCriterionRule(rule: { field: string; op: string; value: unknown }): string {
  if (rule.field === "is_jito" && rule.op === "==" && rule.value === true) return "Validator runs the Jito client";
  if (rule.field === "is_jito" && rule.op === "==" && rule.value === false) return "Validator does not run the Jito client";
  if (rule.field === "activated_stake" && typeof rule.value === "number") {
    const threshold = rule.value.toLocaleString("en-US");
    if (rule.op === ">=") return `At least ${threshold} SOL in active stake`;
    if (rule.op === "<=") return `No more than ${threshold} SOL in active stake`;
  }
  return `${rule.field.replaceAll("_", " ")} ${rule.op} ${String(rule.value)}`;
}
