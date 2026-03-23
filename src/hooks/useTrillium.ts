"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { TrilliumData } from "@/lib/types";

const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

export function useTrillium(identityPubkey: string | null) {
  const [data, setData] = useState<TrilliumData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelledRef = useRef(false);

  const fetchData = useCallback((pubkey: string, isInitial: boolean) => {
    if (isInitial) setLoading(true);
    setError(null);

    fetch(`/api/trillium/${pubkey}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: TrilliumData) => {
        if (!cancelledRef.current) {
          setData(json);
          if (isInitial) setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelledRef.current) {
          setError(err.message);
          if (isInitial) setLoading(false);
        }
      });
  }, []);

  useEffect(() => {
    if (!identityPubkey) return;

    cancelledRef.current = false;

    // Initial fetch
    fetchData(identityPubkey, true);

    // Auto-refresh every 5 minutes
    const interval = setInterval(() => {
      fetchData(identityPubkey, false);
    }, REFRESH_INTERVAL);

    return () => {
      cancelledRef.current = true;
      clearInterval(interval);
    };
  }, [identityPubkey, fetchData]);

  return { data, loading, error };
}
