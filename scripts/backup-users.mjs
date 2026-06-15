import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { put } from "@vercel/blob";

config({ path: ".env.vercel" });

const prisma = new PrismaClient();
const token = process.env.BLOB_READ_WRITE_TOKEN;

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

try {
  const users = await prisma.user.findMany({
    where: { NOT: { email: { in: Array.from(DEMO_EMAILS) } } },
    include: { profile: true },
    orderBy: { createdAt: "asc" },
  });

  const backup = {
    exportedAt: new Date().toISOString(),
    users: users.map((u) => ({
      email: u.email,
      passwordHash: u.passwordHash,
      createdAt: u.createdAt.toISOString(),
      profile: u.profile
        ? {
            name: u.profile.name,
            age: u.profile.age,
            gender: u.profile.gender,
            lookingFor: u.profile.lookingFor,
            bio: u.profile.bio,
            city: u.profile.city,
            country: u.profile.country,
            countryCode: u.profile.countryCode,
            latitude: u.profile.latitude,
            longitude: u.profile.longitude,
            photoUrl: u.profile.photoUrl,
            interests: u.profile.interests,
            languages: u.profile.languages,
            isComplete: u.profile.isComplete,
          }
        : null,
    })),
  };

  const json = JSON.stringify(backup, null, 2);

  if (token) {
    const blob = await put("backups/users-latest.json", json, {
      access: "public",
      token,
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
    console.log(`Backed up ${users.length} real user(s) to ${blob.url}`);
  } else {
    console.log(json);
  }
} catch (e) {
  console.error("Backup failed:", e instanceof Error ? e.message : e);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
