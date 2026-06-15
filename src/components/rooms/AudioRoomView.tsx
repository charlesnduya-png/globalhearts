"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Mic,
  MicOff,
  Radio,
  Users,
  Crown,
  VolumeX,
  UserX,
  PhoneOff,
  Hand,
  Star,
  Armchair,
  Trash2,
  Lock,
  LockOpen,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAudioRoom } from "@/hooks/useAudioRoom";
import { RoomAvatar } from "@/components/rooms/RoomAvatar";
import { cn } from "@/lib/utils";
import {
  MAX_SEATS,
  ROOM_REACTIONS,
  type RoomParticipantView,
} from "@/lib/rooms";

type AudioRoomViewProps = {
  roomId: string;
  myUserId: string;
};

export function AudioRoomView({ roomId, myUserId }: AudioRoomViewProps) {
  const router = useRouter();
  const {
    room,
    error,
    micError,
    connected,
    hasMic,
    audioActive,
    roomAction,
    takeSeat,
    leaveSeat,
    startMicrophone,
    leaveRoom,
    deleteRoom,
    AUDIO_SINK_ID,
  } = useAudioRoom(roomId, myUserId);
  const [actionLoading, setActionLoading] = useState(false);
  const [seatLoading, setSeatLoading] = useState<number | null>(null);

  useEffect(() => {
    if (room?.status === "ended" || error.includes("deleted")) {
      router.push("/app/explore");
    }
  }, [room?.status, error, router]);

  const me = room?.participants.find((p) => p.isMe);
  const isMuted = me?.mutedByHost || me?.selfMuted;
  const canModerate = room?.canModerate ?? false;

  const hostParticipant = useMemo(
    () => room?.participants.find((p) => p.isHost),
    [room?.participants]
  );

  const cohosts = useMemo(
    () => room?.participants.filter((p) => p.isCohost) ?? [],
    [room?.participants]
  );

  const audience = useMemo(
    () =>
      room?.participants.filter(
        (p) => !p.isSeated && !p.isHost && !p.isCohost
      ) ?? [],
    [room?.participants]
  );

  const seatMap = useMemo(() => {
    const map = new Map<number, RoomParticipantView>();
    room?.participants.forEach((p) => {
      if (p.seatIndex !== null && !p.isHost) map.set(p.seatIndex, p);
    });
    return map;
  }, [room?.participants]);

  async function handleLeave() {
    setActionLoading(true);
    await leaveRoom();
    router.push("/app/explore");
  }

  async function handleEnd() {
    setActionLoading(true);
    await roomAction("end");
    router.push("/app/explore");
  }

  async function handleDelete() {
    if (!confirm("Delete this room permanently? Everyone will be removed.")) return;
    setActionLoading(true);
    await deleteRoom();
    router.push("/app/explore");
  }

  async function toggleSelfMute() {
    if (!me || me.mutedByHost || !me.isSeated) return;
    await roomAction(me.selfMuted ? "self_unmute" : "self_mute");
  }

  async function handleTakeSeat(seatIndex: number) {
    setSeatLoading(seatIndex);
    await takeSeat(seatIndex);
    setSeatLoading(null);
  }

  async function handleHostMic() {
    if (!me?.isHost) return;
    const ok = await startMicrophone();
    if (ok && me.selfMuted) await roomAction("self_unmute");
  }

  if (error) {
    return (
      <div className="glass rounded-2xl p-8 text-center">
        <p className="mb-4 text-red-400">{error}</p>
        <Link href="/app/explore" className="btn-secondary text-sm">
          Back to Explore
        </Link>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div id={AUDIO_SINK_ID} className="sr-only" aria-hidden />

      <div className="flex items-center gap-3">
        <Link
          href="/app/explore"
          onClick={(e) => {
            e.preventDefault();
            handleLeave();
          }}
          className="rounded-full p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-300">
              <Radio className="h-3 w-3 animate-pulse" />
              Live
            </span>
            <span className="text-xs text-slate-500">
              {connected
                ? audioActive || hasMic
                  ? "Voice connected"
                  : "Listening — tap a seat or enable mic"
                : "Joining..."}
            </span>
          </div>
          <h1 className="truncate text-xl font-bold text-white">{room.title}</h1>
          {room.topic && <p className="truncate text-sm text-slate-400">{room.topic}</p>}
        </div>
        <div className="flex items-center gap-1 text-sm text-slate-400">
          <Users className="h-4 w-4" />
          {room.participants.length}
        </div>
      </div>

      {micError && (
        <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{micError}</div>
      )}

      {room.isLocked && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          <Lock className="h-4 w-4 shrink-0" />
          {room.isHost
            ? "Room is locked — new people cannot join until you unlock it."
            : "This room is locked. Only people already inside can stay."}
        </div>
      )}

      {/* Host stage — always on top */}
      <div className="glass overflow-hidden rounded-2xl border border-amber-500/20">
        <div className="bg-gradient-to-r from-amber-500/10 to-violet-500/10 px-4 py-2 text-center text-xs font-medium uppercase tracking-wider text-amber-300">
          Host
        </div>
        <div className="flex flex-col items-center p-6">
          {hostParticipant ? (
            <PersonCard
              participant={hostParticipant}
              large
              canModerate={false}
              isMainHost={false}
              onMute={() => {}}
              onKick={() => {}}
              onCohost={() => {}}
              onRemoveCohost={() => {}}
            />
          ) : null}
          {room.isHost && !hasMic && (
            <Button onClick={handleHostMic} className="mt-4 gap-2">
              <Mic className="h-4 w-4" />
              Enable Microphone
            </Button>
          )}
        </div>
      </div>

      {/* Co-hosts */}
      {cohosts.length > 0 && (
        <div className="glass rounded-2xl p-4">
          <p className="mb-3 text-center text-xs font-medium uppercase tracking-wider text-violet-300">
            Co-Hosts
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {cohosts.map((p) => (
              <PersonCard
                key={p.userId}
                participant={p}
                canModerate={canModerate}
                isMainHost={room.isHost}
                onMute={() => roomAction(p.mutedByHost ? "unmute" : "mute", { userId: p.userId })}
                onKick={() => roomAction("kick", { userId: p.userId })}
                onCohost={() => {}}
                onRemoveCohost={() => roomAction("remove_cohost", { userId: p.userId })}
              />
            ))}
          </div>
        </div>
      )}

      {/* Seat stage */}
      <div className="glass rounded-2xl p-5">
        <p className="mb-4 flex items-center justify-center gap-2 text-sm text-slate-400">
          <Armchair className="h-4 w-4" />
          Stage seats — tap an empty seat to speak
        </p>
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: MAX_SEATS }, (_, i) => {
            const occupant =
              i === 0 && hostParticipant ? hostParticipant : seatMap.get(i);
            const loading = seatLoading === i;

            if (occupant) {
              return (
                <PersonCard
                  key={i}
                  participant={occupant}
                  canModerate={canModerate}
                  isMainHost={room.isHost}
                  onMute={() =>
                    roomAction(occupant.mutedByHost ? "unmute" : "mute", {
                      userId: occupant.userId,
                    })
                  }
                  onKick={() => roomAction("kick", { userId: occupant.userId })}
                  onCohost={() => roomAction("make_cohost", { userId: occupant.userId })}
                  onRemoveCohost={() =>
                    roomAction("remove_cohost", { userId: occupant.userId })
                  }
                />
              );
            }

            if (i === 0) {
              return (
                <div
                  key={i}
                  className="flex min-h-[100px] flex-col items-center justify-center rounded-2xl border border-amber-500/20 bg-amber-500/5 text-xs text-amber-400"
                >
                  <Crown className="mb-1 h-5 w-5" />
                  Host seat
                </div>
              );
            }

            return (
              <button
                key={i}
                disabled={loading || !!(me?.isSeated && !occupant)}
                onClick={() => handleTakeSeat(i)}
                className="flex min-h-[100px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/5 text-slate-500 transition hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-violet-300 disabled:opacity-40"
              >
                {loading ? (
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
                ) : (
                  <>
                    <Armchair className="mb-1 h-5 w-5" />
                    <span className="text-xs">Seat {i + 1}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Audience */}
      {audience.length > 0 && (
        <div className="glass rounded-2xl p-4">
          <p className="mb-3 text-center text-xs font-medium uppercase tracking-wider text-slate-500">
            Audience ({audience.length})
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {audience.map((p) => (
              <div key={p.userId} className="relative">
                <PersonCard
                  participant={p}
                  compact
                  canModerate={canModerate}
                  isMainHost={room.isHost}
                  onMute={() => roomAction("kick", { userId: p.userId })}
                  onKick={() => roomAction("kick", { userId: p.userId })}
                  onCohost={() => roomAction("make_cohost", { userId: p.userId })}
                  onRemoveCohost={() => roomAction("remove_cohost", { userId: p.userId })}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reactions + raise hand */}
      <div className="glass rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap justify-center gap-2">
          {ROOM_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => roomAction("react", { emoji })}
              className="rounded-full bg-white/10 px-3 py-2 text-xl transition hover:scale-110 hover:bg-white/15"
            >
              {emoji}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {me && !me.isSeated && (
            <Button
              variant="secondary"
              onClick={() => roomAction(me.handRaised ? "lower_hand" : "raise_hand")}
              className="gap-2"
            >
              <Hand className="h-4 w-4" />
              {me.handRaised ? "Lower Hand" : "Raise Hand"}
            </Button>
          )}
          {me?.isSeated && !me.isHost && (
            <Button variant="ghost" onClick={() => leaveSeat()} className="gap-2">
              <Armchair className="h-4 w-4" />
              Leave Seat
            </Button>
          )}
        </div>
      </div>

      {canModerate && (
        <div className="rounded-xl bg-violet-500/10 px-4 py-3 text-sm text-violet-200">
          You can mute, remove, or appoint co-hosts. Only the main host can end the room.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        {me?.isSeated && (
          <button
            onClick={toggleSelfMute}
            disabled={!hasMic || me?.mutedByHost}
            className={cn(
              "flex h-14 w-14 items-center justify-center rounded-full transition",
              isMuted
                ? "bg-red-500/20 text-red-400"
                : "bg-white/10 text-white hover:bg-white/15"
            )}
            title={me?.mutedByHost ? "Muted by host" : isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          </button>
        )}

        {room.isHost ? (
          <>
            <Button
              variant="secondary"
              onClick={() => roomAction(room.isLocked ? "unlock_room" : "lock_room")}
              loading={actionLoading}
              className="gap-2"
            >
              {room.isLocked ? (
                <LockOpen className="h-4 w-4" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              {room.isLocked ? "Unlock Room" : "Lock Room"}
            </Button>
            <Button variant="secondary" onClick={handleEnd} loading={actionLoading} className="gap-2">
              <PhoneOff className="h-4 w-4" />
              End Room
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={actionLoading} className="gap-2">
              <Trash2 className="h-4 w-4" />
              Delete Room
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={handleLeave} loading={actionLoading} className="gap-2">
            <PhoneOff className="h-4 w-4" />
            Leave Room
          </Button>
        )}
      </div>
    </div>
  );
}

function PersonCard({
  participant,
  large,
  compact,
  canModerate,
  isMainHost,
  onMute,
  onKick,
  onCohost,
  onRemoveCohost,
}: {
  participant: RoomParticipantView;
  large?: boolean;
  compact?: boolean;
  canModerate: boolean;
  isMainHost: boolean;
  onMute: () => void;
  onKick: () => void;
  onCohost: () => void;
  onRemoveCohost: () => void;
}) {
  const muted = participant.mutedByHost || participant.selfMuted;
  const showReaction =
    participant.reaction &&
    participant.reactionAt &&
    Date.now() - new Date(participant.reactionAt).getTime() < 4000;

  return (
    <div
      className={cn(
        "relative rounded-2xl border text-center transition",
        large ? "w-full max-w-xs border-amber-500/30 bg-amber-500/5 p-5" : compact ? "border-white/10 bg-white/5 p-2" : "border-white/10 bg-white/5 p-3",
        participant.isMe && "border-violet-500/40 bg-violet-500/10",
        muted && "opacity-75"
      )}
    >
      {showReaction && (
        <span className="absolute -right-1 -top-2 animate-bounce text-2xl">
          {participant.reaction}
        </span>
      )}
      {participant.handRaised && (
        <span className="absolute -left-1 -top-2 rounded-full bg-amber-500/90 p-1">
          <Hand className="h-3 w-3 text-slate-950" />
        </span>
      )}

      <div className="relative mx-auto mb-2 w-fit">
        <RoomAvatar
          name={participant.name}
          photoUrl={participant.photoUrl}
          size={large ? "lg" : compact ? "sm" : "md"}
        />
        {participant.isHost && (
          <span className="absolute -right-1 -top-1 rounded-full bg-amber-500 p-1">
            <Crown className="h-3 w-3 text-slate-950" />
          </span>
        )}
        {participant.isCohost && (
          <span className="absolute -right-1 -top-1 rounded-full bg-violet-500 p-1">
            <Star className="h-3 w-3 text-white" />
          </span>
        )}
        {participant.isSeated && !muted && (
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-slate-950" />
        )}
        {muted && participant.isSeated && (
          <span className="absolute bottom-0 right-0 rounded-full bg-red-500/80 p-0.5 ring-2 ring-slate-950">
            <MicOff className="h-2.5 w-2.5 text-white" />
          </span>
        )}
      </div>

      {!compact && (
        <>
          <p className="truncate text-sm font-medium text-white">
            {participant.name}
            {participant.isMe && " (you)"}
          </p>
          {participant.mutedByHost && (
            <p className="text-[10px] text-red-300">Muted by host</p>
          )}
        </>
      )}

      {canModerate && participant.canModerate && (
        <div className="mt-2 flex justify-center gap-1">
          {participant.isSeated && (
            <button
              onClick={onMute}
              className="rounded-full bg-white/10 p-1.5 text-slate-300 transition hover:bg-white/15"
              title={participant.mutedByHost ? "Unmute" : "Mute"}
            >
              <VolumeX className="h-3.5 w-3.5" />
            </button>
          )}
          {isMainHost && !participant.isCohost && !participant.isHost && (
            <button
              onClick={onCohost}
              className="rounded-full bg-violet-500/20 p-1.5 text-violet-300 transition hover:bg-violet-500/30"
              title="Make co-host"
            >
              <Star className="h-3.5 w-3.5" />
            </button>
          )}
          {isMainHost && participant.isCohost && (
            <button
              onClick={onRemoveCohost}
              className="rounded-full bg-amber-500/20 p-1.5 text-amber-300 transition hover:bg-amber-500/30"
              title="Remove co-host"
            >
              <Star className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={onKick}
            className="rounded-full bg-red-500/20 p-1.5 text-red-300 transition hover:bg-red-500/30"
            title="Remove"
          >
            <UserX className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
