"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { authFetch } from "@/lib/api";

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
    const interval = setInterval(loadBadges, 30_000);
    return () => clearInterval(interval);
  }, [loadBadges, pathname]);

  return { dateRequestCount, unreadMessagesCount, refreshBadges: loadBadges };
}
