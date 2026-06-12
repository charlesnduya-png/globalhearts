import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatPost } from "@/lib/social";

const schema = z.object({
  content: z.string().min(1).max(2000),
  imageUrl: z.string().url().optional().nullable(),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = schema.parse(body);

    const post = await prisma.post.create({
      data: {
        authorId: session.id,
        content: data.content,
        imageUrl: data.imageUrl || null,
      },
      include: {
        author: { include: { profile: true } },
        likes: true,
        _count: { select: { likes: true, comments: true } },
      },
    });

    return NextResponse.json({ post: formatPost(post, session.id) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create post" }, { status: 500 });
  }
}
