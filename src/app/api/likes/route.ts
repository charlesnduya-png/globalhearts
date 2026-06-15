import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createMatchIfMutual } from "@/lib/matching";

export const runtime = "nodejs";

const schema = z.object({
  toUserId: z.string(),
  action: z.enum(["like", "pass"]),
});

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { toUserId, action } = schema.parse(body);

    if (toUserId === session.id) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    if (action === "pass") {
      await prisma.pass.upsert({
        where: {
          fromUserId_toUserId: { fromUserId: session.id, toUserId },
        },
        create: { fromUserId: session.id, toUserId },
        update: {},
      });
      return NextResponse.json({ success: true, matched: false });
    }

    await prisma.like.upsert({
      where: {
        fromUserId_toUserId: { fromUserId: session.id, toUserId },
      },
      create: { fromUserId: session.id, toUserId },
      update: {},
    });

    const match = await createMatchIfMutual(session.id, toUserId);

    if (match) {
      const otherUser =
        match.userAId === session.id ? match.userB : match.userA;
      return NextResponse.json({
        success: true,
        matched: true,
        match: {
          id: match.id,
          name: otherUser.profile?.name,
          photoUrl: otherUser.profile?.photoUrl,
        },
      });
    }

    return NextResponse.json({ success: true, matched: false });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to process like" }, { status: 500 });
  }
}
