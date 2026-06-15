"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { FollowListModal } from "./FollowListModal";

type ProfileFollowStatsProps = {
  userId: string;
  userName: string;
  postCount: number;
  followerCount: number;
  followingCount: number;
};

export function ProfileFollowStats({
  userId,
  userName,
  postCount,
  followerCount,
  followingCount,
}: ProfileFollowStatsProps) {
  const [listType, setListType] = useState<"followers" | "following" | null>(
    null
  );

  return (
    <>
      <div className="mt-4 flex gap-6 text-sm">
        <span>
          <strong className="text-white">{postCount}</strong>{" "}
          <span className="text-slate-500">posts</span>
        </span>
        <button
          type="button"
          onClick={() => setListType("followers")}
          className="flex items-center gap-1 transition hover:text-rose-300"
        >
          <Users className="h-3.5 w-3.5 text-slate-500" />
          <strong className="text-white">{followerCount}</strong>{" "}
          <span className="text-slate-500">followers</span>
        </button>
        <button
          type="button"
          onClick={() => setListType("following")}
          className="transition hover:text-rose-300"
        >
          <strong className="text-white">{followingCount}</strong>{" "}
          <span className="text-slate-500">following</span>
        </button>
      </div>

      {listType && (
        <FollowListModal
          userId={userId}
          userName={userName}
          type={listType}
          onClose={() => setListType(null)}
        />
      )}
    </>
  );
}
