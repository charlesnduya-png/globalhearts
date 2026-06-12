import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { COUNTRIES } from "@/lib/constants";

const schema = z.object({
  name: z.string().min(2).max(50),
  age: z.number().int().min(18).max(100),
  gender: z.string(),
  lookingFor: z.string(),
  bio: z.string().max(500).optional(),
  city: z.string().min(1),
  country: z.string().min(1),
  photoUrl: z.string().url(),
  interests: z.array(z.string()).max(10),
  languages: z.array(z.string()).max(5),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: session.id },
  });

  return NextResponse.json({ profile });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = schema.parse(body);

    const countryData = COUNTRIES.find((c) => c.name === data.country);

    const profile = await prisma.profile.upsert({
      where: { userId: session.id },
      create: {
        userId: session.id,
        ...data,
        countryCode: countryData?.code || "",
        latitude: countryData?.lat,
        longitude: countryData?.lng,
        interests: JSON.stringify(data.interests),
        languages: JSON.stringify(data.languages),
        isComplete: true,
      },
      update: {
        ...data,
        countryCode: countryData?.code || "",
        latitude: countryData?.lat,
        longitude: countryData?.lng,
        interests: JSON.stringify(data.interests),
        languages: JSON.stringify(data.languages),
        isComplete: true,
      },
    });

    return NextResponse.json({ profile });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 });
  }
}
