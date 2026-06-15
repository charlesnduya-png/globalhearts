export const LIVE_REFRESH_EVENT = "gh:live-refresh";

/** Global tick for pages that want to stay in sync */
export const LIVE_REFRESH_MS = 8_000;

export const ROOM_SIGNAL_MS = 350;
export const ROOM_STATE_MS = 900;

export const CHAT_POLL_MS = 2_000;
export const CONVERSATIONS_POLL_MS = 5_000;
export const FEED_POLL_MS = 10_000;
export const EXPLORE_ROOMS_POLL_MS = 5_000;
export const NAV_BADGES_POLL_MS = 8_000;
export const NOTIFICATIONS_POLL_MS = 10_000;
export const PRESENCE_HEARTBEAT_MS = 20_000;
export const VOICE_CALL_SIGNAL_MS = 800;

export function subscribeLiveRefresh(onRefresh: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(LIVE_REFRESH_EVENT, onRefresh);
  return () => window.removeEventListener(LIVE_REFRESH_EVENT, onRefresh);
}

export function dispatchLiveRefresh() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(LIVE_REFRESH_EVENT));
}
