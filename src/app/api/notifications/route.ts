import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatNotificationMessage } from "@/lib/notifications";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: session.id },
      include: {
        actor: { include: { profile: true } },
        post: { select: { id: true, imageUrl: true, content: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.notification.count({
      where: { userId: session.id, read: false },
    }),
  ]);

  return NextResponse.json({
    unreadCount,
    notifications: notifications.map((n) => ({
      id: n.id,
      type: n.type,
      read: n.read,
      createdAt: n.createdAt,
      message: formatNotificationMessage(
        n.type,
        n.actor.profile?.name || "Someone"
      ),
      actor: {
        id: n.actor.id,
        name: n.actor.profile?.name || "Someone",
        photoUrl: n.actor.profile?.photoUrl || "",
      },
      post: n.post
        ? {
            id: n.post.id,
            imageUrl: n.post.imageUrl,
            content: n.post.content,
          }
        : null,
    })),
  });
}

const readSchema = z.object({
  notificationId: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = readSchema.parse(body);

    if (data.markAll) {
      await prisma.notification.updateMany({
        where: { userId: session.id, read: false },
        data: { read: true },
      });
      return NextResponse.json({ success: true });
    }

    if (data.notificationId) {
      await prisma.notification.updateMany({
        where: {
          id: data.notificationId,
          userId: session.id,
        },
        data: { read: true },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to update notifications" }, { status: 500 });
  }
}
