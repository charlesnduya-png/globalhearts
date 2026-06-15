import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { findCountry } from "@/lib/countries";

const actionSchema = z.object({
  action: z.enum(["accept", "decline"]),
});

const scheduleSchema = z.object({
  meetingPlace: z.string().min(1).max(200),
  meetingCountry: z.string().min(1),
  meetingTime: z.string().min(1),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ requestId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { requestId } = await params;

  const dateRequest = await prisma.dateRequest.findUnique({
    where: { id: requestId },
  });

  if (!dateRequest) {
    return NextResponse.json({ error: "Date request not found" }, { status: 404 });
  }

  try {
    const body = await request.json();

    if (body.meetingPlace !== undefined) {
      if (dateRequest.status !== "accepted") {
        return NextResponse.json(
          { error: "Can only schedule accepted dates" },
          { status: 400 }
        );
      }

      if (
        dateRequest.fromUserId !== session.id &&
        dateRequest.toUserId !== session.id
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const data = scheduleSchema.parse(body);
      const country = findCountry(data.meetingCountry);
      if (!country) {
        return NextResponse.json(
          { error: "Please select a valid country" },
          { status: 400 }
        );
      }

      const meetingTime = new Date(data.meetingTime);
      if (Number.isNaN(meetingTime.getTime())) {
        return NextResponse.json({ error: "Invalid date and time" }, { status: 400 });
      }

      const updated = await prisma.dateRequest.update({
        where: { id: requestId },
        data: {
          meetingPlace: data.meetingPlace.trim(),
          meetingCountry: country.name,
          meetingTime,
        },
        include: {
          fromUser: { include: { profile: true } },
          toUser: { include: { profile: true } },
        },
      });

      const notifyUserId =
        session.id === updated.fromUserId ? updated.toUserId : updated.fromUserId;

      await createNotification({
        userId: notifyUserId,
        actorId: session.id,
        type: "date_scheduled",
      });

      return NextResponse.json({ request: updated });
    }

    const { action } = actionSchema.parse(body);

    if (dateRequest.toUserId !== session.id) {
      return NextResponse.json(
        { error: "Only the recipient can accept or decline" },
        { status: 403 }
      );
    }

    if (dateRequest.status !== "pending") {
      return NextResponse.json(
        { error: "This request has already been answered" },
        { status: 400 }
      );
    }

    if (action === "decline") {
      await prisma.dateRequest.update({
        where: { id: requestId },
        data: { status: "declined" },
      });
      return NextResponse.json({ success: true, status: "declined" });
    }

    const updated = await prisma.dateRequest.update({
      where: { id: requestId },
      data: { status: "accepted" },
      include: {
        fromUser: { include: { profile: true } },
        toUser: { include: { profile: true } },
      },
    });

    await createNotification({
      userId: updated.fromUserId,
      actorId: session.id,
      type: "date_accepted",
    });

    return NextResponse.json({ success: true, status: "accepted", request: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Date request update error:", error);
    return NextResponse.json({ error: "Failed to update date request" }, { status: 500 });
  }
}
