"use client";

import { useState, useRef } from "react";
import { Globe } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ImageUpload } from "@/components/upload/ImageUpload";
import { MusicPicker } from "@/components/music/MusicPicker";
import { SmartImage } from "@/components/ui/SmartImage";
import { authFetch } from "@/lib/api";
import type { SelectedMusic } from "@/lib/music-tracks";
import type { PostData } from "./PostCard";

type CreatePostProps = {
  userPhoto?: string;
  onCreated: (post: PostData) => void;
};

export function CreatePost({ userPhoto, onCreated }: CreatePostProps) {
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [music, setMusic] = useState<SelectedMusic | null>(null);
  const [loading, setLoading] = useState(false);
  const uploadKey = useRef(0);

  function handleMediaChange(
    result: { url: string; category: "image" | "video" } | null
  ) {
    setImageUrl(result?.url ?? null);
    setMediaType(result?.category ?? null);
    if (!result) setMusic(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if ((!content.trim() && !imageUrl) || loading) return;
    setLoading(true);

    try {
      const res = await authFetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          imageUrl,
          mediaType,
          musicUrl: imageUrl && music ? music.url : null,
          musicTitle: imageUrl && music ? music.title : null,
          musicArtist: imageUrl && music ? music.artist : null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onCreated(data.post);
        setContent("");
        setImageUrl(null);
        setMediaType(null);
        setMusic(null);
        uploadKey.current += 1;
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass rounded-2xl p-4">
      <div className="flex gap-3">
        {userPhoto && (
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full">
            <SmartImage
              src={userPhoto}
              alt="You"
              fill
              className="object-cover"
              sizes="40px"
            />
          </div>
        )}
        <textarea
          className="input-field min-h-[72px] flex-1 resize-none border-0 bg-transparent px-0 py-1 text-sm focus:ring-0"
          placeholder="What's on your mind?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={5000}
        />
      </div>

      {imageUrl && (
        <>
          <ImageUpload
            key={`preview-${uploadKey.current}`}
            value={imageUrl}
            mediaType={mediaType}
            onChange={handleMediaChange}
            kind="post"
            variant="compact"
            compactPart="preview"
            className="mt-2"
          />
          <div className="mt-2">
            <MusicPicker
              value={music}
              onChange={setMusic}
              label="Add music to photo"
            />
          </div>
        </>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2">
        <ImageUpload
          key={`trigger-${uploadKey.current}`}
          value={imageUrl}
          mediaType={mediaType}
          onChange={handleMediaChange}
          label="Photo/Video"
          kind="post"
          variant="compact"
          compactPart="trigger"
        />
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1 text-xs text-slate-500 sm:flex">
            <Globe className="h-3.5 w-3.5" />
            Worldwide
          </span>
          <Button
            type="submit"
            loading={loading}
            disabled={!content.trim() && !imageUrl}
            className="text-sm"
          >
            Post
          </Button>
        </div>
      </div>
    </form>
  );
}
