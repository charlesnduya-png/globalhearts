import { PrismaClient } from "@prisma/client";

const url = process.argv[2] || process.env.DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const prisma = new PrismaClient();

try {
  const count = await prisma.user.count();
  console.log("DB OK, users:", count);

  const demo = await prisma.user.findFirst({
    where: { email: { equals: "demo@globalhearts.com", mode: "insensitive" } },
  });
  console.log("Demo user:", demo ? "found" : "missing");
} catch (e) {
  console.error("DB FAIL:", e.message);
  console.error(e);
} finally {
  await prisma.$disconnect();
}
