"use client";

import { useRef, useState } from "react";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";
import { AdaptiveMediaFrame } from "@/components/ui/AdaptiveMediaFrame";
import { SmartMedia } from "@/components/ui/SmartMedia";
import { authFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

export type UploadResult = {
  url: string;
  category: "image" | "video";
};

type ImageUploadProps = {
  value?: string | null;
  mediaType?: "image" | "video" | null;
  onChange: (result: UploadResult | null) => void;
  label?: string;
  aspect?: "auto" | "square" | "video" | "story" | "avatar";
  kind?: "post" | "story" | "profile" | "general";
  variant?: "default" | "compact";
  /** compact only: preview strip, trigger button, or both */
  compactPart?: "full" | "preview" | "trigger";
  className?: string;
};

const ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,video/mp4,video/webm,video/quicktime";

export function ImageUpload({
  value,
  mediaType,
  onChange,
  label = "Upload photo or video",
  aspect = "auto",
  kind = "general",
  variant = "default",
  compactPart = "full",
  className,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [localCategory, setLocalCategory] = useState<"image" | "video" | null>(
    mediaType || null
  );

  const aspectClass = {
    auto: "",
    square: "aspect-square",
    video: "aspect-video",
    story: "aspect-[9/16] max-h-80",
    avatar: "aspect-square max-w-32 mx-auto",
  }[aspect];

  const useAdaptivePreview = aspect === "auto";

  const compactLabel =
    label === "Upload photo or video" ? "Photo/Video" : label;

  async function uploadFile(file: File): Promise<UploadResult> {
    const sessionRes = await authFetch("/api/auth/me");
    const sessionData = await sessionRes.json();
    if (!sessionData.user) {
      throw new Error("Please log out and log back in to upload files");
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", kind);

    const res = await authFetch("/api/upload", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401) {
        throw new Error("Session expired — please log out and log back in");
      }
      throw new Error(data.error || "Upload failed");
    }

    return {
      url: data.url,
      category: data.category || (file.type.startsWith("video/") ? "video" : "image"),
    };
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setUploading(true);

    try {
      const result = await uploadFile(file);
      setLocalCategory(result.category);
      onChange(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function clear() {
    setLocalCategory(null);
    onChange(null);
  }

  const displayType = mediaType || localCategory;

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPT}
      className="hidden"
      onChange={handleFile}
    />
  );

  if (variant === "compact") {
    const showPreview =
      value && (compactPart === "full" || compactPart === "preview");
    const showTrigger =
      !value && (compactPart === "full" || compactPart === "trigger");

    if (compactPart === "preview" && !value) return null;
    if (compactPart === "trigger" && value) return null;

    return (
      <div className={className}>
        {fileInput}

        {showPreview && value && (
          <div className="relative">
            {useAdaptivePreview ? (
              <AdaptiveMediaFrame
                src={value}
                alt="Upload preview"
                mediaType={displayType}
                maxHeight={kind === "post" ? 280 : 200}
                rounded
                className="border border-white/10"
              />
            ) : (
              <div className="relative overflow-hidden rounded-lg border border-white/10 bg-black/20">
                <div className={cn("relative w-full", aspectClass)}>
                  <SmartMedia
                    src={value}
                    alt="Upload preview"
                    mediaType={displayType}
                    fill
                    className="object-cover"
                    sizes="400px"
                  />
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={clear}
              className="absolute right-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black/90"
              aria-label="Remove"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {showTrigger && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-emerald-400 disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin text-rose-400" />
            ) : (
              <ImageIcon className="h-5 w-5 text-emerald-400" />
            )}
            <span>{uploading ? "Uploading..." : compactLabel}</span>
          </button>
        )}

        {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className={className}>
      {fileInput}

      {value ? (
        useAdaptivePreview ? (
          <div className="relative">
            <AdaptiveMediaFrame
              src={value}
              alt="Uploaded"
              mediaType={displayType}
              maxHeight={kind === "story" ? 400 : 360}
              rounded
            />
            <button
              type="button"
              onClick={clear}
              className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className={cn("relative overflow-hidden rounded-xl", aspectClass)}>
            <SmartMedia
              src={value}
              alt="Uploaded"
              mediaType={displayType}
              fill
              className="object-cover"
              sizes="400px"
            />
            <button
              type="button"
              onClick={clear}
              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-3 transition hover:border-rose-500/40 hover:bg-white/10",
            aspect === "avatar" && "max-w-xs mx-auto py-4",
            aspect === "story" && aspectClass
          )}
        >
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-rose-400" />
          ) : (
            <Upload className="h-5 w-5 text-slate-400" />
          )}
          <span className="text-sm text-slate-400">
            {uploading ? "Uploading..." : label}
          </span>
        </button>
      )}

      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
  );
}
