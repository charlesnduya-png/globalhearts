import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const STORY_HOURS = 24;

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  const stories = await prisma.story.findMany({
    where: { expiresAt: { gt: now } },
    include: { author: { include: { profile: true } } },
    orderBy: { createdAt: "desc" },
  });

  const grouped = new Map<
    string,
    {
      user: {
        id: string;
        name: string;
        photoUrl: string;
        isSelf: boolean;
      };
      stories: {
        id: string;
        imageUrl: string;
        caption: string;
        musicUrl: string | null;
        musicTitle: string | null;
        musicArtist: string | null;
        createdAt: Date;
        expiresAt: Date;
      }[];
      hasUnviewed: boolean;
    }
  >();

  for (const story of stories) {
    const authorId = story.authorId;
    if (!grouped.has(authorId)) {
      grouped.set(authorId, {
        user: {
          id: authorId,
          name: story.author.profile?.name || "Unknown",
          photoUrl: story.author.profile?.photoUrl || "",
          isSelf: authorId === session.id,
        },
        stories: [],
        hasUnviewed: authorId !== session.id,
      });
    }
    grouped.get(authorId)!.stories.push({
      id: story.id,
      imageUrl: story.imageUrl,
      caption: story.caption,
      musicUrl: story.musicUrl,
      musicTitle: story.musicTitle,
      musicArtist: story.musicArtist,
      createdAt: story.createdAt,
      expiresAt: story.expiresAt,
    });
  }

  const users = Array.from(grouped.values()).sort((a, b) => {
    if (a.user.isSelf) return -1;
    if (b.user.isSelf) return 1;
    return 0;
  });

  return NextResponse.json({ users });
}

const postSchema = z.object({
  imageUrl: z.string().min(1),
  caption: z.string().max(200).optional(),
  musicUrl: z.string().min(1).optional().nullable(),
  musicTitle: z.string().max(80).optional().nullable(),
  musicArtist: z.string().max(80).optional().nullable(),
});

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { imageUrl, caption, musicUrl, musicTitle, musicArtist } = postSchema.parse(body);

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + STORY_HOURS);

    const story = await prisma.story.create({
      data: {
        authorId: session.id,
        imageUrl,
        caption: caption || "",
        musicUrl: musicUrl || null,
        musicTitle: musicTitle || null,
        musicArtist: musicArtist || null,
        expiresAt,
      },
      include: { author: { include: { profile: true } } },
    });

    return NextResponse.json({
      story: {
        id: story.id,
        imageUrl: story.imageUrl,
        caption: story.caption,
        musicUrl: story.musicUrl,
        musicTitle: story.musicTitle,
        musicArtist: story.musicArtist,
        createdAt: story.createdAt,
        expiresAt: story.expiresAt,
        author: {
          id: story.author.id,
          name: story.author.profile?.name || "Unknown",
          photoUrl: story.author.profile?.photoUrl || "",
        },
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create story" }, { status: 500 });
  }
}
