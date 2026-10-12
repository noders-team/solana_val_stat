export type ValidatorClientFamily = "agave" | "firedancer" | "frankendancer" | "unknown";

export function validatorClientFamily(version: string): ValidatorClientFamily {
  if (!/^\d+\.\d+\.\d+/.test(version)) return "unknown";
  if (version.startsWith("0.")) return "frankendancer";
  // Firedancer uses calendar versions such as 26.09.4; the RPC reports 26.9.4.
  if (/^[2-9]\d\.\d{1,2}\.\d+/.test(version)) return "firedancer";
  return "agave";
}

export function compareValidatorVersions(a: string, b: string): number {
  const parts = (version: string) => version.split("-")[0].split(".").map(Number);
  const left = parts(a);
  const right = parts(b);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] || 0) - (right[i] || 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

export function referenceVersionForClient(version: string, references: string[]): string | null {
  const family = validatorClientFamily(version);
  if (family === "unknown") return null;
  const candidates = references.filter((reference) => validatorClientFamily(reference) === family);
  return candidates.reduce<string | null>(
    (best, candidate) => !best || compareValidatorVersions(candidate, best) > 0 ? candidate : best,
    null,
  );
}

export function isValidatorVersionOutdated(version: string, references: string[]): boolean {
  const reference = referenceVersionForClient(version, references);
  return reference !== null && compareValidatorVersions(version, reference) < 0;
}

/** A string key of the reference versions. A memo that depends on the key (not on the array) survives a poll that gives equal versions. */
export function versionsKey(versions: string[]): string {
  return versions.join(",");
}

export function versionsFromKey(key: string): string[] {
  return key ? key.split(",") : [];
}
