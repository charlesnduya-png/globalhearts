"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Globe, Compass, RefreshCw, Users } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { UserCard, type UserCardData } from "@/components/feed/UserCard";
import {
  LiveRoomsSection,
  type LiveRoomSummary,
} from "@/components/rooms/LiveRoomsSection";
import { authFetch } from "@/lib/api";
import { EXPLORE_ROOMS_POLL_MS } from "@/lib/live-refresh";
import { useLivePoll } from "@/hooks/useLivePoll";

export default function ExplorePage() {
  const { t } = useLocale();
  const [users, setUsers] = useState<UserCardData[]>([]);
  const [rooms, setRooms] = useState<LiveRoomSummary[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingRooms, setLoadingRooms] = useState(true);

  const loadRooms = useCallback(() => {
    authFetch("/api/rooms")
      .then((r) => r.json())
      .then((data) => setRooms(data.rooms || []))
      .finally(() => setLoadingRooms(false));
  }, []);

  const loadUsers = useCallback(() => {
    authFetch("/api/users")
      .then((r) => r.json())
      .then((data) => setUsers(data.users || []))
      .finally(() => setLoadingUsers(false));
  }, []);

  useLivePoll(loadRooms, EXPLORE_ROOMS_POLL_MS);
  useLivePoll(loadUsers, EXPLORE_ROOMS_POLL_MS);

  function handleFollow(userId: string, following: boolean, count: number) {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, isFollowing: following, followerCount: count } : u
      )
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{t("exploreTitle")}</h1>
          <p className="text-sm text-slate-400">{t("exploreDesc")}</p>
        </div>
        <Link
          href="/app/discover"
          className="btn-secondary flex items-center gap-1.5 text-sm"
        >
          <Compass className="h-4 w-4" />
          Date Mode
        </Link>
      </div>

      <LiveRoomsSection rooms={rooms} loading={loadingRooms} onRefresh={loadRooms} />

      <div className="mb-4 flex items-center gap-2">
        <Users className="h-5 w-5 text-rose-400" />
        <h2 className="text-lg font-bold text-white">People Worldwide</h2>
      </div>

      <div className="mb-6 flex items-center gap-2 rounded-xl bg-violet-500/10 px-4 py-3 text-sm text-violet-300">
        <Globe className="h-4 w-4 shrink-0" />
        <span>
          {users.length} people online worldwide — follow to see their posts in your feed
        </span>
      </div>

      {loadingUsers ? (
        <div className="flex justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-rose-400" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {users.map((user) => (
            <UserCard key={user.id} user={user} onFollow={handleFollow} />
          ))}
        </div>
      )}
    </div>
  );
}
