import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { userId } = await params;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");

  if (type !== "followers" && type !== "following") {
    return NextResponse.json(
      { error: "type must be followers or following" },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });

  if (!target?.profile) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const currentUserId = session.id;

  function formatPerson(
    person: {
      id: string;
      profile: {
        name: string;
        age: number;
        photoUrl: string;
        city: string;
        country: string;
        countryCode: string;
      } | null;
      followers: { id: string }[];
    } | null
  ) {
    if (!person?.profile) return null;

    return {
      id: person.id,
      name: person.profile.name,
      age: person.profile.age,
      photoUrl: person.profile.photoUrl,
      city: person.profile.city,
      country: person.profile.country,
      countryCode: person.profile.countryCode,
      isFollowing: person.followers.length > 0,
      isSelf: person.id === currentUserId,
    };
  }

  let users;

  if (type === "followers") {
    const follows = await prisma.follow.findMany({
      where: { followingId: userId },
      include: {
        follower: {
          include: {
            profile: true,
            followers: {
              where: { followerId: session.id },
              select: { id: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    users = follows.map((row) => formatPerson(row.follower)).filter(Boolean);
  } else {
    const follows = await prisma.follow.findMany({
      where: { followerId: userId },
      include: {
        following: {
          include: {
            profile: true,
            followers: {
              where: { followerId: session.id },
              select: { id: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    users = follows.map((row) => formatPerson(row.following)).filter(Boolean);
  }

  return NextResponse.json({
    type,
    users,
    ownerName: target.profile.name,
  });
}
