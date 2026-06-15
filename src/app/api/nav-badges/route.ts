import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [dateRequestCount, dmUnread, matchUnread] = await Promise.all([
    prisma.dateRequest.count({
      where: { toUserId: session.id, status: "pending" },
    }),
    prisma.directMessage.count({
      where: {
        read: false,
        senderId: { not: session.id },
        conversation: {
          OR: [{ userAId: session.id }, { userBId: session.id }],
        },
      },
    }),
    prisma.message.count({
      where: {
        read: false,
        senderId: { not: session.id },
        match: {
          OR: [{ userAId: session.id }, { userBId: session.id }],
        },
      },
    }),
  ]);

  return NextResponse.json({
    dateRequestCount,
    unreadMessagesCount: dmUnread + matchUnread,
  });
}
