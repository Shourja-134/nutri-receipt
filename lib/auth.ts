import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const SESSION_COOKIE_NAME = "nutri_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AuthenticatedUser = {
  id: string;
  fullName: string;
  email: string;
  sessionId: string;
};

function getSessionSecret(): string {
  const secret = process.env.APP_SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("APP_SESSION_SECRET must be set in production.");
    }
    return "development-secret";
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function signSessionToken(sessionId: string): string {
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(sessionId)
    .digest("hex");
  return `${sessionId}.${signature}`;
}

export function verifySessionToken(token: string): string | null {
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0) return null;

  const sessionId = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);
  if (!UUID_PATTERN.test(sessionId) || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(sessionId)
    .digest("hex");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  return sessionId;
}

export function setSessionCookie(response: NextResponse, sessionId: string, expiresAt: Date): void {
  response.cookies.set(SESSION_COOKIE_NAME, signSessionToken(sessionId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

function readSessionCookieFromRequest(request?: Request): string | undefined {
  if (request) {
    const rawCookie = request.headers.get("cookie");
    if (!rawCookie) return undefined;
    for (const part of rawCookie.split(";")) {
      const [name, ...rest] = part.trim().split("=");
      if (name === SESSION_COOKIE_NAME) {
        return decodeURIComponent(rest.join("="));
      }
    }
    return undefined;
  }

  try {
    return cookies().get(SESSION_COOKIE_NAME)?.value;
  } catch {
    return undefined;
  }
}

export async function createUserAccount(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{ id: string; fullName: string; email: string } | null> {
  const id = crypto.randomUUID();
  const trimmedName = input.fullName.trim();
  const normalizedEmail = input.email.trim().toLowerCase();
  const passwordHash = hashPassword(input.password);
  const createdAt = new Date().toISOString();

  try {
    const rows = await query<{ id: string; full_name: string; email: string }>(
      `INSERT INTO users (id, full_name, email, password_hash, created_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, full_name, email`,
      [id, trimmedName, normalizedEmail, passwordHash, createdAt]
    );

    const created = rows[0];
    if (!created || created.id !== id) {
      return null;
    }

    return {
      id: created.id,
      fullName: created.full_name,
      email: created.email
    };
  } catch (error) {
    const pgCode = (error as { code?: string } | null)?.code;
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    if (pgCode === "23505" || message.includes("unique")) {
      return null;
    }
    throw error;
  }
}

export async function verifyUserCredentials(input: {
  email: string;
  password: string;
}): Promise<{ id: string; fullName: string; email: string } | null> {
  const normalizedEmail = input.email.trim().toLowerCase();

  const rows = await query<{
    id: string;
    full_name: string;
    email: string;
    password_hash: string;
  }>(
    `SELECT id, full_name, email, password_hash
     FROM users
     WHERE email = $1`,
    [normalizedEmail]
  );

  const row = rows[0];
  if (!row) return null;
  if (!verifyPassword(input.password, row.password_hash)) return null;

  return { id: row.id, fullName: row.full_name, email: row.email };
}

export async function createAuthSession(
  userId: string
): Promise<{ sessionId: string; expiresAt: Date }> {
  const sessionId = crypto.randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  await query(
    `INSERT INTO auth_sessions (id, user_id, expires_at, created_at)
     VALUES ($1, $2, $3, $4)`,
    [sessionId, userId, expiresAt.toISOString(), now.toISOString()]
  );

  return { sessionId, expiresAt };
}

export async function deleteAuthSession(sessionId: string): Promise<void> {
  await query(`DELETE FROM auth_sessions WHERE id = $1`, [sessionId]);
}

export async function getAuthenticatedUser(request?: Request): Promise<AuthenticatedUser | null> {
  const token = readSessionCookieFromRequest(request);
  if (!token) return null;

  const sessionId = verifySessionToken(token);
  if (!sessionId) return null;

  const nowIso = new Date().toISOString();
  const rows = await query<{
    user_id: string;
    full_name: string;
    email: string;
    session_id: string;
  }>(
    `SELECT u.id AS user_id, u.full_name, u.email, s.id AS session_id
     FROM auth_sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.id = $1 AND s.expires_at > $2`,
    [sessionId, nowIso]
  );

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.user_id,
    fullName: row.full_name,
    email: row.email,
    sessionId: row.session_id
  };
}

export async function requireAuth(
  request?: Request
): Promise<
  | { user: AuthenticatedUser; errorResponse: null }
  | { user: null; errorResponse: NextResponse }
> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Authentication required." }, { status: 401 })
    };
  }
  return { user, errorResponse: null };
}
