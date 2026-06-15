import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";

config({ path: ".env.vercel" });

const prisma = new PrismaClient();

try {
  const media = await prisma.media.findMany({
    select: { userId: true, url: true, kind: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  console.log(`Media records: ${media.length}`);
  const byUser = new Map();
  for (const m of media) {
    byUser.set(m.userId, (byUser.get(m.userId) || 0) + 1);
  }
  for (const [userId, count] of byUser) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, profile: { select: { name: true } } },
    });
    console.log(
      `- ${user?.email ?? "MISSING USER"} (${user?.profile?.name ?? "?"}) | uploads=${count} | id=${userId}`
    );
  }
} catch (e) {
  console.error(e);
} finally {
  await prisma.$disconnect();
}
