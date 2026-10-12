/** Best vote-credit gain among validators present in both snapshots. */
export function bestIntervalCredits(
  previous: Map<string, number>,
  current: Map<string, number>,
): number | null {
  let best = 0;
  for (const [vote, credits] of current) {
    const prior = previous.get(vote);
    if (prior === undefined) continue;
    const earned = credits - prior;
    if (Number.isFinite(earned) && earned > best) best = earned;
  }
  return best > 0 ? best : null;
}

export type Batch = { timestamp: number; credits: number; maxCredits: number; bestIntervalCredits?: number | null };

export function batchPerformance(batches: Batch[]) {
  return batches.slice(1).map((batch, index) => {
    const previous = batches[index];
    const earned = batch.credits - previous.credits;
    const reference = batch.bestIntervalCredits ?? 0;
    const valid = Number.isFinite(earned) && Number.isFinite(reference) && earned >= 0 && reference > 0 && earned <= reference && batch.timestamp > previous.timestamp;
    return { timestamp: batch.timestamp, earned, reference, percent: valid ? earned / reference * 100 : null };
  });
}
