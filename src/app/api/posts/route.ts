import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatPost } from "@/lib/social";

const schema = z
  .object({
    content: z.string().max(5000).optional(),
    imageUrl: z.string().min(1).optional().nullable(),
    mediaType: z.enum(["image", "video"]).optional().nullable(),
    musicUrl: z.string().min(1).optional().nullable(),
    musicTitle: z.string().max(80).optional().nullable(),
    musicArtist: z.string().max(80).optional().nullable(),
  })
  .refine((d) => (d.content && d.content.trim()) || d.imageUrl, {
    message: "Add some text, a photo, or a video",
  });

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = schema.parse(body);

    const post = await prisma.post.create({
      data: {
        authorId: session.id,
        content: data.content?.trim() || (data.mediaType === "video" ? "🎬" : "📷"),
        imageUrl: data.imageUrl || null,
        mediaType: data.mediaType || (data.imageUrl ? "image" : null),
        musicUrl: data.musicUrl || null,
        musicTitle: data.musicTitle || null,
        musicArtist: data.musicArtist || null,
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
