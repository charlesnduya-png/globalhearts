import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ callId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { callId } = await params;

  const call = await prisma.voiceCall.findUnique({
    where: { id: callId },
    include: {
      caller: { include: { profile: true } },
      callee: { include: { profile: true } },
    },
  });

  if (!call || (call.callerId !== session.id && call.calleeId !== session.id)) {
    return NextResponse.json({ error: "Call not found" }, { status: 404 });
  }

  const isCaller = call.callerId === session.id;
  const otherUser = isCaller ? call.callee : call.caller;

  return NextResponse.json({
    call: {
      id: call.id,
      status: call.status,
      callType: call.callType,
      isCaller,
      offer: call.offer,
      answer: call.answer,
      iceCaller: call.iceCaller,
      iceCallee: call.iceCallee,
      otherUser: {
        id: otherUser.id,
        name: otherUser.profile?.name || "Unknown",
        photoUrl: otherUser.profile?.photoUrl || "",
      },
    },
  });
}

const patchSchema = z.object({
  action: z.enum(["offer", "answer", "ice", "accept", "decline", "end"]),
  offer: z.string().optional(),
  answer: z.string().optional(),
  candidate: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ callId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { callId } = await params;

  const call = await prisma.voiceCall.findUnique({ where: { id: callId } });

  if (!call || (call.callerId !== session.id && call.calleeId !== session.id)) {
    return NextResponse.json({ error: "Call not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const data = patchSchema.parse(body);
    const isCaller = call.callerId === session.id;

    switch (data.action) {
      case "offer":
        if (!isCaller || !data.offer) break;
        await prisma.voiceCall.update({
          where: { id: callId },
          data: { offer: data.offer },
        });
        break;

      case "answer":
        if (isCaller || !data.answer) break;
        await prisma.voiceCall.update({
          where: { id: callId },
          data: { answer: data.answer, status: "active" },
        });
        break;

      case "ice":
        if (!data.candidate) break;
        const field = isCaller ? "iceCaller" : "iceCallee";
        const existing = call[field];
        let list: object[] = [];
        try {
          list = JSON.parse(existing);
        } catch {
          list = [];
        }
        list.push(JSON.parse(data.candidate));
        await prisma.voiceCall.update({
          where: { id: callId },
          data: { [field]: JSON.stringify(list) },
        });
        break;

      case "accept":
        if (isCaller) break;
        await prisma.voiceCall.update({
          where: { id: callId },
          data: { status: "active" },
        });
        break;

      case "decline":
        if (isCaller) break;
        await prisma.voiceCall.update({
          where: { id: callId },
          data: { status: "declined", endedAt: new Date() },
        });
        break;

      case "end":
        await prisma.voiceCall.update({
          where: { id: callId },
          data: { status: "ended", endedAt: new Date() },
        });
        break;
    }

    const updated = await prisma.voiceCall.findUnique({ where: { id: callId } });
    return NextResponse.json({ call: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to update call" }, { status: 500 });
  }
}
