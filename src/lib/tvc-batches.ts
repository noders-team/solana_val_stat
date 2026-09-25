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
