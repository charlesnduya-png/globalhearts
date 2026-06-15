"use client";

import { useMediaDimensions } from "@/hooks/useMediaDimensions";
import { SmartMedia } from "./SmartMedia";
import { cn } from "@/lib/utils";

type AdaptiveMediaFrameProps = {
  src: string;
  alt: string;
  mediaType?: "image" | "video" | null;
  className?: string;
  sizes?: string;
  maxHeight?: number;
  rounded?: boolean;
};

export function AdaptiveMediaFrame({
  src,
  alt,
  mediaType,
  className,
  sizes = "(max-width: 640px) 100vw, 600px",
  maxHeight = 560,
  rounded = false,
}: AdaptiveMediaFrameProps) {
  const dimensions = useMediaDimensions(src, mediaType);
  const isPortrait = dimensions ? dimensions.height > dimensions.width : false;

  const aspectRatio = dimensions
    ? `${dimensions.width} / ${dimensions.height}`
    : "16 / 9";

  return (
    <div
      className={cn(
        "relative mx-auto w-full overflow-hidden bg-black/30",
        rounded && "rounded-xl",
        !dimensions && "min-h-[180px]",
        className
      )}
      style={{
        aspectRatio,
        maxHeight: isPortrait ? maxHeight : undefined,
      }}
    >
      <SmartMedia
        src={src}
        alt={alt}
        mediaType={mediaType}
        fill
        fit="contain"
        sizes={sizes}
      />
    </div>
  );
}
