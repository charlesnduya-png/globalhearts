"use client";

import { useRef, useState } from "react";
import { Music, Upload, X, Play, Pause } from "lucide-react";
import { MUSIC_TRACKS, type SelectedMusic } from "@/lib/music-tracks";
import { authFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

type MusicPickerProps = {
  value: SelectedMusic | null;
  onChange: (music: SelectedMusic | null) => void;
  label?: string;
};

export function MusicPicker({ value, onChange, label = "Add music" }: MusicPickerProps) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const previewRef = useRef<HTMLAudioElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function stopPreview() {
    if (previewRef.current) {
      previewRef.current.pause();
      previewRef.current = null;
    }
    setPreviewId(null);
  }

  function togglePreview(trackId: string, url: string) {
    if (previewId === trackId) {
      stopPreview();
      return;
    }
    stopPreview();
    const audio = new Audio(url);
    previewRef.current = audio;
    setPreviewId(trackId);
    audio.play().catch(() => setPreviewId(null));
    audio.onended = () => setPreviewId(null);
  }

  function selectTrack(track: (typeof MUSIC_TRACKS)[number]) {
    stopPreview();
    onChange({ url: track.url, title: track.title, artist: track.artist });
    setOpen(false);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    stopPreview();

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "music");

      const res = await authFetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }

      const name = file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ");
      onChange({
        url: data.url,
        title: name.slice(0, 60) || "My track",
        artist: "You",
      });
      setOpen(false);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      {value ? (
        <div className="flex items-center gap-2 rounded-xl bg-violet-500/15 px-3 py-2">
          <Music className="h-4 w-4 shrink-0 text-violet-300" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{value.title}</p>
            <p className="truncate text-xs text-slate-400">{value.artist}</p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Remove music"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/5 px-3 py-2.5 text-sm text-slate-300 transition hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-violet-200"
        >
          <Music className="h-4 w-4" />
          {label}
        </button>
      )}

      {open && !value && (
        <div className="rounded-xl border border-white/10 bg-slate-950/90 p-3">
          <p className="mb-2 text-xs font-medium text-slate-400">Pick a song</p>
          <div className="mb-3 max-h-40 space-y-1 overflow-y-auto">
            {MUSIC_TRACKS.map((track) => (
              <div
                key={track.id}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 transition hover:bg-white/10"
              >
                <button
                  type="button"
                  onClick={() => togglePreview(track.id, track.url)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white"
                >
                  {previewId === track.id ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => selectTrack(track)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm text-white">{track.title}</p>
                  <p className="text-xs text-slate-500">
                    {track.artist} · {track.mood}
                  </p>
                </button>
              </div>
            ))}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={handleUpload}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-lg py-2 text-sm",
              "bg-white/10 text-slate-200 hover:bg-white/15 disabled:opacity-50"
            )}
          >
            <Upload className="h-4 w-4" />
            {uploading ? "Uploading..." : "Upload your own audio"}
          </button>

          {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
        </div>
      )}
    </div>
  );
}
