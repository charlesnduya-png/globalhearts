import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

const schema = z.object({
  userId: z.string(),
});

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { userId } = schema.parse(body);

    if (userId === session.id) {
      return NextResponse.json({ error: "Cannot follow yourself" }, { status: 400 });
    }

    const existing = await prisma.follow.findUnique({
      where: {
        followerId_followingId: { followerId: session.id, followingId: userId },
      },
    });

    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      const count = await prisma.follow.count({ where: { followingId: userId } });
      return NextResponse.json({ following: false, followerCount: count });
    }

    await prisma.follow.create({
      data: { followerId: session.id, followingId: userId },
    });
    await createNotification({
      userId,
      actorId: session.id,
      type: "follow",
    });
    const count = await prisma.follow.count({ where: { followingId: userId } });
    return NextResponse.json({ following: true, followerCount: count });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to follow" }, { status: 500 });
  }
}
