import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isUserOnline } from "@/lib/presence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: session.id },
    data: { lastActiveAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const ids = searchParams
    .get("ids")
    ?.split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (!ids?.length) {
    return NextResponse.json({ error: "ids required" }, { status: 400 });
  }

  const users = await prisma.user.findMany({
    where: { id: { in: ids.slice(0, 50) } },
    select: { id: true, lastActiveAt: true },
  });

  const presence: Record<string, { isOnline: boolean; lastActiveAt: string | null }> = {};
  for (const user of users) {
    presence[user.id] = {
      isOnline: isUserOnline(user.lastActiveAt),
      lastActiveAt: user.lastActiveAt?.toISOString() ?? null,
    };
  }

  return NextResponse.json({ presence });
}
