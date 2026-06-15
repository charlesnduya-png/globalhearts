import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { buildRoomPayload, fetchRoomRecord } from "@/lib/room-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rooms = await prisma.audioRoom.findMany({
    where: { status: "live" },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: {
      host: { include: { profile: true } },
      participants: {
        where: { leftAt: null },
        include: { user: { include: { profile: true } } },
      },
    },
  });

  return NextResponse.json({
    rooms: rooms.map((room) => ({
      id: room.id,
      title: room.title,
      topic: room.topic,
      host: {
        id: room.hostId,
        name: room.host.profile?.name || "Host",
        photoUrl: room.host.profile?.photoUrl || "",
      },
      participantCount: room.participants.length,
      onStageCount: room.participants.filter((p) => p.seatIndex !== null).length,
      isLocked: room.isLocked,
      createdAt: room.createdAt.toISOString(),
    })),
  });
}

const createSchema = z.object({
  title: z.string().min(3).max(80),
  topic: z.string().max(120).optional(),
});

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { title, topic } = createSchema.parse(body);

    const existing = await prisma.audioRoomParticipant.findFirst({
      where: {
        userId: session.id,
        leftAt: null,
        room: { status: "live" },
      },
      include: { room: true },
    });

    if (existing) {
      return NextResponse.json({
        room: buildRoomPayload(
          (await fetchRoomRecord(existing.roomId))!,
          session.id
        ),
        existingRoomId: existing.roomId,
      });
    }

    const room = await prisma.audioRoom.create({
      data: {
        hostId: session.id,
        title: title.trim(),
        topic: topic?.trim() || "",
        participants: {
          create: {
            userId: session.id,
            role: "host",
            seatIndex: 0,
            selfMuted: false,
          },
        },
      },
    });

    const full = await fetchRoomRecord(room.id);
    return NextResponse.json({ room: buildRoomPayload(full!, session.id) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Create room error:", error);
    return NextResponse.json({ error: "Could not create room" }, { status: 500 });
  }
}
