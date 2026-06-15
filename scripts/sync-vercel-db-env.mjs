import { config } from "dotenv";
import { execSync } from "child_process";
import { readFileSync } from "fs";

config({ path: ".env.production.local" });

function deriveUrls(raw) {
  const direct = raw.includes("@pooled.db.prisma.io")
    ? raw.replace("@pooled.db.prisma.io", "@db.prisma.io")
    : raw;

  let pooled = direct.replace("@db.prisma.io", "@pooled.db.prisma.io");
  const url = new URL(pooled.replace("postgres://", "postgresql://"));
  url.searchParams.set("sslmode", "require");
  url.searchParams.set("connection_limit", "1");
  pooled = url.toString().replace("postgresql://", "postgres://");

  return { direct, pooled };
}

const source = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!source) {
  console.error("Missing DATABASE_URL in .env.production.local");
  process.exit(1);
}

const { direct, pooled } = deriveUrls(source);

function setVercelEnv(name, value) {
  try {
    execSync(`npx vercel env rm ${name} production --yes`, {
      stdio: "pipe",
      encoding: "utf8",
    });
  } catch {
    // env var may not exist yet
  }

  execSync(`npx vercel env add ${name} production`, {
    input: value,
    stdio: ["pipe", "pipe", "inherit"],
    encoding: "utf8",
  });
  console.log(`Updated Vercel env: ${name}`);
}

setVercelEnv("DATABASE_URL", pooled);
setVercelEnv("DIRECT_URL", direct);

console.log("Done. Redeploy with: npx vercel --prod --yes");
