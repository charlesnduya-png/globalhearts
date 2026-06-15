import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";

const sourceUrl = process.argv[2] || process.env.SOURCE_DATABASE_URL;
if (!sourceUrl) {
  console.error("Usage: SOURCE_DATABASE_URL=... node scripts/migrate-database.mjs");
  console.error("   or: node scripts/migrate-database.mjs <source-postgres-url>");
  process.exit(1);
}

config({ path: ".env.vercel" });
const targetUrl = process.env.DATABASE_URL;
if (!targetUrl) {
  console.error("TARGET DATABASE_URL missing — run: npx vercel env pull .env.vercel --environment=production");
  process.exit(1);
}

const source = new PrismaClient({ datasources: { db: { url: sourceUrl } } });
const target = new PrismaClient({ datasources: { db: { url: targetUrl } } });

const DEMO_EMAILS = new Set(
  [
    "demo@globalhearts.com",
    "yuki@example.com",
    "sophie@example.com",
    "marco@example.com",
    "amara@example.com",
    "lucas@example.com",
    "priya@example.com",
    "emma@example.com",
    "chen@example.com",
    "isabella@example.com",
    "james@example.com",
    "fatima@example.com",
  ].map((e) => e.toLowerCase())
);

async function migrateUsers() {
  const users = await source.user.findMany({
    include: { profile: true },
    orderBy: { createdAt: "asc" },
  });

  let restored = 0;
  let skipped = 0;

  for (const user of users) {
    const email = user.email.toLowerCase();
    if (DEMO_EMAILS.has(email)) {
      skipped++;
      continue;
    }

    const existing = await target.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });

    if (existing) {
      await target.user.update({
        where: { id: existing.id },
        data: {
          passwordHash: user.passwordHash,
          createdAt: user.createdAt,
        },
      });

      if (user.profile) {
        await target.profile.upsert({
          where: { userId: existing.id },
          create: {
            userId: existing.id,
            name: user.profile.name,
            age: user.profile.age,
            gender: user.profile.gender,
            lookingFor: user.profile.lookingFor,
            bio: user.profile.bio,
            city: user.profile.city,
            country: user.profile.country,
            countryCode: user.profile.countryCode,
            latitude: user.profile.latitude,
            longitude: user.profile.longitude,
            photoUrl: user.profile.photoUrl,
            interests: user.profile.interests,
            languages: user.profile.languages,
            isComplete: user.profile.isComplete,
          },
          update: {
            name: user.profile.name,
            age: user.profile.age,
            gender: user.profile.gender,
            lookingFor: user.profile.lookingFor,
            bio: user.profile.bio,
            city: user.profile.city,
            country: user.profile.country,
            countryCode: user.profile.countryCode,
            latitude: user.profile.latitude,
            longitude: user.profile.longitude,
            photoUrl: user.profile.photoUrl,
            interests: user.profile.interests,
            languages: user.profile.languages,
            isComplete: user.profile.isComplete,
          },
        });
      }

      console.log(`Updated existing account: ${email}`);
      restored++;
      continue;
    }

    const created = await target.user.create({
      data: {
        email: user.email,
        passwordHash: user.passwordHash,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        profile: user.profile
          ? {
              create: {
                name: user.profile.name,
                age: user.profile.age,
                gender: user.profile.gender,
                lookingFor: user.profile.lookingFor,
                bio: user.profile.bio,
                city: user.profile.city,
                country: user.profile.country,
                countryCode: user.profile.countryCode,
                latitude: user.profile.latitude,
                longitude: user.profile.longitude,
                photoUrl: user.profile.photoUrl,
                interests: user.profile.interests,
                languages: user.profile.languages,
                isComplete: user.profile.isComplete,
              },
            }
          : undefined,
      },
    });

    console.log(`Restored account: ${email} (new id ${created.id}, was ${user.id})`);
    restored++;
  }

  return { restored, skipped, total: users.length };
}

async function migratePosts() {
  const posts = await source.post.findMany({
    include: { author: { select: { email: true } } },
    orderBy: { createdAt: "asc" },
  });

  let count = 0;
  for (const post of posts) {
    const email = post.author.email.toLowerCase();
    if (DEMO_EMAILS.has(email)) continue;

    const author = await target.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });
    if (!author) continue;

    const exists = await target.post.findFirst({
      where: {
        authorId: author.id,
        content: post.content,
        createdAt: post.createdAt,
      },
    });
    if (exists) continue;

    await target.post.create({
      data: {
        authorId: author.id,
        content: post.content,
        imageUrl: post.imageUrl,
        mediaType: post.mediaType,
        createdAt: post.createdAt,
      },
    });
    count++;
  }
  return count;
}

try {
  console.log("Connecting to source database...");
  const sourceCount = await source.user.count();
  console.log(`Source database has ${sourceCount} users\n`);

  const { restored, skipped, total } = await migrateUsers();
  const posts = await migratePosts();

  console.log(`\nDone.`);
  console.log(`Users in source: ${total}`);
  console.log(`Restored/updated: ${restored}`);
  console.log(`Skipped demo accounts: ${skipped}`);
  console.log(`Posts migrated: ${posts}`);
} catch (e) {
  console.error("Migration failed:", e instanceof Error ? e.message : e);
  process.exit(1);
} finally {
  await source.$disconnect();
  await target.$disconnect();
}
