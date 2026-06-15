/** User is online if active within this window */
export const ONLINE_THRESHOLD_MS = 2 * 60 * 1000;

export function isUserOnline(lastActiveAt: Date | string | null | undefined): boolean {
  if (!lastActiveAt) return false;
  const ts = typeof lastActiveAt === "string" ? new Date(lastActiveAt).getTime() : lastActiveAt.getTime();
  return Date.now() - ts < ONLINE_THRESHOLD_MS;
}

export function onlineStatus(lastActiveAt: Date | string | null | undefined) {
  return {
    isOnline: isUserOnline(lastActiveAt),
    lastActiveAt: lastActiveAt ? new Date(lastActiveAt).toISOString() : null,
  };
}
