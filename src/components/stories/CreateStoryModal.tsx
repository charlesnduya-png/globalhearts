"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { ImageUpload } from "@/components/upload/ImageUpload";
import { MusicPicker } from "@/components/music/MusicPicker";
import { Button } from "@/components/ui/Button";
import { authFetch } from "@/lib/api";
import type { SelectedMusic } from "@/lib/music-tracks";

export function CreateStoryModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [music, setMusic] = useState<SelectedMusic | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!imageUrl || loading) return;

    setLoading(true);
    setError("");

    try {
      const res = await authFetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl,
          caption: caption.trim(),
          musicUrl: music?.url ?? null,
          musicTitle: music?.title ?? null,
          musicArtist: music?.artist ?? null,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to post story");
        return;
      }

      onCreated();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="glass-strong w-full max-w-sm rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Add Story</h2>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-xs text-slate-400">
          Stories disappear after 24 hours · Visible worldwide
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <ImageUpload
            value={imageUrl}
            onChange={(result) => setImageUrl(result?.url ?? null)}
            label="Add photo or video"
            kind="story"
            aspect="auto"
          />

          <MusicPicker value={music} onChange={setMusic} label="Add music to story" />

          <input
            className="input-field text-sm"
            placeholder="Add a caption (optional)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={200}
          />

          {error && <p className="text-sm text-red-400">{error}</p>}

          <Button
            type="submit"
            loading={loading}
            disabled={!imageUrl}
            className="w-full"
          >
            Share Story
          </Button>
        </form>
      </div>
    </div>
  );
}
