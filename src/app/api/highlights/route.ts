import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const MAX_HIGHLIGHTS = 12;
const MAX_ITEMS = 20;

const createSchema = z.object({
  title: z.string().min(1).max(30),
  coverUrl: z.string().min(1),
  items: z
    .array(
      z.object({
        imageUrl: z.string().min(1),
        caption: z.string().max(200).optional(),
      })
    )
    .min(1)
    .max(MAX_ITEMS),
});

function formatHighlight(
  highlight: {
    id: string;
    title: string;
    coverUrl: string;
    createdAt: Date;
    items: {
      id: string;
      imageUrl: string;
      caption: string;
      sortOrder: number;
    }[];
  },
  isSelf: boolean
) {
  return {
    id: highlight.id,
    title: highlight.title,
    coverUrl: highlight.coverUrl,
    itemCount: highlight.items.length,
    createdAt: highlight.createdAt,
    isSelf,
    items: highlight.items
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => ({
        id: item.id,
        imageUrl: item.imageUrl,
        caption: item.caption,
      })),
  };
}

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");

  if (!userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const highlights = await prisma.highlight.findMany({
    where: { userId },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  const isSelf = userId === session.id;

  return NextResponse.json({
    highlights: highlights.map((h) => formatHighlight(h, isSelf)),
  });
}

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = createSchema.parse(body);

    const count = await prisma.highlight.count({
      where: { userId: session.id },
    });

    if (count >= MAX_HIGHLIGHTS) {
      return NextResponse.json(
        { error: `You can have up to ${MAX_HIGHLIGHTS} highlights` },
        { status: 400 }
      );
    }

    const highlight = await prisma.highlight.create({
      data: {
        userId: session.id,
        title: data.title.trim(),
        coverUrl: data.coverUrl,
        items: {
          create: data.items.map((item, index) => ({
            imageUrl: item.imageUrl,
            caption: item.caption?.trim() || "",
            sortOrder: index,
          })),
        },
      },
      include: {
        items: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json({
      highlight: formatHighlight(highlight, true),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Create highlight error:", error);
    return NextResponse.json({ error: "Failed to create highlight" }, { status: 500 });
  }
}
