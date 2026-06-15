import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

const schema = z.object({
  content: z.string().min(1).max(500),
});

function formatComment(comment: {
  id: string;
  content: string;
  createdAt: Date;
  author: {
    id: string;
    profile: { name: string; photoUrl: string } | null;
  };
}) {
  return {
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt,
    author: {
      id: comment.author.id,
      name: comment.author.profile?.name || "Unknown",
      photoUrl: comment.author.profile?.photoUrl || "",
    },
  };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ postId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { postId } = await params;

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true },
  });

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const comments = await prisma.comment.findMany({
    where: { postId },
    include: { author: { include: { profile: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    comments: comments.map(formatComment),
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ postId: string }> }
) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { postId } = await params;

  try {
    const body = await request.json();
    const { content } = schema.parse(body);

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true },
    });

    const comment = await prisma.comment.create({
      data: { postId, authorId: session.id, content },
      include: { author: { include: { profile: true } } },
    });

    if (post) {
      await createNotification({
        userId: post.authorId,
        actorId: session.id,
        type: "comment",
        postId,
      });
    }

    return NextResponse.json({
      comment: formatComment(comment),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to add comment" }, { status: 500 });
  }
}
