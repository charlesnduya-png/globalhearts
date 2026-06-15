import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isUserOnline } from "@/lib/presence";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { matchId } = await params;

  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      userA: { include: { profile: true } },
      userB: { include: { profile: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!match || (match.userAId !== session.id && match.userBId !== session.id)) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  const otherUser = match.userAId === session.id ? match.userB : match.userA;

  await prisma.message.updateMany({
    where: {
      matchId,
      senderId: { not: session.id },
      read: false,
    },
    data: { read: true },
  });

  return NextResponse.json({
    match: {
      id: match.id,
      otherUser: {
        id: otherUser.id,
        name: otherUser.profile?.name || "Unknown",
        photoUrl: otherUser.profile?.photoUrl || "",
        isOnline: isUserOnline(otherUser.lastActiveAt),
      },
    },
    messages: match.messages.map((m) => ({
      id: m.id,
      content: m.content,
      createdAt: m.createdAt,
      isMine: m.senderId === session.id,
    })),
  });
}

const postSchema = z.object({
  content: z.string().min(1).max(1000),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { matchId } = await params;

  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match || (match.userAId !== session.id && match.userBId !== session.id)) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const { content } = postSchema.parse(body);

    const message = await prisma.message.create({
      data: {
        matchId,
        senderId: session.id,
        content,
      },
    });

    return NextResponse.json({
      message: {
        id: message.id,
        content: message.content,
        createdAt: message.createdAt,
        isMine: true,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid message" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
