import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getOtherUserId } from "@/lib/utils";
import {
  normalizeConversationUsers,
  getOtherUserId as getConvOtherUserId,
} from "@/lib/conversations";
import { isUserOnline } from "@/lib/presence";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [dms, matches] = await Promise.all([
    prisma.conversation.findMany({
      where: {
        OR: [{ userAId: session.id }, { userBId: session.id }],
      },
      include: {
        userA: { include: { profile: true } },
        userB: { include: { profile: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.match.findMany({
      where: {
        OR: [{ userAId: session.id }, { userBId: session.id }],
      },
      include: {
        userA: { include: { profile: true } },
        userB: { include: { profile: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const dmConversations = dms.map((conv) => {
    const otherUserId = getConvOtherUserId(conv, session.id);
    const otherUser = conv.userAId === otherUserId ? conv.userA : conv.userB;
    const lastMessage = conv.messages[0];

    return {
      id: conv.id,
      type: "dm" as const,
      user: {
        id: otherUser.id,
        name: otherUser.profile?.name || "Unknown",
        photoUrl: otherUser.profile?.photoUrl || "",
        city: otherUser.profile?.city || "",
        country: otherUser.profile?.country || "",
        isOnline: isUserOnline(otherUser.lastActiveAt),
      },
      lastMessage: lastMessage
        ? {
            content: lastMessage.content,
            createdAt: lastMessage.createdAt,
            isMine: lastMessage.senderId === session.id,
          }
        : null,
      updatedAt: conv.updatedAt,
    };
  });

  const matchConversations = matches.map((match) => {
    const otherUserId = getOtherUserId(match, session.id);
    const otherUser = match.userAId === otherUserId ? match.userA : match.userB;
    const lastMessage = match.messages[0];

    return {
      id: match.id,
      type: "match" as const,
      user: {
        id: otherUser.id,
        name: otherUser.profile?.name || "Unknown",
        photoUrl: otherUser.profile?.photoUrl || "",
        city: otherUser.profile?.city || "",
        country: otherUser.profile?.country || "",
        isOnline: isUserOnline(otherUser.lastActiveAt),
      },
      lastMessage: lastMessage
        ? {
            content: lastMessage.content,
            createdAt: lastMessage.createdAt,
            isMine: lastMessage.senderId === session.id,
          }
        : null,
      updatedAt: lastMessage?.createdAt || match.createdAt,
    };
  });

  const all = [...dmConversations, ...matchConversations].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  return NextResponse.json({ conversations: all });
}

const postSchema = z.object({
  userId: z.string(),
});

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { userId } = postSchema.parse(body);

    if (userId === session.id) {
      return NextResponse.json({ error: "Invalid user" }, { status: 400 });
    }

    const { userAId, userBId } = normalizeConversationUsers(session.id, userId);

    const conversation = await prisma.conversation.upsert({
      where: { userAId_userBId: { userAId, userBId } },
      create: { userAId, userBId },
      update: {},
      include: {
        userA: { include: { profile: true } },
        userB: { include: { profile: true } },
      },
    });

    const otherUser =
      conversation.userAId === userId ? conversation.userA : conversation.userB;

    return NextResponse.json({
      conversationId: conversation.id,
      user: {
        id: otherUser.id,
        name: otherUser.profile?.name || "Unknown",
        photoUrl: otherUser.profile?.photoUrl || "",
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to start conversation" }, { status: 500 });
  }
}
