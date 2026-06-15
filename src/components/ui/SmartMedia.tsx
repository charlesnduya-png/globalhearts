"use client";

import { SmartImage } from "./SmartImage";
import { cn } from "@/lib/utils";

type SmartMediaProps = {
  src: string;
  alt: string;
  mediaType?: "image" | "video" | null;
  fill?: boolean;
  fit?: "cover" | "contain";
  className?: string;
  sizes?: string;
};

function isVideoUrl(url: string, mediaType?: string | null) {
  if (mediaType === "video") return true;
  if (mediaType === "image") return false;
  return /\.(mp4|webm|mov)(\?|$)/i.test(url) || url.includes("video/");
}

export function SmartMedia({
  src,
  alt,
  mediaType,
  fill,
  fit = "cover",
  className,
  sizes,
}: SmartMediaProps) {
  const fitClass = fit === "contain" ? "object-contain" : "object-cover";

  if (isVideoUrl(src, mediaType)) {
    return (
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        className={cn(fill ? "h-full w-full" : "w-full", fitClass, className)}
      >
        {alt}
      </video>
    );
  }

  return (
    <SmartImage
      src={src}
      alt={alt}
      fill={fill}
      className={cn(fitClass, className)}
      sizes={sizes}
    />
  );
}
