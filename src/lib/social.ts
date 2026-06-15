import { prisma } from "./prisma";

export function countryFlag(code: string): string {
  if (!code || code.length !== 2) return "🌍";
  return code
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

export function timeAgo(date: Date | string, locale = "en"): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  try {
    return new Date(date).toLocaleDateString(locale, {
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  } catch {
    return new Date(date).toLocaleDateString();
  }
}

export async function getPostWithMeta(postId: string, currentUserId?: string) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: {
      author: { include: { profile: true } },
      likes: true,
      comments: {
        include: { author: { include: { profile: true } } },
        orderBy: { createdAt: "asc" },
      },
      _count: { select: { likes: true, comments: true } },
    },
  });

  if (!post) return null;

  return formatPost(post, currentUserId);
}

export function formatPost(
  post: {
    id: string;
    content: string;
    imageUrl: string | null;
    mediaType?: string | null;
    musicUrl?: string | null;
    musicTitle?: string | null;
    musicArtist?: string | null;
    createdAt: Date;
    author: {
      id: string;
      profile: {
        name: string;
        photoUrl: string;
        city: string;
        country: string;
        countryCode: string;
      } | null;
    };
    likes: { userId: string }[];
    comments?: {
      id: string;
      content: string;
      createdAt: Date;
      author: {
        id: string;
        profile: { name: string; photoUrl: string } | null;
      };
    }[];
    _count: { likes: number; comments: number };
  },
  currentUserId?: string
) {
  const profile = post.author.profile;
  return {
    id: post.id,
    content: post.content,
    imageUrl: post.imageUrl,
    mediaType: post.mediaType || null,
    musicUrl: post.musicUrl || null,
    musicTitle: post.musicTitle || null,
    musicArtist: post.musicArtist || null,
    createdAt: post.createdAt,
    likeCount: post._count.likes,
    commentCount: post._count.comments,
    isLiked: currentUserId
      ? post.likes.some((l) => l.userId === currentUserId)
      : false,
    author: {
      id: post.author.id,
      name: profile?.name || "Unknown",
      photoUrl: profile?.photoUrl || "",
      city: profile?.city || "",
      country: profile?.country || "",
      countryCode: profile?.countryCode || "",
    },
    comments: post.comments?.map((c) => ({
      id: c.id,
      content: c.content,
      createdAt: c.createdAt,
      author: {
        id: c.author.id,
        name: c.author.profile?.name || "Unknown",
        photoUrl: c.author.profile?.photoUrl || "",
      },
    })),
  };
}
