import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parseJsonArray } from "@/lib/utils";
import { isUserOnline } from "@/lib/presence";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();

  const profiles = await prisma.profile.findMany({
    where: {
      isComplete: true,
      userId: { not: session.id },
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { city: { contains: query, mode: "insensitive" } },
              { country: { contains: query, mode: "insensitive" } },
              { bio: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      user: {
        include: {
          _count: { select: { followers: true, following: true, posts: true } },
          followers: { where: { followerId: session.id }, select: { id: true } },
        },
      },
    },
    orderBy: query ? { name: "asc" } : { createdAt: "desc" },
    take: query ? 30 : 50,
  });

  const users = profiles.map((p) => ({
    id: p.userId,
    name: p.name,
    age: p.age,
    bio: p.bio,
    city: p.city,
    country: p.country,
    countryCode: p.countryCode,
    photoUrl: p.photoUrl,
    interests: parseJsonArray(p.interests),
    languages: parseJsonArray(p.languages),
    followerCount: p.user._count.followers,
    followingCount: p.user._count.following,
    postCount: p.user._count.posts,
    isFollowing: p.user.followers.length > 0,
    isOnline: isUserOnline(p.user.lastActiveAt),
  }));

  return NextResponse.json({ users });
}
