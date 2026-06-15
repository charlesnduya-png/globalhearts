import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parseJsonArray } from "@/lib/utils";
import { formatPost } from "@/lib/social";
import { isUserOnline } from "@/lib/presence";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { userId } = await params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      posts: {
        include: {
          author: { include: { profile: true } },
          likes: { where: { userId: session.id }, select: { userId: true } },
          _count: { select: { likes: true, comments: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      _count: { select: { followers: true, following: true, posts: true } },
      followers: { where: { followerId: session.id }, select: { id: true } },
    },
  });

  if (!user?.profile) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.profile.name,
      age: user.profile.age,
      bio: user.profile.bio,
      city: user.profile.city,
      country: user.profile.country,
      countryCode: user.profile.countryCode,
      photoUrl: user.profile.photoUrl,
      interests: parseJsonArray(user.profile.interests),
      languages: parseJsonArray(user.profile.languages),
      followerCount: user._count.followers,
      followingCount: user._count.following,
      postCount: user._count.posts,
      isFollowing: user.followers.length > 0,
      isSelf: user.id === session.id,
      isOnline: isUserOnline(user.lastActiveAt),
    },
    posts: user.posts.map((p) => ({
      ...formatPost({ ...p, likes: p.likes }, session.id),
      isOwnPost: user.id === session.id,
    })),
  });
}
