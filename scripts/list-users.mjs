import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";

config({ path: ".env.vercel" });

const prisma = new PrismaClient();

try {
  const users = await prisma.user.findMany({
    select: {
      email: true,
      createdAt: true,
      profile: { select: { name: true, isComplete: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  console.log(`Users in production DB: ${users.length}\n`);
  for (const u of users) {
    console.log(
      `- ${u.email} | ${u.profile?.name ?? "(no profile)"} | complete=${u.profile?.isComplete ?? false} | ${u.createdAt.toISOString()}`
    );
  }
} catch (e) {
  console.error("Error:", e instanceof Error ? e.message : e);
} finally {
  await prisma.$disconnect();
}
