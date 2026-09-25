export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (process.env.SOLSTAT_COLLECT_EPOCH_HISTORY !== "1") return;
    const { startEpochCollector } = await import("./lib/epoch-collector");
    startEpochCollector();
  }
}
