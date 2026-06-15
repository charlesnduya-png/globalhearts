"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { authFetch } from "@/lib/api";
import { NAV_BADGES_POLL_MS, subscribeLiveRefresh } from "@/lib/live-refresh";

export function useNavBadges() {
  const pathname = usePathname();
  const [dateRequestCount, setDateRequestCount] = useState(0);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

  const loadBadges = useCallback(async () => {
    try {
      const res = await authFetch("/api/nav-badges");
      const data = await res.json();
      if (res.ok) {
        setDateRequestCount(data.dateRequestCount || 0);
        setUnreadMessagesCount(data.unreadMessagesCount || 0);
      }
    } catch {
      // ignore polling errors
    }
  }, []);

  useEffect(() => {
    loadBadges();
    const interval = setInterval(loadBadges, NAV_BADGES_POLL_MS);
    const unsubscribe = subscribeLiveRefresh(loadBadges);
    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [loadBadges, pathname]);

  return { dateRequestCount, unreadMessagesCount, refreshBadges: loadBadges };
}
