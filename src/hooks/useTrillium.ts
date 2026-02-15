"use client";

import { useState, useEffect } from "react";
import type { TrilliumData } from "@/lib/types";

export function useTrillium(identityPubkey: string | null) {
  const [data, setData] = useState<TrilliumData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!identityPubkey) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/trillium/${identityPubkey}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: TrilliumData) => {
        if (!cancelled) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [identityPubkey]);

  return { data, loading, error };
}
