import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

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

  const participant = await prisma.audioRoomParticipant.findFirst({
    where: { roomId, userId: session.id, leftAt: null },
  });

  if (!participant) {
    return NextResponse.json({ error: "Not in room" }, { status: 404 });
  }

  const room = await prisma.audioRoom.findUnique({ where: { id: roomId } });
  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  await prisma.audioRoomParticipant.update({
    where: { id: participant.id },
    data: { leftAt: new Date(), selfMuted: true },
  });

  if (room.hostId === session.id && room.status === "live") {
    await prisma.audioRoom.update({
      where: { id: roomId },
      data: { status: "ended", endedAt: new Date() },
    });
    await prisma.audioRoomParticipant.updateMany({
      where: { roomId, leftAt: null },
      data: { leftAt: new Date() },
    });
  }

  return NextResponse.json({ ok: true });
}
