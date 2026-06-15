"use client";

import { useEffect } from "react";
import { dispatchLiveRefresh, LIVE_REFRESH_MS } from "@/lib/live-refresh";

export function LiveRefresh() {
  useEffect(() => {
    dispatchLiveRefresh();

    const interval = setInterval(dispatchLiveRefresh, LIVE_REFRESH_MS);

    function onVisible() {
      if (document.visibilityState === "visible") dispatchLiveRefresh();
    }

    window.addEventListener("focus", dispatchLiveRefresh);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", dispatchLiveRefresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
