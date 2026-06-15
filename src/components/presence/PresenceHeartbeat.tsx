"use client";

import { useEffect } from "react";
import { authFetch } from "@/lib/api";

const HEARTBEAT_MS = 30_000;

export function PresenceHeartbeat() {
  useEffect(() => {
    function ping() {
      authFetch("/api/presence", { method: "POST" }).catch(() => {});
    }

    ping();

    const interval = setInterval(ping, HEARTBEAT_MS);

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
