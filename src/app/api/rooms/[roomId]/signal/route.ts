import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const postSchema = z.object({
  toUserId: z.string(),
  type: z.enum(["offer", "answer", "ice"]),
  payload: z.string(),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomId } = await params;
  const { searchParams } = new URL(request.url);
  const since = searchParams.get("since");

  const inRoom = await prisma.audioRoomParticipant.findFirst({
    where: { roomId, userId: session.id, leftAt: null },
  });

  if (!inRoom) {
    return NextResponse.json({ error: "Not in room" }, { status: 403 });
  }

  const sinceDate = since ? new Date(since) : new Date(Date.now() - 30_000);

  const signals = await prisma.audioRoomSignal.findMany({
    where: {
      roomId,
      toUserId: session.id,
      createdAt: { gt: sinceDate },
    },
    orderBy: { createdAt: "asc" },
    take: 150,
  });

  // Prune stale signaling data
  await prisma.audioRoomSignal.deleteMany({
    where: { roomId, createdAt: { lt: new Date(Date.now() - 10 * 60 * 1000) } },
  });

  return NextResponse.json({
    signals: signals.map((s) => ({
      id: s.id,
      fromUserId: s.fromUserId,
      type: s.type,
      payload: s.payload,
      createdAt: s.createdAt.toISOString(),
    })),
    serverTime: new Date().toISOString(),
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomId } = await params;

  const inRoom = await prisma.audioRoomParticipant.findFirst({
    where: { roomId, userId: session.id, leftAt: null },
  });

  if (!inRoom) {
    return NextResponse.json({ error: "Not in room" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = postSchema.parse(body);

    const target = await prisma.audioRoomParticipant.findFirst({
      where: { roomId, userId: data.toUserId, leftAt: null },
    });

    if (!target) {
      return NextResponse.json({ error: "Recipient not in room" }, { status: 404 });
    }

    await prisma.audioRoomSignal.create({
      data: {
        roomId,
        fromUserId: session.id,
        toUserId: data.toUserId,
        type: data.type,
        payload: data.payload,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Signal failed" }, { status: 500 });
  }
}
