"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Heart, MessageCircle, UserPlus, Calendar } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { authFetch } from "@/lib/api";
import { NOTIFICATIONS_POLL_MS, subscribeLiveRefresh } from "@/lib/live-refresh";
import { timeAgo } from "@/lib/social";
import { cn } from "@/lib/utils";

type NotificationItem = {
  id: string;
  type: string;
  read: boolean;
  createdAt: string;
  message: string;
  actor: {
    id: string;
    name: string;
    photoUrl: string;
  };
  post: {
    id: string;
    imageUrl: string | null;
    content: string;
  } | null;
};

function NotificationIcon({ type }: { type: string }) {
  switch (type) {
    case "follow":
      return <UserPlus className="h-3.5 w-3.5 text-violet-400" />;
    case "like":
      return <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />;
    case "comment":
      return <MessageCircle className="h-3.5 w-3.5 text-sky-400" />;
    case "date_request":
    case "date_accepted":
    case "date_scheduled":
      return <Calendar className="h-3.5 w-3.5 text-pink-400" />;
    default:
      return <Bell className="h-3.5 w-3.5 text-slate-400" />;
  }
}

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await authFetch("/api/notifications");
      const data = await res.json();
      if (res.ok) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // ignore polling errors
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, NOTIFICATIONS_POLL_MS);
    const unsubscribe = subscribeLiveRefresh(loadNotifications);
    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [loadNotifications]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  async function handleOpen() {
    const next = !open;
    setOpen(next);
    if (next) {
      setLoading(true);
      await loadNotifications();
      setLoading(false);
    }
  }

  async function markAllRead() {
    await authFetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }

  async function handleNotificationClick(notification: NotificationItem) {
    if (!notification.read) {
      await authFetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: notification.id }),
      });
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notification.id ? { ...n, read: true } : n
        )
      );
    }

    setOpen(false);

    if (
      notification.type === "date_request" ||
      notification.type === "date_accepted" ||
      notification.type === "date_scheduled"
    ) {
      router.push("/app/discover?tab=requests");
    } else if (notification.type === "follow") {
      router.push(`/app/users/${notification.actor.id}`);
    } else {
      router.push("/app/profile");
    }
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={handleOpen}
        className="relative rounded-full p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-[60] mt-2 w-[min(100vw-2rem,22rem)] overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-2xl sm:w-80">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <h3 className="font-semibold text-white">Notifications</h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs text-rose-400 hover:text-rose-300"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[min(70vh,24rem)] overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-10">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
              </div>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-slate-500">
                No notifications yet
              </p>
            ) : (
              <ul>
                {notifications.map((notification) => (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() => handleNotificationClick(notification)}
                      className={cn(
                        "flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-white/5",
                        !notification.read && "bg-rose-500/5"
                      )}
                    >
                      <div className="relative h-10 w-10 shrink-0">
                        <SmartImage
                          src={notification.actor.photoUrl}
                          alt={notification.actor.name}
                          fill
                          className="rounded-full object-cover"
                          sizes="40px"
                        />
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 ring-2 ring-slate-950">
                          <NotificationIcon type={notification.type} />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-slate-200">
                          {notification.message}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {timeAgo(notification.createdAt)}
                        </p>
                      </div>
                      {notification.post?.imageUrl && (
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                          <SmartImage
                            src={notification.post.imageUrl}
                            alt=""
                            fill
                            className="object-cover"
                            sizes="40px"
                          />
                        </div>
                      )}
                      {!notification.read && (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-white/10 px-4 py-2.5 text-center">
            <Link
              href="/app/profile"
              onClick={() => setOpen(false)}
              className="text-xs text-slate-500 hover:text-rose-300"
            >
              View your profile & posts
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
