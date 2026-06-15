"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { authFetch } from "@/lib/api";
import { countryFlag } from "@/lib/social";
import { cn } from "@/lib/utils";

type FollowUser = {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  city: string;
  country: string;
  countryCode: string;
  isFollowing: boolean;
  isSelf: boolean;
};

export function FollowListModal({
  userId,
  userName,
  type,
  onClose,
}: {
  userId: string;
  userName: string;
  type: "followers" | "following";
  onClose: () => void;
}) {
  const [users, setUsers] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState<string | null>(null);

  const title =
    type === "followers"
      ? `Followers of ${userName}`
      : `${userName} is following`;

  useEffect(() => {
    setLoading(true);
    authFetch(`/api/users/${userId}/connections?type=${type}`)
      .then((r) => r.json())
      .then((data) => setUsers(data.users || []))
      .finally(() => setLoading(false));
  }, [userId, type]);

  async function toggleFollow(targetId: string) {
    setFollowLoading(targetId);
    try {
      const res = await authFetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: targetId }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === targetId ? { ...u, isFollowing: data.following } : u
          )
        );
      }
    } finally {
      setFollowLoading(null);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div className="glass flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-3xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-2">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
            </div>
          ) : users.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              {type === "followers"
                ? "No followers yet"
                : "Not following anyone yet"}
            </p>
          ) : (
            <ul className="space-y-1">
              {users.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5"
                >
                  <Link
                    href={`/app/users/${person.id}`}
                    onClick={onClose}
                    className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full"
                  >
                    <SmartImage
                      src={person.photoUrl}
                      alt={person.name}
                      fill
                      className="object-cover"
                      sizes="48px"
                    />
                  </Link>
                  <Link
                    href={`/app/users/${person.id}`}
                    onClick={onClose}
                    className="min-w-0 flex-1"
                  >
                    <p className="truncate font-semibold text-white">
                      {person.name}, {person.age}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {countryFlag(person.countryCode)} {person.city},{" "}
                      {person.country}
                    </p>
                  </Link>
                  {!person.isSelf && (
                    <button
                      onClick={() => toggleFollow(person.id)}
                      disabled={followLoading === person.id}
                      className={cn(
                        "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition",
                        person.isFollowing
                          ? "bg-white/10 text-slate-300 hover:bg-white/15"
                          : "bg-rose-500 text-white hover:bg-rose-400"
                      )}
                    >
                      {person.isFollowing ? "Following" : "Follow"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
