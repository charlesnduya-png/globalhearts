"use client";

import { useEffect, useRef, useState } from "react";
import { Music, Play, Pause } from "lucide-react";

type PostMusicBarProps = {
  musicUrl: string;
  musicTitle?: string | null;
  musicArtist?: string | null;
};

export function PostMusicBar({ musicUrl, musicTitle, musicArtist }: PostMusicBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  function toggle() {
    if (!audioRef.current) {
      const audio = new Audio(musicUrl);
      audio.loop = true;
      audio.volume = 0.8;
      audioRef.current = audio;
      audio.onended = () => setPlaying(false);
    }

    const audio = audioRef.current;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().then(() => setPlaying(true)).catch(() => {});
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex w-full items-center gap-2 border-t border-white/5 bg-violet-500/10 px-4 py-2.5 text-left transition hover:bg-violet-500/15"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-500/30 text-violet-200">
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">
          {musicTitle || "Music"}
        </p>
        <p className="truncate text-xs text-slate-400">{musicArtist || "Tap to play"}</p>
      </div>
      <Music className="h-4 w-4 shrink-0 text-violet-400" />
    </button>
  );
}
