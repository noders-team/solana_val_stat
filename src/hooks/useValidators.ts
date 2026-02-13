"use client";

import { useState, useEffect, useCallback } from "react";
import type { ValidatorsResponse, Network } from "@/lib/types";

export function useValidators(network: Network) {
  const [data, setData] = useState<ValidatorsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch(`/api/validators?network=${network}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: ValidatorsResponse = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [network]);

  useEffect(() => {
    setLoading(true);
    setData(null);
    fetchData();
    const interval = setInterval(fetchData, 60_000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}
