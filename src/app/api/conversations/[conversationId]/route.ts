import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getOtherUserId as getConvOtherUserId } from "@/lib/conversations";
import { isUserOnline } from "@/lib/presence";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { conversationId } = await params;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      userA: { include: { profile: true } },
      userB: { include: { profile: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  if (
    !conversation ||
    (conversation.userAId !== session.id && conversation.userBId !== session.id)
  ) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const otherUserId = getConvOtherUserId(conversation, session.id);
  const otherUser =
    conversation.userAId === otherUserId ? conversation.userA : conversation.userB;

  await prisma.directMessage.updateMany({
    where: {
      conversationId,
      senderId: { not: session.id },
      read: false,
    },
    data: { read: true },
  });

  return NextResponse.json({
    conversation: {
      id: conversation.id,
      otherUser: {
        id: otherUser.id,
        name: otherUser.profile?.name || "Unknown",
        photoUrl: otherUser.profile?.photoUrl || "",
        isOnline: isUserOnline(otherUser.lastActiveAt),
      },
    },
    messages: conversation.messages.map((m) => ({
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
  { params }: { params: Promise<{ conversationId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { conversationId } = await params;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
  });

  if (
    !conversation ||
    (conversation.userAId !== session.id && conversation.userBId !== session.id)
  ) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const { content } = postSchema.parse(body);

    const message = await prisma.directMessage.create({
      data: {
        conversationId,
        senderId: session.id,
        content,
      },
    });

    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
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
