"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Languages,
  ArrowLeft,
  MessageCircle,
  Phone,
  Video,
  Heart,
} from "lucide-react";
import { RequestDateModal } from "@/components/dates/RequestDateModal";
import { startVoiceCall, startVideoCall } from "@/components/voice/VoiceCallManager";
import { PostCard, type PostData } from "@/components/feed/PostCard";
import { ProfileHighlights } from "@/components/highlights/ProfileHighlights";
import { ProfileFollowStats } from "@/components/profile/ProfileFollowStats";
import { AvatarWithStatus } from "@/components/presence/AvatarWithStatus";
import { OnlineStatusBadge } from "@/components/presence/OnlineStatusBadge";
import { authFetch } from "@/lib/api";
import { LIVE_REFRESH_MS } from "@/lib/live-refresh";
import { useLivePoll } from "@/hooks/useLivePoll";
import { countryFlag } from "@/lib/social";
import { cn } from "@/lib/utils";

type UserProfile = {
  id: string;
  name: string;
  age: number;
  bio: string;
  city: string;
  country: string;
  countryCode: string;
  photoUrl: string;
  interests: string[];
  languages: string[];
  followerCount: number;
  followingCount: number;
  postCount: number;
  isFollowing: boolean;
  isSelf: boolean;
  isOnline?: boolean;
};

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;
  const [user, setUser] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<PostData[]>([]);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [showDateRequest, setShowDateRequest] = useState(false);

  const loadUser = useCallback(() => {
    authFetch(`/api/users/${userId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setPosts(data.posts || []);
        }
      })
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    loadUser();
  }, [loadUser]);

  useLivePoll(loadUser, LIVE_REFRESH_MS);

  function handlePostDeleted(postId: string) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setUser((prev) =>
      prev ? { ...prev, postCount: Math.max(0, prev.postCount - 1) } : prev
    );
  }

  async function toggleFollow() {
    if (!user) return;
    setFollowLoading(true);
    try {
      const res = await authFetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setUser({
          ...user,
          isFollowing: data.following,
          followerCount: data.followerCount,
        });
      }
    } finally {
      setFollowLoading(false);
    }
  }

  async function startMessage() {
    if (!user) return;
    const res = await authFetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id }),
    });
    const data = await res.json();
    if (res.ok) {
      router.push(`/app/messages/dm/${data.conversationId}`);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center text-slate-400">
        <p>User not found</p>
        <Link href="/app/explore" className="btn-primary mt-4 inline-flex text-sm">
          Back to Explore
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <Link
        href="/app/explore"
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Link>

      <div className="glass overflow-hidden rounded-3xl">
        <div className="relative h-48">
          <Image
            src={user.photoUrl}
            alt={user.name}
            fill
            className="object-cover"
            sizes="600px"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
        </div>

        <div className="relative -mt-16 px-6 pb-6">
          <div className="mb-4 flex items-end justify-between">
            <AvatarWithStatus online={user.isOnline} className="h-24 w-24">
              <div className="relative h-24 w-24 overflow-hidden rounded-full ring-4 ring-slate-950">
                <Image
                  src={user.photoUrl}
                  alt={user.name}
                  fill
                  className="object-cover"
                  sizes="96px"
                />
              </div>
            </AvatarWithStatus>
            {!user.isSelf && (
              <div className="flex gap-2">
                <button
                  onClick={toggleFollow}
                  disabled={followLoading}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold transition",
                    user.isFollowing
                      ? "bg-white/10 text-slate-300 hover:bg-white/15"
                      : "bg-rose-500 text-white hover:bg-rose-400"
                  )}
                >
                  {user.isFollowing ? "Following" : "Follow"}
                </button>
              </div>
            )}
            {user.isSelf && (
              <Link href="/app/profile" className="btn-secondary text-sm">
                Edit Profile
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-white">
              {user.name}, {user.age}
            </h1>
            {!user.isSelf && <OnlineStatusBadge online={user.isOnline} />}
          </div>
          <p className="mt-1 flex items-center gap-1 text-sm text-slate-400">
            {countryFlag(user.countryCode)}
            <MapPin className="h-3.5 w-3.5" />
            {user.city}, {user.country}
          </p>

          <ProfileFollowStats
            userId={user.id}
            userName={user.name}
            postCount={user.postCount}
            followerCount={user.followerCount}
            followingCount={user.followingCount}
          />

          {user.bio && (
            <p className="mt-4 text-sm text-slate-300">{user.bio}</p>
          )}

          {user.languages.length > 0 && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
              <Languages className="h-3.5 w-3.5" />
              {user.languages.join(" · ")}
            </div>
          )}

          {user.interests.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {user.interests.map((i) => (
                <span
                  key={i}
                  className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs text-rose-300"
                >
                  {i}
                </span>
              ))}
            </div>
          )}

          <div className="mt-6">
            <ProfileHighlights userId={user.id} isSelf={user.isSelf} />
          </div>

          {!user.isSelf && (
            <div className="mt-6 space-y-3">
              <button
                onClick={() => setShowDateRequest(true)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-violet-600 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 transition hover:from-rose-400 hover:to-violet-500"
              >
                <Heart className="h-4 w-4 fill-white" />
                Request a Date
              </button>
              <div className="flex gap-2">
                <button
                  onClick={startMessage}
                  className="btn-primary flex flex-1 items-center justify-center gap-2 text-sm"
                >
                  <MessageCircle className="h-4 w-4" />
                  Message
                </button>
                <button
                  onClick={() =>
                    startVoiceCall(user.id, {
                      id: user.id,
                      name: user.name,
                      photoUrl: user.photoUrl,
                    })
                  }
                  className="btn-secondary flex flex-1 items-center justify-center gap-2 text-sm"
                  title="Voice call"
                >
                  <Phone className="h-4 w-4" />
                  Voice
                </button>
                <button
                  onClick={() =>
                    startVideoCall(user.id, {
                      id: user.id,
                      name: user.name,
                      photoUrl: user.photoUrl,
                    })
                  }
                  className="btn-secondary flex flex-1 items-center justify-center gap-2 text-sm"
                  title="Video call"
                >
                  <Video className="h-4 w-4" />
                  Video
                </button>
              </div>
            </div>
          )}

          {showDateRequest && (
            <RequestDateModal
              toUserId={user.id}
              toUserName={user.name}
              onClose={() => setShowDateRequest(false)}
              onSent={() => setShowDateRequest(false)}
            />
          )}
        </div>
      </div>

      <h2 className="mb-4 mt-8 text-lg font-semibold text-white">Posts</h2>
      {posts.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center text-sm text-slate-400">
          No posts yet
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onDelete={user?.isSelf ? handlePostDeleted : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
