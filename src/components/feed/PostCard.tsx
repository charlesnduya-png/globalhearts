"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, MessageCircle, MapPin, Send, UserPlus, UserCheck } from "lucide-react";
import { countryFlag, timeAgo } from "@/lib/social";
import { cn } from "@/lib/utils";

export type PostData = {
  id: string;
  content: string;
  imageUrl: string | null;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  author: {
    id: string;
    name: string;
    photoUrl: string;
    city: string;
    country: string;
    countryCode: string;
  };
  comments?: {
    id: string;
    content: string;
    createdAt: string;
    author: { id: string; name: string; photoUrl: string };
  }[];
  isFollowingAuthor?: boolean;
  isOwnPost?: boolean;
};

export function PostCard({
  post,
  onUpdate,
}: {
  post: PostData;
  onUpdate?: (post: PostData) => void;
}) {
  const [showComments, setShowComments] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [comments, setComments] = useState(post.comments || []);
  const [commentCount, setCommentCount] = useState(post.commentCount);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [following, setFollowing] = useState(post.isFollowingAuthor ?? false);
  const [followLoading, setFollowLoading] = useState(false);

  async function toggleFollow() {
    setFollowLoading(true);
    try {
      const res = await fetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: post.author.id }),
      });
      const data = await res.json();
      if (res.ok) setFollowing(data.following);
    } finally {
      setFollowLoading(false);
    }
  }

  async function toggleLike() {
    const res = await fetch(`/api/posts/${post.id}/like`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setIsLiked(data.liked);
      setLikeCount(data.likeCount);
      onUpdate?.({ ...post, isLiked: data.liked, likeCount: data.likeCount });
    }
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setComments((prev) => [...prev, data.comment]);
        setCommentCount((c) => c + 1);
        setNewComment("");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <article className="glass overflow-hidden rounded-2xl">
      <div className="flex items-center gap-3 p-4">
        <Link href={`/app/users/${post.author.id}`} className="relative h-11 w-11 shrink-0">
          <Image
            src={post.author.photoUrl}
            alt={post.author.name}
            fill
            className="rounded-full object-cover ring-2 ring-rose-500/20"
            sizes="44px"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/app/users/${post.author.id}`}
            className="font-semibold text-white hover:text-rose-300"
          >
            {post.author.name}
          </Link>
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <span>{countryFlag(post.author.countryCode)}</span>
            <MapPin className="h-3 w-3" />
            {post.author.city}, {post.author.country}
            <span>·</span>
            {timeAgo(post.createdAt)}
          </p>
        </div>
        {!post.isOwnPost && (
          <button
            onClick={toggleFollow}
            disabled={followLoading}
            className={cn(
              "flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition",
              following
                ? "bg-white/10 text-slate-400"
                : "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
            )}
          >
            {following ? (
              <>
                <UserCheck className="h-3.5 w-3.5" />
                Following
              </>
            ) : (
              <>
                <UserPlus className="h-3.5 w-3.5" />
                Follow
              </>
            )}
          </button>
        )}
      </div>

      <div className="px-4 pb-3">
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
          {post.content}
        </p>
      </div>

      {post.imageUrl && (
        <div className="relative aspect-video w-full">
          <Image
            src={post.imageUrl}
            alt="Post image"
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 600px"
          />
        </div>
      )}

      <div className="flex items-center gap-6 border-t border-white/5 px-4 py-3">
        <button
          onClick={toggleLike}
          className={cn(
            "flex items-center gap-1.5 text-sm transition",
            isLiked ? "text-rose-400" : "text-slate-400 hover:text-rose-400"
          )}
        >
          <Heart className={cn("h-5 w-5", isLiked && "fill-rose-400")} />
          {likeCount > 0 && likeCount}
        </button>
        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-violet-400"
        >
          <MessageCircle className="h-5 w-5" />
          {commentCount > 0 && commentCount}
        </button>
      </div>

      {showComments && (
        <div className="border-t border-white/5 px-4 py-3">
          {comments.length > 0 && (
            <div className="mb-3 space-y-2">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2">
                  <div className="relative h-7 w-7 shrink-0">
                    <Image
                      src={c.author.photoUrl}
                      alt={c.author.name}
                      fill
                      className="rounded-full object-cover"
                      sizes="28px"
                    />
                  </div>
                  <div className="min-w-0 flex-1 rounded-xl bg-white/5 px-3 py-2">
                    <span className="text-xs font-semibold text-rose-300">
                      {c.author.name}
                    </span>
                    <p className="text-sm text-slate-300">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <form onSubmit={submitComment} className="flex gap-2">
            <input
              className="input-field flex-1 py-2 text-sm"
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              maxLength={500}
            />
            <button
              type="submit"
              disabled={!newComment.trim() || loading}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-500 text-white transition hover:bg-rose-400 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
