import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { put, list } from "@vercel/blob";

config({ path: ".env.vercel" });

const prisma = new PrismaClient();
const token = process.env.BLOB_READ_WRITE_TOKEN;

function mediaTypeFromUrl(url) {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url) ? "video" : "image";
}

// Old production user IDs recovered from Vercel Blob storage
const OWNER_EMAIL = "charlesnduya@gmail.com";
const OLD_OWNER_IDS = [
  "cmqas0k3u0000jo048slxu6ii",
  "cmqb7vf7l0000il042w5o6gbw",
];

async function listBlobsForUser(userId) {
  const blobs = [];
  for (const prefix of ["post", "profile", "story"]) {
    const { blobs: found } = await list({ prefix: `${prefix}/${userId}/`, token });
    blobs.push(...found);
  }
  return blobs;
}

async function restorePosts(userId, email) {
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });
  if (!user) throw new Error(`User not found: ${email}`);

  const { blobs } = await list({ prefix: `post/${userId}/`, token });
  let created = 0;

  for (const blob of blobs.sort((a, b) => a.uploadedAt.getTime() - b.uploadedAt.getTime())) {
    const exists = await prisma.post.findFirst({
      where: { authorId: user.id, imageUrl: blob.url },
    });
    if (exists) continue;

    const type = mediaTypeFromUrl(blob.url);
    await prisma.post.create({
      data: {
        authorId: user.id,
        content: type === "video" ? "🎬" : "📷",
        imageUrl: blob.url,
        mediaType: type,
        createdAt: blob.uploadedAt,
      },
    });
    created++;
  }

  return created;
}

async function restoreProfilePhoto(userId, email) {
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    include: { profile: true },
  });
  if (!user?.profile) return false;

  const { blobs } = await list({ prefix: `profile/${userId}/`, token });
  if (!blobs.length) return false;

  const latest = blobs.sort(
    (a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime()
  )[0];

  await prisma.profile.update({
    where: { userId: user.id },
    data: { photoUrl: latest.url },
  });

  return true;
}

try {
  if (!token) throw new Error("BLOB_READ_WRITE_TOKEN missing");

  console.log(`Restoring content for ${OWNER_EMAIL}...\n`);

  let totalPosts = 0;
  for (const oldId of OLD_OWNER_IDS) {
    const posts = await restorePosts(oldId, OWNER_EMAIL);
    const photo = await restoreProfilePhoto(oldId, OWNER_EMAIL);
    console.log(`Old user ${oldId}: ${posts} posts restored, profile photo: ${photo}`);
    totalPosts += posts;
  }

  console.log(`\nTotal posts restored: ${totalPosts}`);
} catch (e) {
  console.error("Restore failed:", e instanceof Error ? e.message : e);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
