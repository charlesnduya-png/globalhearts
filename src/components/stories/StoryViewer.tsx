"use client";

import { useState, useEffect, useCallback } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { SmartMedia } from "@/components/ui/SmartMedia";
import { StoryMusicPlayer } from "@/components/music/StoryMusicPlayer";
import type { StoryUser } from "./StoriesBar";

const STORY_DURATION_MS = 5000;

export function StoryViewer({
  users,
  startIndex,
  onClose,
}: {
  users: StoryUser[];
  startIndex: number;
  onClose: () => void;
}) {
  const [userIndex, setUserIndex] = useState(startIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const current = users[userIndex];
  const story = current?.stories[storyIndex];

  const goNext = useCallback(() => {
    if (!current) return;
    if (storyIndex < current.stories.length - 1) {
      setStoryIndex((i) => i + 1);
      setProgress(0);
    } else if (userIndex < users.length - 1) {
      setUserIndex((i) => i + 1);
      setStoryIndex(0);
      setProgress(0);
    } else {
      onClose();
    }
  }, [current, storyIndex, userIndex, users.length, onClose]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((i) => i - 1);
      setProgress(0);
    } else if (userIndex > 0) {
      const prevUser = users[userIndex - 1];
      setUserIndex((i) => i - 1);
      setStoryIndex(Math.max(0, prevUser.stories.length - 1));
      setProgress(0);
    }
  }, [storyIndex, userIndex, users]);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          goNext();
          return 0;
        }
        return p + 100 / (STORY_DURATION_MS / 50);
      });
    }, 50);
    return () => clearInterval(interval);
  }, [goNext, userIndex, storyIndex]);

  if (!current || !story) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black">
      <div className="absolute left-0 right-0 top-0 z-10 flex gap-1 p-3 pt-4">
        {current.stories.map((_, i) => (
          <div key={i} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
            <div
              className="h-full bg-white transition-all duration-100"
              style={{
                width:
                  i < storyIndex ? "100%" : i === storyIndex ? `${progress}%` : "0%",
              }}
            />
          </div>
        ))}
      </div>

      <div className="absolute left-0 right-0 top-10 z-10 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div className="relative h-8 w-8 overflow-hidden rounded-full">
            <SmartImage
              src={current.user.photoUrl}
              alt={current.user.name}
              fill
              className="object-cover"
              sizes="32px"
            />
          </div>
          <span className="text-sm font-semibold text-white">{current.user.name}</span>
        </div>
        <button
          onClick={onClose}
          className="rounded-full p-2 text-white/80 hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex h-full items-center justify-center bg-black">
        <SmartMedia
          src={story.imageUrl}
          alt="Story"
          fill
          fit="contain"
          sizes="100vw"
        />
        {story.caption && (
          <div className="absolute bottom-20 left-0 right-0 px-6 text-center">
            <p className="text-sm text-white drop-shadow-lg">{story.caption}</p>
          </div>
        )}
        <StoryMusicPlayer
          musicUrl={story.musicUrl}
          musicTitle={story.musicTitle}
          musicArtist={story.musicArtist}
        />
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
