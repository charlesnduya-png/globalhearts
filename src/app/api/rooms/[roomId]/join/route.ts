import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { buildRoomPayload, fetchRoomRecord } from "@/lib/room-api";
import { MAX_ROOM_PARTICIPANTS } from "@/lib/rooms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomId } = await params;

  const room = await prisma.audioRoom.findUnique({
    where: { id: roomId },
    include: { participants: { where: { leftAt: null } } },
  });

  if (!room || room.status !== "live") {
    return NextResponse.json({ error: "Room is not live" }, { status: 404 });
  }

  const existing = room.participants.find((p) => p.userId === session.id);
  if (existing) {
    const full = await fetchRoomRecord(roomId);
    return NextResponse.json({
      ok: true,
      alreadyJoined: true,
      room: buildRoomPayload(full!, session.id),
    });
  }

  if (room.isLocked && room.hostId !== session.id) {
    return NextResponse.json(
      { error: "This room is locked. Ask the host to unlock it so you can join." },
      { status: 403 }
    );
  }

  if (room.participants.length >= MAX_ROOM_PARTICIPANTS) {
    return NextResponse.json({ error: "Room is full" }, { status: 400 });
  }

  const otherLive = await prisma.audioRoomParticipant.findFirst({
    where: {
      userId: session.id,
      leftAt: null,
      room: { status: "live", id: { not: roomId } },
    },
  });

  if (otherLive) {
    return NextResponse.json(
      { error: "Leave your current room before joining another." },
      { status: 400 }
    );
  }

  await prisma.audioRoomParticipant.create({
    data: {
      roomId,
      userId: session.id,
      role: "listener",
      seatIndex: null,
      selfMuted: true,
    },
  });

  const full = await fetchRoomRecord(roomId);
  return NextResponse.json({ room: buildRoomPayload(full!, session.id) });
}
