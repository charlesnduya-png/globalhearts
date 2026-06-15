import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ postId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { postId } = await params;

  const existing = await prisma.postLike.findUnique({
    where: { userId_postId: { userId: session.id, postId } },
  });

  if (existing) {
    await prisma.postLike.delete({ where: { id: existing.id } });
    const count = await prisma.postLike.count({ where: { postId } });
    return NextResponse.json({ liked: false, likeCount: count });
  }

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { authorId: true },
  });

  await prisma.postLike.create({
    data: { userId: session.id, postId },
  });

  if (post) {
    await createNotification({
      userId: post.authorId,
      actorId: session.id,
      type: "like",
      postId,
    });
  }

  const count = await prisma.postLike.count({ where: { postId } });
  return NextResponse.json({ liked: true, likeCount: count });
}
