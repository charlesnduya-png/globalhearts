"use client";

import { useState, useEffect, useCallback } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { SmartMedia } from "@/components/ui/SmartMedia";
import type { HighlightData } from "./ProfileHighlights";

const SLIDE_DURATION_MS = 5000;

export function HighlightViewer({
  highlight,
  onClose,
}: {
  highlight: HighlightData;
  onClose: () => void;
}) {
  const [itemIndex, setItemIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const item = highlight.items[itemIndex];

  const goNext = useCallback(() => {
    if (itemIndex < highlight.items.length - 1) {
      setItemIndex((i) => i + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [highlight.items.length, itemIndex, onClose]);

  const goPrev = useCallback(() => {
    if (itemIndex > 0) {
      setItemIndex((i) => i - 1);
      setProgress(0);
    }
  }, [itemIndex]);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          goNext();
          return 0;
        }
        return p + 100 / (SLIDE_DURATION_MS / 50);
      });
    }, 50);
    return () => clearInterval(interval);
  }, [goNext, itemIndex]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black">
      <div className="absolute left-0 right-0 top-0 z-10 flex gap-1 p-3 pt-4">
        {highlight.items.map((_, i) => (
          <div key={i} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
            <div
              className="h-full bg-white transition-all duration-100"
              style={{
                width:
                  i < itemIndex ? "100%" : i === itemIndex ? `${progress}%` : "0%",
              }}
            />
          </div>
        ))}
      </div>

      <div className="absolute left-0 right-0 top-10 z-10 flex items-center justify-between px-4">
        <span className="text-sm font-semibold text-white">{highlight.title}</span>
        <button
          onClick={onClose}
          className="rounded-full p-2 text-white/80 hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex h-full items-center justify-center bg-black">
        <SmartMedia
          src={item.imageUrl}
          alt={highlight.title}
          fill
          fit="contain"
          sizes="100vw"
        />
        {item.caption && (
          <div className="absolute bottom-20 left-0 right-0 px-6 text-center">
            <p className="text-sm text-white drop-shadow-lg">{item.caption}</p>
          </div>
        )}
      </div>

      <button
        className="absolute left-0 top-0 h-full w-1/3"
        onClick={goPrev}
        aria-label="Previous"
      />
      <button
        className="absolute right-0 top-0 h-full w-1/3"
        onClick={goNext}
        aria-label="Next"
      />

      <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-8">
        <button onClick={goPrev} className="text-white/60 hover:text-white">
          <ChevronLeft className="h-8 w-8" />
        </button>
        <button onClick={goNext} className="text-white/60 hover:text-white">
          <ChevronRight className="h-8 w-8" />
        </button>
      </div>
    </div>
  );
}
