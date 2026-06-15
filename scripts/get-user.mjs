import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";

config({ path: ".env.vercel" });
const prisma = new PrismaClient();

const user = await prisma.user.findFirst({
  where: { email: { equals: "charlesnduya@gmail.com", mode: "insensitive" } },
  include: { profile: true, posts: true },
});
console.log(JSON.stringify(user, null, 2));
await prisma.$disconnect();
