"use client";

import { useEffect, useRef } from "react";
import { Music } from "lucide-react";

type StoryMusicPlayerProps = {
  musicUrl?: string | null;
  musicTitle?: string | null;
  musicArtist?: string | null;
  active?: boolean;
};

export function StoryMusicPlayer({
  musicUrl,
  musicTitle,
  musicArtist,
  active = true,
}: StoryMusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!musicUrl || !active) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      return;
    }

    const audio = new Audio(musicUrl);
    audio.loop = true;
    audio.volume = 0.85;
    audioRef.current = audio;
    audio.play().catch(() => {});

    return () => {
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, [musicUrl, active]);

  if (!musicUrl) return null;

  return (
    <div className="absolute bottom-24 left-4 right-4 z-10 flex justify-center">
      <div className="flex max-w-full items-center gap-2 rounded-full bg-black/55 px-4 py-2 backdrop-blur-sm">
        <Music className="h-4 w-4 shrink-0 animate-pulse text-violet-300" />
        <span className="truncate text-xs font-medium text-white">
          {musicTitle || "Music"}
          {musicArtist ? ` · ${musicArtist}` : ""}
        </span>
      </div>
    </div>
  );
}
