"use client";

import { useEffect } from "react";
import { subscribeLiveRefresh } from "@/lib/live-refresh";

export function useLivePoll(
  load: () => void | Promise<void>,
  intervalMs: number,
  enabled = true
) {
  useEffect(() => {
    if (!enabled) return;

    const run = () => {
      void load();
    };

    run();
    const interval = setInterval(run, intervalMs);
    const unsubscribe = subscribeLiveRefresh(run);

    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [enabled, intervalMs, load]);
}
