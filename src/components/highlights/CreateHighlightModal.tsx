"use client";

import { useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AdaptiveMediaFrame } from "@/components/ui/AdaptiveMediaFrame";
import { ImageUpload } from "@/components/upload/ImageUpload";
import { authFetch } from "@/lib/api";

type HighlightItemDraft = {
  imageUrl: string;
  caption: string;
};

export function CreateHighlightModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [items, setItems] = useState<HighlightItemDraft[]>([]);
  const [addingItem, setAddingItem] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function addItem(imageUrl: string) {
    setItems((prev) => [...prev, { imageUrl, caption: "" }]);
    setAddingItem(false);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Give your highlight a name");
      return;
    }

    if (items.length === 0) {
      setError("Add at least one photo");
      return;
    }

    setLoading(true);
    try {
      const res = await authFetch("/api/highlights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          coverUrl: items[0].imageUrl,
          items: items.map((item) => ({
            imageUrl: item.imageUrl,
            caption: item.caption.trim() || undefined,
          })),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create highlight");
        return;
      }

      onCreated();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div className="glass max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">New Highlight</h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-slate-400">
          Save your best moments on your profile — like travel, hobbies, or memories.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <Input
            label="Highlight name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Travel, Food, Music"
            maxLength={30}
            required
          />

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Photos ({items.length})
            </label>

            {items.length > 0 && (
              <div className="mb-3 grid grid-cols-3 gap-2">
                {items.map((item, index) => (
                  <div
                    key={`${item.imageUrl}-${index}`}
                    className="group relative overflow-hidden rounded-xl"
                  >
                    <AdaptiveMediaFrame
                      src={item.imageUrl}
                      alt=""
                      maxHeight={120}
                      rounded
                      sizes="120px"
                    />
                    {index === 0 && (
                      <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {addingItem ? (
              <ImageUpload
                onChange={(result) => result && addItem(result.url)}
                kind="general"
                variant="compact"
                label="Add photo"
              />
            ) : (
              <button
                type="button"
                onClick={() => setAddingItem(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 py-4 text-sm text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
              >
                <Plus className="h-4 w-4" />
                Add another photo
              </button>
            )}
          </div>

          <Button type="submit" loading={loading} className="w-full">
            Save Highlight
          </Button>
        </form>
      </div>
    </div>
  );
}
