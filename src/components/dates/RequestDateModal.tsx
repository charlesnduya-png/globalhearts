"use client";

import { useState } from "react";
import { X, Heart } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { authFetch } from "@/lib/api";

export function RequestDateModal({
  toUserId,
  toUserName,
  onClose,
  onSent,
}: {
  toUserId: string;
  toUserName: string;
  onClose: () => void;
  onSent: () => void;
}) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await authFetch("/api/date-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId, message: message.trim() || undefined }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to send request");
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        onSent();
      }, 1500);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div className="glass w-full max-w-md rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 fill-rose-400 text-rose-400" />
            <h2 className="text-lg font-bold text-white">Request a Date</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {success ? (
          <div className="py-8 text-center">
            <Heart className="mx-auto mb-4 h-12 w-12 fill-rose-400 text-rose-400" />
            <p className="text-lg font-semibold text-white">Request sent!</p>
            <p className="mt-2 text-sm text-slate-400">
              {toUserName} will see it in their Date tab
            </p>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-400">
              Ask {toUserName} out — they can accept or decline in the Date
              section.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  Optional message
                </label>
                <textarea
                  className="input-field min-h-[100px] resize-none"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Coffee in Paris? Dinner this weekend?"
                  maxLength={300}
                />
              </div>

              <Button type="submit" loading={loading} className="w-full">
                Send Date Request
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
