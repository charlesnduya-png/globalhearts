"use client";

import { useEffect, useState } from "react";

function isVideo(src: string, mediaType?: string | null) {
  if (mediaType === "video") return true;
  if (mediaType === "image") return false;
  return /\.(mp4|webm|mov)(\?|$)/i.test(src) || src.includes("video/");
}

export type MediaDimensions = {
  width: number;
  height: number;
};

export function useMediaDimensions(
  src: string | null | undefined,
  mediaType?: string | null
) {
  const [dimensions, setDimensions] = useState<MediaDimensions | null>(null);

  useEffect(() => {
    if (!src) {
      setDimensions(null);
      return;
    }

    let cancelled = false;

    if (isVideo(src, mediaType)) {
      const video = document.createElement("video");
      video.preload = "metadata";
      const onMeta = () => {
        if (!cancelled && video.videoWidth > 0 && video.videoHeight > 0) {
          setDimensions({ width: video.videoWidth, height: video.videoHeight });
        }
      };
      video.addEventListener("loadedmetadata", onMeta);
      video.src = src;
      return () => {
        cancelled = true;
        video.removeEventListener("loadedmetadata", onMeta);
        video.src = "";
      };
    }

    const img = new window.Image();
    img.onload = () => {
      if (!cancelled && img.naturalWidth > 0 && img.naturalHeight > 0) {
        setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      }
    };
    img.src = src;

    return () => {
      cancelled = true;
      img.onload = null;
    };
  }, [src, mediaType]);

  return dimensions;
}
