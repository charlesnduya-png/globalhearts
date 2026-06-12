"use client";

import { useEffect, useState, useCallback } from "react";
import { Globe, Users, RefreshCw } from "lucide-react";
import { CreatePost } from "@/components/feed/CreatePost";
import { PostCard, type PostData } from "@/components/feed/PostCard";
import { cn } from "@/lib/utils";

export default function FeedPage() {
  const [posts, setPosts] = useState<PostData[]>([]);
  const [filter, setFilter] = useState<"global" | "following">("global");
  const [loading, setLoading] = useState(true);
  const [userPhoto, setUserPhoto] = useState<string>();

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/feed?filter=${filter}`);
      const data = await res.json();
      if (res.ok) setPosts(data.posts);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadFeed();
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => setUserPhoto(d.profile?.photoUrl));
  }, [loadFeed]);

  function handlePostCreated(post: PostData) {
    setPosts((prev) => [post, ...prev]);
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">World Feed</h1>
        <p className="text-sm text-slate-400">
          See what people are sharing across the globe
        </p>
      </div>

      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setFilter("global")}
          className={cn(
            "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition",
            filter === "global"
              ? "bg-rose-500/20 text-rose-300"
              : "bg-white/5 text-slate-400 hover:text-white"
          )}
        >
          <Globe className="h-4 w-4" />
          Global
        </button>
        <button
          onClick={() => setFilter("following")}
          className={cn(
            "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition",
            filter === "following"
              ? "bg-violet-500/20 text-violet-300"
              : "bg-white/5 text-slate-400 hover:text-white"
          )}
        >
          <Users className="h-4 w-4" />
          Following
        </button>
      </div>

      <div className="mb-6">
        <CreatePost userPhoto={userPhoto} onCreated={handlePostCreated} />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-rose-400" />
        </div>
      ) : posts.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center">
          <Globe className="mx-auto mb-4 h-12 w-12 text-slate-600" />
          <h2 className="mb-2 text-lg font-semibold text-white">No posts yet</h2>
          <p className="text-sm text-slate-400">
            {filter === "following"
              ? "Follow people in Explore to see their posts here."
              : "Be the first to share something with the world!"}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
