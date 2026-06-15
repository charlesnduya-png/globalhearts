import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatPost } from "@/lib/social";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filter = searchParams.get("filter") || "global";
  const cursor = searchParams.get("cursor");
  const limit = 20;

  let authorIds: string[] | undefined;

  if (filter === "following") {
    const follows = await prisma.follow.findMany({
      where: { followerId: session.id },
      select: { followingId: true },
    });
    authorIds = follows.map((f) => f.followingId);
    if (authorIds.length === 0) {
      return NextResponse.json({ posts: [], nextCursor: null });
    }
  }

  const posts = await prisma.post.findMany({
    where: authorIds ? { authorId: { in: authorIds } } : undefined,
    include: {
      author: {
        include: {
          profile: true,
          followers: { where: { followerId: session.id }, select: { id: true } },
        },
      },
      likes: { where: { userId: session.id }, select: { userId: true } },
      _count: { select: { likes: true, comments: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  const hasMore = posts.length > limit;
  const items = hasMore ? posts.slice(0, limit) : posts;

  return NextResponse.json({
    posts: items.map((p) => ({
      ...formatPost({ ...p, likes: p.likes }, session.id),
      isFollowingAuthor: p.author.followers.length > 0,
      isOwnPost: p.authorId === session.id,
    })),
    nextCursor: hasMore ? items[items.length - 1].id : null,
  });
}
