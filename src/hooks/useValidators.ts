"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { ValidatorsResponse, Network } from "@/lib/types";
import { cacheValidators, cachedValidators } from "@/lib/validators-cache";

export function useValidators(network: Network, { enabled = true }: { enabled?: boolean } = {}) {
  const [data, setData] = useState<ValidatorsResponse | null>(() => cachedValidators(network));
  const [loading, setLoading] = useState(() => cachedValidators(network) === null);
  const [error, setError] = useState<string | null>(null);
  // Monotonic request id: a slow in-flight response is discarded if a newer
  // request has been issued since, so stale data never overwrites fresh data.
  const latestReqId = useRef(0);

  const fetchData = useCallback(async () => {
    const reqId = ++latestReqId.current;
    try {
      setError(null);
      const res = await fetch(`/api/validators?network=${network}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: ValidatorsResponse = await res.json();
      if (reqId !== latestReqId.current) return; // superseded
      cacheValidators(network, json);
      setData(json);
    } catch (err) {
      if (reqId !== latestReqId.current) return; // superseded
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      if (reqId === latestReqId.current) setLoading(false);
    }
  }, [network]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    const cached = cachedValidators(network);
    setData(cached);
    setLoading(cached === null);
    fetchData();
    const interval = setInterval(fetchData, 60_000);
    return () => clearInterval(interval);
  }, [fetchData, enabled, network]);

  return { data, loading, error, refetch: fetchData };
}
