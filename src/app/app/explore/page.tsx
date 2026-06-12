"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Globe, Compass, RefreshCw } from "lucide-react";
import { UserCard, type UserCardData } from "@/components/feed/UserCard";

export default function ExplorePage() {
  const [users, setUsers] = useState<UserCardData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/users")
      .then((r) => r.json())
      .then((data) => setUsers(data.users || []))
      .finally(() => setLoading(false));
  }, []);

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
          <h1 className="text-2xl font-bold text-white">Explore</h1>
          <p className="text-sm text-slate-400">
            Discover people from every corner of the world
          </p>
        </div>
        <Link
          href="/app/discover"
          className="btn-secondary flex items-center gap-1.5 text-sm"
        >
          <Compass className="h-4 w-4" />
          Date Mode
        </Link>
      </div>

      <div className="mb-6 flex items-center gap-2 rounded-xl bg-violet-500/10 px-4 py-3 text-sm text-violet-300">
        <Globe className="h-4 w-4 shrink-0" />
        <span>
          {users.length} people online worldwide — follow to see their posts in your feed
        </span>
      </div>

      {loading ? (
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
