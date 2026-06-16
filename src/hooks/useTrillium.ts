"use client";

import { useState, useEffect } from "react";
import type { TrilliumData } from "@/lib/types";

const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

export function useTrillium(identityPubkey: string | null) {
  const [data, setData] = useState<TrilliumData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!identityPubkey) return;

    // Each effect run owns an abort controller. A pubkey change or unmount
    // aborts the in-flight request so a slow/stale response can never overwrite
    // fresher data or update an unmounted component.
    const controller = new AbortController();

    const run = async (isInitial: boolean) => {
      if (isInitial) setLoading(true);
      try {
        const res = await fetch(`/api/trillium/${identityPubkey}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: TrilliumData = await res.json();
        if (controller.signal.aborted) return;
        setData(json);
        setError(null);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (isInitial && !controller.signal.aborted) setLoading(false);
      }
    };

    void run(true);

    const interval = setInterval(() => void run(false), REFRESH_INTERVAL);

    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [identityPubkey]);

  return { data, loading, error };
}
