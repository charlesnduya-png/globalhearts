import { prisma } from "@/lib/prisma";
import {
  formatParticipant,
  isModerator,
  sortParticipants,
  MAX_SEATS,
} from "@/lib/rooms";

export async function fetchRoomRecord(roomId: string) {
  return prisma.audioRoom.findUnique({
    where: { id: roomId },
    include: {
      host: { include: { profile: true } },
      participants: {
        where: { leftAt: null },
        include: { user: { include: { profile: true } } },
      },
    },
  });
}

export function buildRoomPayload(
  room: NonNullable<Awaited<ReturnType<typeof fetchRoomRecord>>>,
  sessionId: string
) {
  const moderator = isModerator(room.hostId, sessionId, room.participants);
  const participants = sortParticipants(
    room.participants.map((p) =>
      formatParticipant(p, room.hostId, sessionId, moderator)
    )
  );

  return {
    id: room.id,
    title: room.title,
    topic: room.topic,
    status: room.status,
    isLocked: room.isLocked,
    hostId: room.hostId,
    isHost: room.hostId === sessionId,
    isCohost: room.participants.some(
      (p) => p.userId === sessionId && p.role === "cohost"
    ),
    canModerate: moderator,
    maxSeats: MAX_SEATS,
    host: {
      id: room.hostId,
      name: room.host.profile?.name || "Host",
      photoUrl: room.host.profile?.photoUrl || "",
    },
    participants,
    takenSeats: participants
      .filter((p) => p.seatIndex !== null)
      .map((p) => ({ seatIndex: p.seatIndex as number, userId: p.userId })),
  };
}
