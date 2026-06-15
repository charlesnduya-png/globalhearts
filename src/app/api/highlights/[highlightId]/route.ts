import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ highlightId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { highlightId } = await params;

  const highlight = await prisma.highlight.findUnique({
    where: { id: highlightId },
    select: { id: true, userId: true },
  });

  if (!highlight) {
    return NextResponse.json({ error: "Highlight not found" }, { status: 404 });
  }

  if (highlight.userId !== session.id) {
    return NextResponse.json(
      { error: "You can only delete your own highlights" },
      { status: 403 }
    );
  }

  await prisma.highlight.delete({ where: { id: highlightId } });

  return NextResponse.json({ success: true });
}
