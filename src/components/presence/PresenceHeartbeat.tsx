"use client";

import { useEffect } from "react";
import { authFetch } from "@/lib/api";

import { PRESENCE_HEARTBEAT_MS } from "@/lib/live-refresh";

export function PresenceHeartbeat() {
  useEffect(() => {
    function ping() {
      authFetch("/api/presence", { method: "POST" }).catch(() => {});
    }

    ping();

    const interval = setInterval(ping, PRESENCE_HEARTBEAT_MS);

    function onVisible() {
      if (document.visibilityState === "visible") ping();
    }

    window.addEventListener("focus", ping);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", ping);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
