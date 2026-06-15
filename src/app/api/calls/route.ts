import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const schema = z.object({
  calleeId: z.string(),
  callType: z.enum(["voice", "video"]).optional().default("voice"),
});

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { calleeId, callType } = schema.parse(body);

    if (calleeId === session.id) {
      return NextResponse.json({ error: "Cannot call yourself" }, { status: 400 });
    }

    const callee = await prisma.user.findUnique({
      where: { id: calleeId },
      include: { profile: true },
    });

    if (!callee) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await prisma.voiceCall.updateMany({
      where: {
        OR: [
          { callerId: session.id, status: "ringing" },
          { calleeId: session.id, status: "ringing" },
        ],
      },
      data: { status: "ended", endedAt: new Date() },
    });

    const call = await prisma.voiceCall.create({
      data: {
        callerId: session.id,
        calleeId,
        callType,
        status: "ringing",
      },
    });

    return NextResponse.json({
      call: {
        id: call.id,
        status: call.status,
        callType: call.callType,
        callee: {
          id: callee.id,
          name: callee.profile?.name || "Unknown",
          photoUrl: callee.profile?.photoUrl || "",
        },
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to start call" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const incoming = await prisma.voiceCall.findFirst({
    where: { calleeId: session.id, status: "ringing" },
    include: { caller: { include: { profile: true } } },
    orderBy: { createdAt: "desc" },
  });

  if (!incoming) {
    return NextResponse.json({ incoming: null });
  }

  return NextResponse.json({
    incoming: {
      id: incoming.id,
      status: incoming.status,
      callType: incoming.callType,
      offer: incoming.offer,
      iceCaller: incoming.iceCaller,
      caller: {
        id: incoming.caller.id,
        name: incoming.caller.profile?.name || "Unknown",
        photoUrl: incoming.caller.profile?.photoUrl || "",
      },
    },
  });
}
