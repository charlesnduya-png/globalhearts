import { config } from "dotenv";
import { readFileSync, existsSync } from "fs";

config({ path: ".env.production.local" });

function deriveUrls(raw) {
  if (!raw) throw new Error("DATABASE_URL missing in .env.production.local");

  const direct = raw.includes("@pooled.db.prisma.io")
    ? raw.replace("@pooled.db.prisma.io", "@db.prisma.io")
    : raw.replace("@db.prisma.io", "@db.prisma.io");

  let pooled = direct.replace("@db.prisma.io", "@pooled.db.prisma.io");
  const url = new URL(pooled.replace("postgres://", "postgresql://"));
  url.searchParams.set("sslmode", "require");
  url.searchParams.set("connection_limit", "1");
  pooled = url.toString().replace("postgresql://", "postgres://");

  return { direct, pooled };
}

const source = process.env.DIRECT_URL || process.env.DATABASE_URL;
const { direct, pooled } = deriveUrls(source);

console.log("DIRECT_URL=" + direct);
console.log("DATABASE_URL=" + pooled);

if (process.argv.includes("--write-env")) {
  const path = ".env.production.local";
  let content = existsSync(path) ? readFileSync(path, "utf8") : "";
  const lines = content
    .split("\n")
    .filter((line) => !line.startsWith("DATABASE_URL=") && !line.startsWith("DIRECT_URL="));
  lines.push(`DIRECT_URL="${direct}"`);
  lines.push(`DATABASE_URL="${pooled}"`);
  const { writeFileSync } = await import("fs");
  writeFileSync(path, lines.filter(Boolean).join("\n") + "\n");
  console.log("Updated .env.production.local");
}
