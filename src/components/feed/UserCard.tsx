"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Users, MessageCircle } from "lucide-react";
import { authFetch } from "@/lib/api";
import { countryFlag } from "@/lib/social";
import { cn } from "@/lib/utils";
import { OnlineStatusBadge } from "@/components/presence/OnlineStatusBadge";

export type UserCardData = {
  id: string;
  name: string;
  age: number;
  bio: string;
  city: string;
  country: string;
  countryCode: string;
  photoUrl: string;
  interests: string[];
  followerCount: number;
  isFollowing: boolean;
  isOnline?: boolean;
};

export function UserCard({
  user,
  onFollow,
}: {
  user: UserCardData;
  onFollow: (userId: string, following: boolean, count: number) => void;
}) {
  const [following, setFollowing] = useState(user.isFollowing);
  const [followerCount, setFollowerCount] = useState(user.followerCount);
  const [loading, setLoading] = useState(false);
  const [msgLoading, setMsgLoading] = useState(false);
  const router = useRouter();

  async function startMessage(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setMsgLoading(true);
    try {
      const res = await authFetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      const data = await res.json();
      if (res.ok) router.push(`/app/messages/dm/${data.conversationId}`);
    } finally {
      setMsgLoading(false);
    }
  }

  async function toggleFollow() {
    setLoading(true);
    try {
      const res = await authFetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setFollowing(data.following);
        setFollowerCount(data.followerCount);
        onFollow(user.id, data.following, data.followerCount);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass card-hover overflow-hidden rounded-2xl">
      <Link href={`/app/users/${user.id}`}>
        <div className="relative h-40">
          <Image
            src={user.photoUrl}
            alt={user.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 50vw, 250px"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-white">
                {user.name}, {user.age}
              </h3>
              <OnlineStatusBadge online={user.isOnline} />
            </div>
            <p className="flex items-center gap-1 text-xs text-slate-300">
              {countryFlag(user.countryCode)} {user.city}, {user.country}
            </p>
          </div>
        </div>
      </Link>
      <div className="p-3">
        {user.bio && (
          <p className="mb-3 line-clamp-2 text-xs text-slate-400">{user.bio}</p>
        )}
        <div className="mb-3 flex flex-wrap gap-1">
          {user.interests.slice(0, 3).map((i) => (
            <span
              key={i}
              className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300"
            >
              {i}
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Users className="h-3.5 w-3.5" />
            {followerCount}
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={startMessage}
              disabled={msgLoading}
              className="flex items-center gap-1 rounded-full bg-violet-500/20 px-3 py-1.5 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/30"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Text
            </button>
            <button
              onClick={toggleFollow}
              disabled={loading}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition",
                following
                  ? "bg-white/10 text-slate-300 hover:bg-white/15"
                  : "bg-rose-500 text-white hover:bg-rose-400"
              )}
            >
              {following ? "Following" : "Follow"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
