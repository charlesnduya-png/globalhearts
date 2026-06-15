import { prisma } from "./prisma";

export type NotificationType =
  | "follow"
  | "like"
  | "comment"
  | "date_request"
  | "date_accepted"
  | "date_scheduled";

export async function createNotification({
  userId,
  actorId,
  type,
  postId,
}: {
  userId: string;
  actorId: string;
  type: NotificationType;
  postId?: string;
}) {
  if (userId === actorId) return;

  await prisma.notification.create({
    data: {
      userId,
      actorId,
      type,
      postId: postId ?? null,
    },
  });
}

export function formatNotificationMessage(
  type: string,
  actorName: string
): string {
  switch (type) {
    case "follow":
      return `${actorName} started following you`;
    case "like":
      return `${actorName} liked your post`;
    case "comment":
      return `${actorName} commented on your post`;
    case "date_request":
      return `${actorName} sent you a date request`;
    case "date_accepted":
      return `${actorName} accepted your date request`;
    case "date_scheduled":
      return `${actorName} scheduled your date`;
    default:
      return `${actorName} interacted with you`;
  }
}
