import { config } from "dotenv";

config({ path: ".env.production.local" });

if (!process.env.DIRECT_URL) {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    console.error("DIRECT_URL and DATABASE_URL are missing — cannot run migrations.");
    process.exit(1);
  }

  process.env.DIRECT_URL = raw.includes("@pooled.db.prisma.io")
    ? raw.replace("@pooled.db.prisma.io", "@db.prisma.io")
    : raw;
}

console.log("Migration direct URL configured.");
