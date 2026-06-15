import { prisma } from "./prisma";

export function normalizeMatchUsers(userAId: string, userBId: string) {
  return userAId < userBId
    ? { userAId, userBId }
    : { userAId: userBId, userBId: userAId };
}

export async function createMatchIfMutual(fromUserId: string, toUserId: string) {
  const reciprocal = await prisma.like.findUnique({
    where: {
      fromUserId_toUserId: { fromUserId: toUserId, toUserId: fromUserId },
    },
  });

  if (!reciprocal) return null;

  const { userAId, userBId } = normalizeMatchUsers(fromUserId, toUserId);

  return prisma.match.upsert({
    where: { userAId_userBId: { userAId, userBId } },
    create: { userAId, userBId },
    update: {},
    include: {
      userA: { include: { profile: true } },
      userB: { include: { profile: true } },
    },
  });
}

export function genderMatchesLookingFor(
  profileGender: string,
  lookingFor: string
): boolean {
  if (lookingFor === "Everyone") return true;
  if (lookingFor === "Women") {
    return profileGender === "Woman" || profileGender === "Non-binary";
  }
  if (lookingFor === "Men") {
    return profileGender === "Man" || profileGender === "Non-binary";
  }
  return false;
}
