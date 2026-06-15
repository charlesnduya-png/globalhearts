import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

function formatUser(
  user: {
    id: string;
    profile: {
      name: string;
      age: number;
      photoUrl: string;
      city: string;
      country: string;
      countryCode: string;
    } | null;
  } | null
) {
  if (!user?.profile) return null;
  return {
    id: user.id,
    name: user.profile.name,
    age: user.profile.age,
    photoUrl: user.profile.photoUrl,
    city: user.profile.city,
    country: user.profile.country,
    countryCode: user.profile.countryCode,
  };
}

function formatDateRequest(
  request: {
    id: string;
    fromUserId: string;
    toUserId: string;
    status: string;
    message: string;
    meetingPlace: string | null;
    meetingCountry: string | null;
    meetingTime: Date | null;
    createdAt: Date;
    updatedAt: Date;
    fromUser: {
      id: string;
      profile: {
        name: string;
        age: number;
        photoUrl: string;
        city: string;
        country: string;
        countryCode: string;
      } | null;
    };
    toUser: {
      id: string;
      profile: {
        name: string;
        age: number;
        photoUrl: string;
        city: string;
        country: string;
        countryCode: string;
      } | null;
    };
  },
  currentUserId: string
) {
  return {
    id: request.id,
    status: request.status,
    message: request.message,
    meetingPlace: request.meetingPlace,
    meetingCountry: request.meetingCountry,
    meetingTime: request.meetingTime,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
    isIncoming: request.toUserId === currentUserId,
    isOutgoing: request.fromUserId === currentUserId,
    fromUser: formatUser(request.fromUser),
    toUser: formatUser(request.toUser),
    otherUser: formatUser(
      request.fromUserId === currentUserId ? request.toUser : request.fromUser
    ),
  };
}

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requests = await prisma.dateRequest.findMany({
    where: {
      OR: [{ fromUserId: session.id }, { toUserId: session.id }],
      status: { in: ["pending", "accepted"] },
    },
    include: {
      fromUser: { include: { profile: true } },
      toUser: { include: { profile: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const formatted = requests.map((r) => formatDateRequest(r, session.id));

  return NextResponse.json({
    incoming: formatted.filter((r) => r.isIncoming && r.status === "pending"),
    outgoing: formatted.filter((r) => r.isOutgoing && r.status === "pending"),
    accepted: formatted.filter((r) => r.status === "accepted"),
    pendingCount: formatted.filter(
      (r) => r.isIncoming && r.status === "pending"
    ).length,
  });
}

const createSchema = z.object({
  toUserId: z.string(),
  message: z.string().max(300).optional(),
});

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { toUserId, message } = createSchema.parse(body);

    if (toUserId === session.id) {
      return NextResponse.json(
        { error: "You cannot request a date with yourself" },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: toUserId },
      include: { profile: true },
    });

    if (!target?.profile?.isComplete) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const existing = await prisma.dateRequest.findFirst({
      where: {
        OR: [
          { fromUserId: session.id, toUserId, status: { in: ["pending", "accepted"] } },
          { fromUserId: toUserId, toUserId: session.id, status: { in: ["pending", "accepted"] } },
        ],
      },
    });

    if (existing) {
      if (existing.status === "accepted") {
        return NextResponse.json(
          { error: "You already have an accepted date with this person" },
          { status: 400 }
        );
      }
      if (existing.fromUserId === session.id) {
        return NextResponse.json(
          { error: "You already sent a date request to this person" },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "This person already sent you a date request — check Date tab" },
        { status: 400 }
      );
    }

    const dateRequest = await prisma.dateRequest.create({
      data: {
        fromUserId: session.id,
        toUserId,
        message: message?.trim() || "",
      },
      include: {
        fromUser: { include: { profile: true } },
        toUser: { include: { profile: true } },
      },
    });

    await createNotification({
      userId: toUserId,
      actorId: session.id,
      type: "date_request",
    });

    return NextResponse.json({
      request: formatDateRequest(dateRequest, session.id),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Date request error:", error);
    return NextResponse.json({ error: "Failed to send date request" }, { status: 500 });
  }
}
