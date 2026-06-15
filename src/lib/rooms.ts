export const MAX_ROOM_PARTICIPANTS = 40;
export const MAX_SEATS = 8;

export const ROOM_REACTIONS = ["❤️", "👏", "😂", "🔥", "👋", "🎉"] as const;

export type RoomParticipantView = {
  id: string;
  userId: string;
  name: string;
  photoUrl: string;
  role: string;
  seatIndex: number | null;
  handRaised: boolean;
  reaction: string | null;
  reactionAt: string | null;
  mutedByHost: boolean;
  selfMuted: boolean;
  isHost: boolean;
  isCohost: boolean;
  isSeated: boolean;
  isMe: boolean;
  canModerate: boolean;
};

export function formatParticipant(
  p: {
    id: string;
    userId: string;
    role: string;
    seatIndex: number | null;
    handRaised: boolean;
    reaction: string | null;
    reactionAt: Date | null;
    mutedByHost: boolean;
    selfMuted: boolean;
    user: { profile: { name: string; photoUrl: string } | null };
  },
  hostId: string,
  sessionId: string,
  canModerateSession: boolean
): RoomParticipantView {
  const isHost = p.userId === hostId;
  const isCohost = p.role === "cohost";
  return {
    id: p.id,
    userId: p.userId,
    name: p.user.profile?.name || "Guest",
    photoUrl: p.user.profile?.photoUrl || "",
    role: isHost ? "host" : p.role,
    seatIndex: p.seatIndex,
    handRaised: p.handRaised,
    reaction: p.reaction,
    reactionAt: p.reactionAt?.toISOString() ?? null,
    mutedByHost: p.mutedByHost,
    selfMuted: p.selfMuted,
    isHost,
    isCohost,
    isSeated: p.seatIndex !== null,
    isMe: p.userId === sessionId,
    canModerate: canModerateSession && !isHost,
  };
}

export function sortParticipants(participants: RoomParticipantView[]) {
  const rank = (p: RoomParticipantView) => {
    if (p.isHost) return 0;
    if (p.isCohost) return 1;
    if (p.isSeated) return 2;
    if (p.handRaised) return 3;
    return 4;
  };

  return [...participants].sort((a, b) => {
    const dr = rank(a) - rank(b);
    if (dr !== 0) return dr;
    if (a.seatIndex !== null && b.seatIndex !== null) return a.seatIndex - b.seatIndex;
    return a.name.localeCompare(b.name);
  });
}

export function isModerator(
  hostId: string,
  sessionId: string,
  participants: { userId: string; role: string }[]
) {
  if (hostId === sessionId) return true;
  return participants.some((p) => p.userId === sessionId && p.role === "cohost");
}

export function isOnStage(p: { seatIndex: number | null }) {
  return p.seatIndex !== null;
}
