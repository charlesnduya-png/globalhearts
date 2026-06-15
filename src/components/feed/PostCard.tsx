"use client";

import { useState } from "react";
import Link from "next/link";
import { SmartImage } from "@/components/ui/SmartImage";
import { AdaptiveMediaFrame } from "@/components/ui/AdaptiveMediaFrame";
import { PostMusicBar } from "@/components/music/PostMusicBar";
import {
  Heart,
  MessageCircle,
  MapPin,
  Send,
  UserPlus,
  UserCheck,
  Trash2,
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { countryFlag, timeAgo } from "@/lib/social";
import { cn } from "@/lib/utils";

export type PostData = {
  id: string;
  content: string;
  imageUrl: string | null;
  mediaType?: "image" | "video" | null;
  musicUrl?: string | null;
  musicTitle?: string | null;
  musicArtist?: string | null;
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
  onDelete,
}: {
  post: PostData;
  onUpdate?: (post: PostData) => void;
  onDelete?: (postId: string) => void;
}) {
  const [showComments, setShowComments] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [comments, setComments] = useState(post.comments || []);
  const [commentCount, setCommentCount] = useState(post.commentCount);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(
    (post.comments?.length ?? 0) > 0
  );
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [following, setFollowing] = useState(post.isFollowingAuthor ?? false);
  const [followLoading, setFollowLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function deletePost() {
    if (
      !post.isOwnPost ||
      deleting ||
      !confirm("Delete this post? This cannot be undone.")
    ) {
      return;
    }

    setDeleting(true);
    try {
      const res = await authFetch(`/api/posts/${post.id}`, { method: "DELETE" });
      if (res.ok) {
        onDelete?.(post.id);
      }
    } finally {
      setDeleting(false);
    }
  }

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
    const res = await authFetch(`/api/posts/${post.id}/like`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setIsLiked(data.liked);
      setLikeCount(data.likeCount);
      onUpdate?.({ ...post, isLiked: data.liked, likeCount: data.likeCount });
    }
  }

  async function loadComments() {
    if (commentsLoaded || commentsLoading) return;
    setCommentsLoading(true);
    try {
      const res = await authFetch(`/api/posts/${post.id}/comments`);
      const data = await res.json();
      if (res.ok) {
        setComments(data.comments || []);
        setCommentsLoaded(true);
      }
    } finally {
      setCommentsLoading(false);
    }
  }

  async function toggleComments() {
    const next = !showComments;
    setShowComments(next);
    if (next) await loadComments();
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim() || loading) return;
    setLoading(true);
    try {
      const res = await authFetch(`/api/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setComments((prev) => [...prev, data.comment]);
        setCommentCount((c) => c + 1);
        setCommentsLoaded(true);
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
          <SmartImage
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
        {post.isOwnPost ? (
          <button
            onClick={deletePost}
            disabled={deleting}
            title="Delete post"
            className="flex items-center gap-1 rounded-full bg-red-500/10 px-3 py-1 text-xs font-medium text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting ? "Deleting..." : "Delete"}
          </button>
        ) : (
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
        <AdaptiveMediaFrame
          src={post.imageUrl}
          alt="Post media"
          mediaType={post.mediaType}
          sizes="(max-width: 640px) 100vw, 600px"
        />
      )}

      {post.imageUrl && post.musicUrl && (
        <PostMusicBar
          musicUrl={post.musicUrl}
          musicTitle={post.musicTitle}
          musicArtist={post.musicArtist}
        />
      )}

      {commentCount > 0 && !showComments && (
        <button
          type="button"
          onClick={toggleComments}
          className="px-4 pb-2 text-left text-sm text-slate-500 transition hover:text-violet-300"
        >
          View {commentCount === 1 ? "1 comment" : `all ${commentCount} comments`}
        </button>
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
          onClick={toggleComments}
          className={cn(
            "flex items-center gap-1.5 text-sm transition",
            showComments ? "text-violet-400" : "text-slate-400 hover:text-violet-400"
          )}
        >
          <MessageCircle className="h-5 w-5" />
          {commentCount > 0 && commentCount}
        </button>
      </div>

      {showComments && (
        <div className="border-t border-white/5 px-4 py-3">
          {commentsLoading ? (
            <div className="mb-3 flex justify-center py-4">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
            </div>
          ) : comments.length > 0 ? (
            <div className="mb-3 space-y-2">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2">
                  <Link href={`/app/users/${c.author.id}`} className="relative h-7 w-7 shrink-0">
                    <SmartImage
                      src={c.author.photoUrl}
                      alt={c.author.name}
                      fill
                      className="rounded-full object-cover"
                      sizes="28px"
                    />
                  </Link>
                  <div className="min-w-0 flex-1 rounded-xl bg-white/5 px-3 py-2">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <Link
                        href={`/app/users/${c.author.id}`}
                        className="text-xs font-semibold text-rose-300 hover:text-rose-200"
                      >
                        {c.author.name}
                      </Link>
                      <span className="text-[10px] text-slate-500">{timeAgo(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-300">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mb-3 text-center text-sm text-slate-500">No comments yet</p>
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
