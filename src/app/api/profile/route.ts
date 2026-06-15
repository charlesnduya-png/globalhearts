import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, refreshSessionResponse } from "@/lib/auth";
import { findCountry } from "@/lib/countries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().min(2).max(50),
  age: z.number().int().min(18).max(100),
  gender: z.string(),
  lookingFor: z.string(),
  bio: z.string().max(500).optional(),
  city: z.string().min(1),
  country: z.string().min(1),
  photoUrl: z.string().min(1),
  interests: z.array(z.string()).max(10),
  languages: z.array(z.string()).max(5),
});

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: session.id },
  });

  return NextResponse.json({ profile });
}

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = schema.parse(body);

    const countryData = findCountry(data.country);
    if (!countryData) {
      return NextResponse.json(
        { error: "Please select a valid country from the list" },
        { status: 400 }
      );
    }

    const profile = await prisma.profile.upsert({
      where: { userId: session.id },
      create: {
        userId: session.id,
        ...data,
        country: countryData.name,
        countryCode: countryData.code,
        latitude: countryData.lat,
        longitude: countryData.lng,
        interests: JSON.stringify(data.interests),
        languages: JSON.stringify(data.languages),
        isComplete: true,
      },
      update: {
        ...data,
        country: countryData.name,
        countryCode: countryData.code,
        latitude: countryData.lat,
        longitude: countryData.lng,
        interests: JSON.stringify(data.interests),
        languages: JSON.stringify(data.languages),
        isComplete: true,
      },
    });

    return refreshSessionResponse(session.id, { profile, success: true }, true);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Profile save error:", error);
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 });
  }
}
