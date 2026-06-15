"use client";

import { useCallback, useState } from "react";
import { Plus } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { authFetch } from "@/lib/api";
import { FEED_POLL_MS } from "@/lib/live-refresh";
import { useLivePoll } from "@/hooks/useLivePoll";
import { cn } from "@/lib/utils";
import { StoryViewer } from "./StoryViewer";
import { CreateStoryModal } from "./CreateStoryModal";

export type StoryUser = {
  user: {
    id: string;
    name: string;
    photoUrl: string;
    isSelf: boolean;
  };
  stories: {
    id: string;
    imageUrl: string;
    caption: string;
    musicUrl?: string | null;
    musicTitle?: string | null;
    musicArtist?: string | null;
    createdAt: string;
    expiresAt: string;
  }[];
  hasUnviewed: boolean;
};

export function StoriesBar() {
  const [users, setUsers] = useState<StoryUser[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [viewIndex, setViewIndex] = useState<number | null>(null);

  const loadStories = useCallback(() => {
    authFetch("/api/stories")
      .then((r) => r.json())
      .then((data) => setUsers(data.users || []));
  }, []);

  useLivePoll(loadStories, FEED_POLL_MS);

  const selfUser = users.find((u) => u.user.isSelf);

  return (
    <>
      <div className="mb-4 overflow-x-auto pb-2">
        <div className="flex gap-4">
          <button
            onClick={() => {
              if (selfUser?.stories.length) {
                const idx = users.findIndex((u) => u.user.isSelf);
                if (idx >= 0) setViewIndex(idx);
              } else {
                setShowCreate(true);
              }
            }}
            className="flex shrink-0 flex-col items-center gap-1.5"
          >
            <div
              className={cn(
                "relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2",
                selfUser?.stories.length
                  ? "border-rose-500 p-0.5"
                  : "border-dashed border-white/30 bg-white/5"
              )}
            >
              {selfUser?.stories.length ? (
                <div className="relative h-full w-full overflow-hidden rounded-full">
                  <SmartImage
                    src={selfUser.stories[0].imageUrl}
                    alt="Your story"
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                </div>
              ) : (
                <Plus className="h-6 w-6 text-slate-400" />
              )}
              <div className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 ring-2 ring-slate-950">
                <Plus className="h-3 w-3 text-white" />
              </div>
            </div>
            <span className="max-w-[64px] truncate text-[10px] text-slate-400">
              Your Story
            </span>
          </button>

          {users
            .filter((u) => !u.user.isSelf)
            .map((storyUser) => (
              <button
                key={storyUser.user.id}
                onClick={() => {
                  const fullIdx = users.findIndex((u) => u.user.id === storyUser.user.id);
                  if (fullIdx >= 0) setViewIndex(fullIdx);
                }}
                className="flex shrink-0 flex-col items-center gap-1.5"
              >
                <div
                  className={cn(
                    "rounded-full p-0.5",
                    storyUser.hasUnviewed
                      ? "bg-gradient-to-tr from-rose-500 via-violet-500 to-amber-400"
                      : "bg-white/20"
                  )}
                >
                  <div className="relative h-16 w-16 overflow-hidden rounded-full ring-2 ring-slate-950">
                    <SmartImage
                      src={storyUser.user.photoUrl}
                      alt={storyUser.user.name}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                </div>
                <span className="max-w-[64px] truncate text-[10px] text-slate-300">
                  {storyUser.user.name.split(" ")[0]}
                </span>
              </button>
            ))}
        </div>
      </div>

      {showCreate && (
        <CreateStoryModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            loadStories();
          }}
        />
      )}

      {viewIndex !== null && (
        <StoryViewer
          users={users}
          startIndex={viewIndex}
          onClose={() => setViewIndex(null)}
        />
      )}
    </>
  );
}
