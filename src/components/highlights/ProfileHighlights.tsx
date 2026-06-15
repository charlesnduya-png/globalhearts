"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { authFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import { CreateHighlightModal } from "./CreateHighlightModal";
import { HighlightViewer } from "./HighlightViewer";

export type HighlightData = {
  id: string;
  title: string;
  coverUrl: string;
  itemCount: number;
  isSelf: boolean;
  items: {
    id: string;
    imageUrl: string;
    caption: string;
  }[];
};

export function ProfileHighlights({
  userId,
  isSelf = false,
}: {
  userId: string;
  isSelf?: boolean;
}) {
  const [highlights, setHighlights] = useState<HighlightData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [viewHighlight, setViewHighlight] = useState<HighlightData | null>(null);

  const loadHighlights = useCallback(() => {
    authFetch(`/api/highlights?userId=${userId}`)
      .then((r) => r.json())
      .then((data) => setHighlights(data.highlights || []))
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    loadHighlights();
  }, [loadHighlights]);

  async function deleteHighlight(highlightId: string) {
    if (!confirm("Delete this highlight?")) return;

    const res = await authFetch(`/api/highlights/${highlightId}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setHighlights((prev) => prev.filter((h) => h.id !== highlightId));
    }
  }

  if (loading) {
    return (
      <div className="flex gap-4 overflow-x-auto py-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 w-16 shrink-0 animate-pulse rounded-full bg-white/5" />
        ))}
      </div>
    );
  }

  if (!isSelf && highlights.length === 0) {
    return null;
  }

  return (
    <>
      <div className="mb-2 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-amber-400" />
        <h2 className="text-sm font-semibold text-white">Highlights</h2>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="flex gap-4">
          {isSelf && (
            <button
              onClick={() => setShowCreate(true)}
              className="flex shrink-0 flex-col items-center gap-1.5"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-white/30 bg-white/5 transition hover:border-rose-500/50 hover:bg-rose-500/10">
                <Plus className="h-6 w-6 text-slate-400" />
              </div>
              <span className="max-w-[64px] truncate text-[10px] text-slate-400">
                New
              </span>
            </button>
          )}

          {highlights.map((highlight) => (
            <div key={highlight.id} className="group relative shrink-0">
              <button
                onClick={() => setViewHighlight(highlight)}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={cn(
                    "rounded-full p-0.5",
                    "bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500"
                  )}
                >
                  <div className="relative h-16 w-16 overflow-hidden rounded-full ring-2 ring-slate-950">
                    <SmartImage
                      src={highlight.coverUrl}
                      alt={highlight.title}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                </div>
                <span className="max-w-[64px] truncate text-[10px] text-slate-300">
                  {highlight.title}
                </span>
              </button>

              {isSelf && (
                <button
                  onClick={() => deleteHighlight(highlight.id)}
                  className="absolute -right-1 -top-1 hidden h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] text-white group-hover:flex"
                  title="Delete highlight"
                >
                  ×
                </button>
              )}
            </div>
          ))}

          {isSelf && highlights.length === 0 && (
            <p className="flex items-center self-center text-xs text-slate-500">
              Tap New to add your first highlight
            </p>
          )}
        </div>
      </div>

      {showCreate && (
        <CreateHighlightModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            loadHighlights();
          }}
        />
      )}

      {viewHighlight && (
        <HighlightViewer
          highlight={viewHighlight}
          onClose={() => setViewHighlight(null)}
        />
      )}
    </>
  );
}
