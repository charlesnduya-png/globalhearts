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

export function authHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  const token = getAuthToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

export function authFetch(input: RequestInfo | URL, init?: RequestInit) {
  const headers = authHeaders(init?.headers);
  return fetch(input, {
    ...init,
    credentials: "include",
    headers,
  });
}
