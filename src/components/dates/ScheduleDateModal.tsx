"use client";

import { useState } from "react";
import { X, Calendar } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CountrySelect } from "@/components/ui/CountrySelect";
import { authFetch } from "@/lib/api";
import { findCountry } from "@/lib/countries";

export function ScheduleDateModal({
  requestId,
  otherName,
  onClose,
  onScheduled,
}: {
  requestId: string;
  otherName: string;
  onClose: () => void;
  onScheduled: () => void;
}) {
  const [meetingPlace, setMeetingPlace] = useState("");
  const [meetingCountry, setMeetingCountry] = useState("");
  const [meetingTime, setMeetingTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!findCountry(meetingCountry)) {
      setError("Please select a valid country from the list");
      return;
    }

    setLoading(true);
    try {
      const res = await authFetch(`/api/date-requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingPlace, meetingCountry, meetingTime }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to schedule date");
        return;
      }

      onScheduled();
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
            <Calendar className="h-5 w-5 text-rose-400" />
            <h2 className="text-lg font-bold text-white">Schedule Date</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-slate-400">
          Plan where and when to meet {otherName}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <Input
            label="Meeting place"
            value={meetingPlace}
            onChange={(e) => setMeetingPlace(e.target.value)}
            placeholder="e.g. Central Park, Café de Flore, Tokyo Station"
            required
          />

          <CountrySelect
            label="Country"
            value={meetingCountry}
            onChange={setMeetingCountry}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Date & time
            </label>
            <input
              type="datetime-local"
              value={meetingTime}
              onChange={(e) => setMeetingTime(e.target.value)}
              className="input-field w-full"
              required
            />
          </div>

          <Button type="submit" loading={loading} className="w-full">
            Save Date Plan
          </Button>
        </form>
      </div>
    </div>
  );
}
