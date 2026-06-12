export function normalizeConversationUsers(userAId: string, userBId: string) {
  return userAId < userBId
    ? { userAId, userBId }
    : { userAId: userBId, userBId: userAId };
}

export function getOtherUserId(
  conv: { userAId: string; userBId: string },
  currentUserId: string
) {
  return conv.userAId === currentUserId ? conv.userBId : conv.userAId;
}
