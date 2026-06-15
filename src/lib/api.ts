const TOKEN_KEY = "global-hearts-token";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

/** Sync local bearer token from the httpOnly session cookie via /api/auth/me */
export async function syncAuthToken(): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    const data = await res.json();
    if (data.token) {
      setAuthToken(data.token);
      return true;
    }
    if (!data.user) clearAuthToken();
    return !!data.user;
  } catch {
    return false;
  }
}

export function authHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  const token = getAuthToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

export async function authFetch(input: RequestInfo | URL, init?: RequestInit) {
  const run = () => {
    const headers = authHeaders(init?.headers);
    return fetch(input, {
      ...init,
      credentials: "include",
      headers,
    });
  };

  let res = await run();

  if (res.status === 401) {
    clearAuthToken();
    await syncAuthToken();
    res = await run();
  }

  return res;
}
