import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";

config({ path: ".env.production.local" });

const direct =
  process.argv[2] ||
  process.env.DATABASE_URL ||
  process.env.DIRECT_URL;
if (!direct) {
  console.error("DATABASE_URL missing");
  process.exit(1);
}

const pooled = direct.replace("@db.prisma.io", "@pooled.db.prisma.io");

async function test(label, url) {
  const prisma = new PrismaClient({
    datasources: { db: { url } },
  });
  try {
    const count = await prisma.user.count();
    console.log(`${label}: OK users=${count}`);
    return true;
  } catch (e) {
    console.log(`${label}: FAIL`, e.code || "", e.message);
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

const directOk = await test("direct", direct);
const pooledOk = await test("pooled", pooled);

if (pooledOk) {
  console.log("\nUse pooled URL for DATABASE_URL runtime");
}
if (directOk) {
  console.log("Use direct URL for DIRECT_URL migrations");
}
