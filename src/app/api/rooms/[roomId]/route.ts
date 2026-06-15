import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { buildRoomPayload, fetchRoomRecord } from "@/lib/room-api";
import { isModerator, MAX_SEATS, ROOM_REACTIONS } from "@/lib/rooms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomId } = await params;
  const room = await fetchRoomRecord(roomId);

  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  if (room.status !== "live") {
    return NextResponse.json({
      room: {
        id: room.id,
        title: room.title,
        topic: room.topic,
        status: room.status,
        hostId: room.hostId,
        isHost: room.hostId === session.id,
        ended: true,
      },
    });
  }

  return NextResponse.json({ room: buildRoomPayload(room, session.id) });
}

const patchSchema = z.object({
  action: z.enum([
    "end",
    "mute",
    "unmute",
    "kick",
    "self_mute",
    "self_unmute",
    "take_seat",
    "leave_seat",
    "raise_hand",
    "lower_hand",
    "react",
    "make_cohost",
    "remove_cohost",
    "lock_room",
    "unlock_room",
  ]),
  userId: z.string().optional(),
  seatIndex: z.number().int().min(0).max(MAX_SEATS - 1).optional(),
  emoji: z.string().max(8).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomId } = await params;
  const room = await fetchRoomRecord(roomId);

  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  const isHost = room.hostId === session.id;
  const canModerate = isModerator(room.hostId, session.id, room.participants);

  try {
    const body = await request.json();
    const data = patchSchema.parse(body);

    const me = room.participants.find((p) => p.userId === session.id);

    switch (data.action) {
      case "end": {
        if (!isHost) {
          return NextResponse.json({ error: "Only the host can end the room" }, { status: 403 });
        }
        await prisma.audioRoom.update({
          where: { id: roomId },
          data: { status: "ended", endedAt: new Date() },
        });
        await prisma.audioRoomParticipant.updateMany({
          where: { roomId, leftAt: null },
          data: { leftAt: new Date() },
        });
        break;
      }
      case "mute":
      case "unmute":
      case "kick": {
        if (!canModerate) {
          return NextResponse.json({ error: "Only host or co-host can do that" }, { status: 403 });
        }
        if (!data.userId || data.userId === session.id || data.userId === room.hostId) {
          return NextResponse.json({ error: "Invalid participant" }, { status: 400 });
        }
        const target = await prisma.audioRoomParticipant.findFirst({
          where: { roomId, userId: data.userId, leftAt: null },
        });
        if (!target) {
          return NextResponse.json({ error: "Participant not found" }, { status: 404 });
        }
        if (data.action === "kick") {
          await prisma.audioRoomParticipant.update({
            where: { id: target.id },
            data: { leftAt: new Date(), selfMuted: true, seatIndex: null, handRaised: false },
          });
        } else {
          await prisma.audioRoomParticipant.update({
            where: { id: target.id },
            data: {
              mutedByHost: data.action === "mute",
              selfMuted: data.action === "mute" ? true : target.selfMuted,
            },
          });
        }
        break;
      }
      case "make_cohost":
      case "remove_cohost": {
        if (!isHost) {
          return NextResponse.json({ error: "Only the host can manage co-hosts" }, { status: 403 });
        }
        if (!data.userId || data.userId === session.id) {
          return NextResponse.json({ error: "Invalid participant" }, { status: 400 });
        }
        const target = await prisma.audioRoomParticipant.findFirst({
          where: { roomId, userId: data.userId, leftAt: null },
        });
        if (!target) {
          return NextResponse.json({ error: "Participant not found" }, { status: 404 });
        }
        await prisma.audioRoomParticipant.update({
          where: { id: target.id },
          data: { role: data.action === "make_cohost" ? "cohost" : "listener" },
        });
        break;
      }
      case "self_mute":
      case "self_unmute": {
        if (!me) {
          return NextResponse.json({ error: "You are not in this room" }, { status: 404 });
        }
        if (me.seatIndex === null) {
          return NextResponse.json({ error: "Take a seat to use the microphone" }, { status: 400 });
        }
        if (data.action === "self_unmute" && me.mutedByHost) {
          return NextResponse.json(
            { error: "The host muted you. Wait for them to unmute." },
            { status: 403 }
          );
        }
        await prisma.audioRoomParticipant.update({
          where: { id: me.id },
          data: { selfMuted: data.action === "self_mute" },
        });
        break;
      }
      case "take_seat": {
        if (!me) {
          return NextResponse.json({ error: "You are not in this room" }, { status: 404 });
        }
        if (data.seatIndex === undefined) {
          return NextResponse.json({ error: "Seat number required" }, { status: 400 });
        }
        if (data.seatIndex === 0 && !isHost) {
          return NextResponse.json({ error: "Seat 1 is reserved for the host" }, { status: 400 });
        }
        const taken = room.participants.find(
          (p) => p.seatIndex === data.seatIndex && p.userId !== session.id
        );
        if (taken) {
          return NextResponse.json({ error: "That seat is taken" }, { status: 400 });
        }
        await prisma.audioRoomParticipant.update({
          where: { id: me.id },
          data: {
            seatIndex: data.seatIndex,
            handRaised: false,
            selfMuted: false,
            role: me.role === "listener" ? "speaker" : me.role,
          },
        });
        break;
      }
      case "leave_seat": {
        if (!me) {
          return NextResponse.json({ error: "You are not in this room" }, { status: 404 });
        }
        if (isHost) {
          return NextResponse.json({ error: "Host cannot leave the stage" }, { status: 400 });
        }
        await prisma.audioRoomParticipant.update({
          where: { id: me.id },
          data: {
            seatIndex: null,
            selfMuted: true,
            handRaised: false,
            role: me.role === "cohost" ? "cohost" : "listener",
          },
        });
        break;
      }
      case "raise_hand": {
        if (!me) {
          return NextResponse.json({ error: "You are not in this room" }, { status: 404 });
        }
        if (me.seatIndex !== null) {
          return NextResponse.json({ error: "You are already on stage" }, { status: 400 });
        }
        await prisma.audioRoomParticipant.update({
          where: { id: me.id },
          data: { handRaised: true },
        });
        break;
      }
      case "lower_hand": {
        if (!me) {
          return NextResponse.json({ error: "You are not in this room" }, { status: 404 });
        }
        await prisma.audioRoomParticipant.update({
          where: { id: me.id },
          data: { handRaised: false },
        });
        break;
      }
      case "react": {
        if (!me) {
          return NextResponse.json({ error: "You are not in this room" }, { status: 404 });
        }
        const emoji = data.emoji || "❤️";
        if (!ROOM_REACTIONS.includes(emoji as (typeof ROOM_REACTIONS)[number])) {
          return NextResponse.json({ error: "Invalid reaction" }, { status: 400 });
        }
        await prisma.audioRoomParticipant.update({
          where: { id: me.id },
          data: { reaction: emoji, reactionAt: new Date() },
        });
        break;
      }
      case "lock_room":
      case "unlock_room": {
        if (!isHost) {
          return NextResponse.json({ error: "Only the host can lock or unlock the room" }, { status: 403 });
        }
        await prisma.audioRoom.update({
          where: { id: roomId },
          data: { isLocked: data.action === "lock_room" },
        });
        break;
      }
    }

    const updated = await fetchRoomRecord(roomId);
    if (!updated) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    return NextResponse.json({ room: buildRoomPayload(updated, session.id) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Room patch error:", error);
    return NextResponse.json({ error: "Room action failed" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomId } = await params;

  const room = await prisma.audioRoom.findUnique({ where: { id: roomId } });
  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  if (room.hostId !== session.id) {
    return NextResponse.json({ error: "Only the host can delete this room" }, { status: 403 });
  }

  await prisma.audioRoom.delete({ where: { id: roomId } });

  return NextResponse.json({ ok: true, deleted: true });
}
