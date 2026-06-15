import { NextResponse } from "next/server";
import { getSession, getSessionToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ user: null });
  }

  const token = await getSessionToken(request);
  return NextResponse.json({ user: session, token });
}
