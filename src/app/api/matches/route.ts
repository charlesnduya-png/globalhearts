import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getOtherUserId } from "@/lib/utils";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const matches = await prisma.match.findMany({
    where: {
      OR: [{ userAId: session.id }, { userBId: session.id }],
    },
    include: {
      userA: { include: { profile: true } },
      userB: { include: { profile: true } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const result = matches.map((match) => {
    const otherUserId = getOtherUserId(match, session.id);
    const otherUser = match.userAId === otherUserId ? match.userA : match.userB;
    const lastMessage = match.messages[0];

    return {
      id: match.id,
      createdAt: match.createdAt,
      user: {
        id: otherUser.id,
        name: otherUser.profile?.name || "Unknown",
        photoUrl: otherUser.profile?.photoUrl || "",
        city: otherUser.profile?.city || "",
        country: otherUser.profile?.country || "",
      },
      lastMessage: lastMessage
        ? {
            content: lastMessage.content,
            createdAt: lastMessage.createdAt,
            isMine: lastMessage.senderId === session.id,
          }
        : null,
    };
  });

  return NextResponse.json({ matches: result });
}
