import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { genderMatchesLookingFor } from "@/lib/matching";
import { formatDistance, getDistanceKm } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const myProfile = await prisma.profile.findUnique({
    where: { userId: session.id },
  });

  if (!myProfile?.isComplete) {
    return NextResponse.json({ error: "Complete your profile first" }, { status: 400 });
  }

  const [likesSent, likesReceived] = await Promise.all([
    prisma.like.findMany({
      where: { fromUserId: session.id },
      select: { toUserId: true },
    }),
    prisma.like.findMany({
      where: { toUserId: session.id },
      select: { fromUserId: true },
    }),
  ]);

  const excludedIds = new Set([
    session.id,
    ...likesSent.map((l) => l.toUserId),
    ...likesReceived.map((l) => l.fromUserId),
  ]);

  const candidates = await prisma.profile.findMany({
    where: {
      isComplete: true,
      userId: { notIn: Array.from(excludedIds) },
    },
    take: 50,
  });

  const filtered = candidates.filter(
    (p) =>
      genderMatchesLookingFor(p.gender, myProfile.lookingFor) &&
      genderMatchesLookingFor(myProfile.gender, p.lookingFor)
  );

  const profiles = filtered.map((p) => {
    let distance: string | undefined;
    if (
      myProfile.latitude != null &&
      myProfile.longitude != null &&
      p.latitude != null &&
      p.longitude != null
    ) {
      const km = getDistanceKm(
        myProfile.latitude,
        myProfile.longitude,
        p.latitude,
        p.longitude
      );
      distance = formatDistance(km);
    }

    return {
      id: p.id,
      userId: p.userId,
      name: p.name,
      age: p.age,
      bio: p.bio,
      city: p.city,
      country: p.country,
      photoUrl: p.photoUrl,
      interests: p.interests,
      languages: p.languages,
      distance,
    };
  });

  return NextResponse.json({ profiles });
}
