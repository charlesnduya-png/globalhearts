"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageIcon, Globe } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { PostData } from "./PostCard";

const STOCK_IMAGES = [
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&h=450&fit=crop",
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=450&fit=crop",
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&h=450&fit=crop",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&h=450&fit=crop",
];

type CreatePostProps = {
  userPhoto?: string;
  onCreated: (post: PostData) => void;
};

export function CreatePost({ userPhoto, onCreated }: CreatePostProps) {
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [showImages, setShowImages] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() || loading) return;
    setLoading(true);

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim(), imageUrl }),
      });
      const data = await res.json();
      if (res.ok) {
        onCreated(data.post);
        setContent("");
        setImageUrl(null);
        setShowImages(false);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass rounded-2xl p-4">
      <div className="flex gap-3">
        {userPhoto && (
          <div className="relative h-10 w-10 shrink-0">
            <Image
              src={userPhoto}
              alt="You"
              fill
              className="rounded-full object-cover"
              sizes="40px"
            />
          </div>
        )}
        <textarea
          className="input-field min-h-[80px] flex-1 resize-none text-sm"
          placeholder="Share something with the world..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={2000}
        />
      </div>

      {imageUrl && (
        <div className="relative mt-3 aspect-video overflow-hidden rounded-xl">
          <Image src={imageUrl} alt="Selected" fill className="object-cover" sizes="600px" />
          <button
            type="button"
            onClick={() => setImageUrl(null)}
            className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-1 text-xs text-white"
          >
            Remove
          </button>
        </div>
      )}

      {showImages && (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {STOCK_IMAGES.map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => {
                setImageUrl(url);
                setShowImages(false);
              }}
              className="relative aspect-video overflow-hidden rounded-lg border border-white/10 hover:border-rose-500/50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowImages(!showImages)}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <ImageIcon className="h-4 w-4" />
            Photo
          </button>
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Globe className="h-3.5 w-3.5" />
            Visible worldwide
          </span>
        </div>
        <Button type="submit" loading={loading} disabled={!content.trim()} className="text-sm">
          Post
        </Button>
      </div>
    </form>
  );
}
