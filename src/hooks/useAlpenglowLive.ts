"use client";

import { useState, useEffect, useRef } from "react";
import type { AlpenglowLiveData } from "@/lib/types";

export function useAlpenglowLive(enabled: boolean) {
  const [data, setData] = useState<AlpenglowLiveData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestReqId = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setData(null);
      setLoading(false);
      return;
    }
    const fetchData = async () => {
      const reqId = ++latestReqId.current;
      try {
        const res = await fetch("/api/alpenglow");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: AlpenglowLiveData = await res.json();
        if (reqId !== latestReqId.current) return;
        setData(json);
        setError(null);
      } catch (err) {
        if (reqId !== latestReqId.current) return;
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (reqId === latestReqId.current) setLoading(false);
      }
    };
    setLoading(true);
    fetchData();
    const interval = setInterval(fetchData, 60_000);
    return () => clearInterval(interval);
  }, [enabled]);

  return { data, loading, error };
}
