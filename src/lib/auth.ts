import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const COOKIE_NAME = "global-hearts-session";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback-dev-secret"
);

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 30,
  path: "/",
};

export type SessionUser = {
  id: string;
  email: string;
  name?: string;
  hasProfile: boolean;
};

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(userId: string, hasProfile = false) {
  return new SignJWT({ userId, hasProfile })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);
}

export async function signPasswordResetToken(email: string) {
  return new SignJWT({ email: normalizeEmail(email), purpose: "password-reset" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);
}

export async function verifyPasswordResetToken(token: string) {
  const { payload } = await jwtVerify(token, secret);
  if (payload.purpose !== "password-reset") return null;
  const email = payload.email;
  if (typeof email !== "string") return null;
  return normalizeEmail(email);
}

export function attachSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
  return response;
}

export async function createSessionResponse(
  userId: string,
  body: Record<string, unknown>,
  hasProfile = false
) {
  const token = await signSessionToken(userId, hasProfile);
  const response = NextResponse.json({ ...body, token, hasProfile });
  attachSessionCookie(response, token);
  return response;
}

export async function refreshSessionResponse(
  userId: string,
  body: Record<string, unknown>,
  hasProfile: boolean
) {
  return createSessionResponse(userId, body, hasProfile);
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.delete(COOKIE_NAME);
  return response;
}

function tokenFromAuthHeader(value: string | null): string | undefined {
  if (value?.startsWith("Bearer ")) {
    return value.slice(7).trim();
  }
  return undefined;
}

function tokenFromCookieHeader(value: string | null): string | undefined {
  if (!value) return undefined;
  for (const part of value.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE_NAME) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return undefined;
}

async function pickValidToken(
  ...tokens: (string | undefined)[]
): Promise<string | undefined> {
  for (const token of tokens) {
    if (!token) continue;
    try {
      await jwtVerify(token, secret);
      return token;
    } catch {
      continue;
    }
  }
  return undefined;
}

async function resolveToken(request?: Request): Promise<string | undefined> {
  let cookieToken: string | undefined;
  let bearerToken: string | undefined;

  if (request) {
    cookieToken = tokenFromCookieHeader(request.headers.get("cookie"));
    bearerToken = tokenFromAuthHeader(request.headers.get("authorization"));
  } else {
    const cookieStore = await cookies();
    cookieToken = cookieStore.get(COOKIE_NAME)?.value;
    const headerStore = await headers();
    bearerToken = tokenFromAuthHeader(headerStore.get("authorization"));
  }

  // Prefer the httpOnly session cookie over a possibly stale client bearer token.
  return pickValidToken(cookieToken, bearerToken);
}

export async function getSessionToken(
  request?: Request
): Promise<string | undefined> {
  return resolveToken(request);
}

export async function getSession(request?: Request): Promise<SessionUser | null> {
  const token = await resolveToken(request);
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    const userId = payload.userId as string;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.profile?.name,
      hasProfile: !!user.profile?.isComplete,
    };
  } catch {
    return null;
  }
}

export async function requireSession(request?: Request) {
  const session = await getSession(request);
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function unauthorizedResponse() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
