export interface PerformanceSample {
  numSlots: number;
  samplePeriodSecs: number;
}

/** Plausible bounds for an average slot; outside them the samples are not trusted. */
const MIN_SLOT_SECONDS = 0.05;
const MAX_SLOT_SECONDS = 2;

/**
 * Average seconds per slot over RPC getRecentPerformanceSamples (60s samples,
 * newest first). Slot time is a cluster parameter that changed (400 ms to
 * 200 ms on mainnet), so it is measured instead of hardcoded. Falls back to
 * the network default when the samples are missing or implausible.
 */
export function slotSeconds(samples: PerformanceSample[] | null | undefined, fallback: number | null): number | null {
  let slots = 0;
  let seconds = 0;
  for (const sample of (samples ?? []).slice(0, 10)) {
    if (!(sample.numSlots > 0) || !(sample.samplePeriodSecs > 0)) continue;
    slots += sample.numSlots;
    seconds += sample.samplePeriodSecs;
  }
  const measured = slots > 0 ? seconds / slots : null;
  return measured !== null && measured >= MIN_SLOT_SECONDS && measured <= MAX_SLOT_SECONDS ? measured : fallback;
}
