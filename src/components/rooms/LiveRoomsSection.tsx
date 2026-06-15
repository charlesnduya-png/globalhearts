"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, Plus, Radio, Users, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RoomAvatar } from "@/components/rooms/RoomAvatar";
import { authFetch } from "@/lib/api";

export type LiveRoomSummary = {
  id: string;
  title: string;
  topic: string;
  host: { id: string; name: string; photoUrl: string };
  participantCount: number;
  isLocked?: boolean;
  createdAt: string;
};

export function LiveRoomsSection({
  rooms,
  loading,
  onRefresh,
}: {
  rooms: LiveRoomSummary[];
  loading: boolean;
  onRefresh: () => void;
}) {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function createRoom(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const res = await authFetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), topic: topic.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create room");
        return;
      }
      const roomId = data.existingRoomId || data.room?.id;
      if (!roomId) {
        setError("Could not create room");
        return;
      }
      setShowCreate(false);
      setTitle("");
      setTopic("");
      onRefresh();
      if (data.room) {
        sessionStorage.setItem(`room-bootstrap-${roomId}`, JSON.stringify(data.room));
      }
      router.push(`/app/rooms/${roomId}`);
    } finally {
      setCreating(false);
    }
  }

  return (
    <section className="mb-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Radio className="h-5 w-5 text-violet-400" />
            Live Audio Rooms
          </h2>
          <p className="text-sm text-slate-400">
            Host or join a live voice room — talk with people worldwide
          </p>
        </div>
        <Button
          onClick={() => setShowCreate(true)}
          className="gap-2 bg-gradient-to-r from-violet-600 to-rose-500 shadow-lg shadow-violet-500/20"
        >
          <Plus className="h-4 w-4" />
          Host a Room
        </Button>
      </div>

      {showCreate && (
        <form onSubmit={createRoom} className="glass mb-4 space-y-3 rounded-2xl p-5">
          {error && (
            <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>
          )}
          <Input
            label="Room title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Late Night Vibes 🌍"
            maxLength={80}
            required
          />
          <Input
            label="Topic (optional)"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="What's this room about?"
            maxLength={120}
          />
          <div className="flex gap-2">
            <Button type="submit" loading={creating} className="gap-2">
              <Mic className="h-4 w-4" />
              Go Live
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
        </div>
      ) : rooms.length === 0 ? (
        <div className="glass flex flex-col items-center rounded-2xl px-6 py-10 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-violet-500/20">
            <Mic className="h-7 w-7 text-violet-400" />
          </div>
          <h3 className="mb-1 font-semibold text-white">No live rooms yet</h3>
          <p className="mb-4 max-w-sm text-sm text-slate-400">
            Be the first to start a conversation. Host a room and invite the world to join.
          </p>
          <Button onClick={() => setShowCreate(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Host the First Room
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {rooms.map((room) => (
            <button
              key={room.id}
              onClick={() => router.push(`/app/rooms/${room.id}`)}
              className="glass card-hover flex items-center gap-4 rounded-2xl p-4 text-left transition"
            >
              <div className="relative shrink-0">
                <RoomAvatar name={room.host.name} photoUrl={room.host.photoUrl} size="sm" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-red-500 ring-2 ring-slate-900" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-white">{room.title}</p>
                <p className="truncate text-xs text-slate-500">
                  Host: {room.host.name}
                  {room.topic ? ` · ${room.topic}` : ""}
                  {room.isLocked ? " · Locked" : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {room.isLocked && (
                  <span
                    className="flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-1 text-xs font-medium text-amber-300"
                    title="Locked — ask the host to unlock before joining"
                  >
                    <Lock className="h-3 w-3" />
                  </span>
                )}
                <div className="flex items-center gap-1 rounded-full bg-violet-500/20 px-2.5 py-1 text-xs font-medium text-violet-300">
                  <Users className="h-3.5 w-3.5" />
                  {room.participantCount}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
