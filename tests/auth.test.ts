import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { newDb, type IMemoryDb } from "pg-mem";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as sessionGet } from "@/app/api/auth/session/route";
import { POST as signupPost } from "@/app/api/auth/signup/route";
import { POST as feedbackPost } from "@/app/api/feedback/route";
import { GET as healthGet } from "@/app/api/health/route";
import { POST as shoppingSessionPost } from "@/app/api/session/route";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { query, resetDbState, setTestQueryExecutor, type QueryRow } from "@/lib/db";

function extractSessionCookie(response: Response): string {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) {
    throw new Error("Expected Set-Cookie header on auth response.");
  }
  const match = setCookie.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  if (!match?.[1]) {
    throw new Error(`Expected ${SESSION_COOKIE_NAME} cookie in Set-Cookie header.`);
  }
  return `${SESSION_COOKIE_NAME}=${match[1]}`;
}

function createInMemoryPostgres(): IMemoryDb {
  const mem = newDb();
  const { Pool } = mem.adapters.createPg();
  const pool = new Pool();
  setTestQueryExecutor(async <T extends QueryRow = QueryRow>(text: string, params: readonly unknown[] = []) => {
    const result = await pool.query(text, [...params]);
    return (result.rows ?? []) as T[];
  });
  return mem;
}

describe("Neon Postgres authentication and sessions", () => {
  let memDb: IMemoryDb;

  beforeEach(() => {
    process.env.APP_SESSION_SECRET = "test-session-secret";
    resetDbState();
    memDb = createInMemoryPostgres();
  });

  afterEach(() => {
    resetDbState();
  });

  it("creates a user on signup, sets an HTTP-only cookie, and rejects duplicate emails", async () => {
    const signupRes = await signupPost(
      new Request("http://localhost/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Ada Lovelace",
          email: "ada@example.com",
          password: "password123"
        })
      })
    );

    expect(signupRes.status).toBe(201);
    const body = await signupRes.json();
    expect(body.user).toMatchObject({
      fullName: "Ada Lovelace",
      email: "ada@example.com"
    });

    const setCookieHeader = signupRes.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookieHeader.toLowerCase()).toContain("httponly");

    const duplicateRes = await signupPost(
      new Request("http://localhost/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Ada Duplicate",
          email: "ADA@example.com",
          password: "password123"
        })
      })
    );

    expect(duplicateRes.status).toBe(409);
  });

  it("authenticates valid credentials on login and rejects invalid passwords or unknown emails identically", async () => {
    await signupPost(
      new Request("http://localhost/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Grace Hopper",
          email: "grace@example.com",
          password: "compiler-password"
        })
      })
    );

    const badLogin = await loginPost(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "grace@example.com",
          password: "wrong-password"
        })
      })
    );
    expect(badLogin.status).toBe(401);
    const badLoginBody = await badLogin.json();

    const unknownEmailLogin = await loginPost(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "unregistered@example.com",
          password: "wrong-password"
        })
      })
    );
    expect(unknownEmailLogin.status).toBe(401);
    expect(await unknownEmailLogin.json()).toEqual(badLoginBody);
    expect(badLoginBody).toEqual({ error: "Invalid email or password." });

    const goodLogin = await loginPost(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "GRACE@example.com",
          password: "compiler-password"
        })
      })
    );
    expect(goodLogin.status).toBe(200);
    const body = await goodLogin.json();
    expect(body.user.email).toBe("grace@example.com");
    expect(extractSessionCookie(goodLogin)).toContain(`${SESSION_COOKIE_NAME}=`);
  });

  it("verifies session cookies, blocks tampered/expired cookies, and revokes sessions on logout", async () => {
    const unauthSession = await sessionGet(new Request("http://localhost/api/auth/session"));
    expect(await unauthSession.json()).toEqual({ authenticated: false, user: null });

    const unauthProtected = await shoppingSessionPost(
      new Request("http://localhost/api/session", { method: "POST" })
    );
    expect(unauthProtected.status).toBe(401);

    const signupRes = await signupPost(
      new Request("http://localhost/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Alan Turing",
          email: "alan@example.com",
          password: "enigma-password"
        })
      })
    );
    const cookie = extractSessionCookie(signupRes);

    const authedSession = await sessionGet(
      new Request("http://localhost/api/auth/session", {
        headers: { cookie }
      })
    );
    expect(await authedSession.json()).toMatchObject({
      authenticated: true,
      user: { fullName: "Alan Turing", email: "alan@example.com" }
    });

    const tamperedRes = await sessionGet(
      new Request("http://localhost/api/auth/session", {
        headers: { cookie: `${cookie}tampered` }
      })
    );
    expect(await tamperedRes.json()).toEqual({ authenticated: false, user: null });

    const shoppingRes = await shoppingSessionPost(
      new Request("http://localhost/api/session", {
        method: "POST",
        headers: { cookie }
      })
    );
    expect(shoppingRes.status).toBe(200);
    const shoppingBody = await shoppingRes.json();
    const shoppingSessionId = shoppingBody.session.id as string;

    const feedbackCalls = await Promise.all([
      feedbackPost(
        new Request("http://localhost/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json", cookie },
          body: JSON.stringify({
            sessionId: shoppingSessionId,
            originalProductId: "soda",
            replacementProductId: "sparkling-water",
            event: "accepted",
            catalogVersion: "demo-2026-09"
          })
        })
      ),
      feedbackPost(
        new Request("http://localhost/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json", cookie },
          body: JSON.stringify({
            sessionId: shoppingSessionId,
            originalProductId: "potato-chips",
            replacementProductId: "roasted-chickpeas",
            event: "accepted",
            catalogVersion: "demo-2026-09"
          })
        })
      )
    ]);
    expect(feedbackCalls.map((res) => res.status)).toEqual([204, 204]);

    const healthRes = await healthGet();
    expect(healthRes.status).toBe(200);
    expect(await healthRes.json()).toMatchObject({
      ok: true,
      database: { sessions: 1, feedback: 2 }
    });

    const logoutRes = await logoutPost(
      new Request("http://localhost/api/auth/logout", {
        method: "POST",
        headers: { cookie }
      })
    );
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");

    const afterLogout = await sessionGet(
      new Request("http://localhost/api/auth/session", {
        headers: { cookie }
      })
    );
    expect(await afterLogout.json()).toEqual({ authenticated: false, user: null });
  });

  it("rejects expired auth sessions", async () => {
    const signupRes = await signupPost(
      new Request("http://localhost/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Expired User",
          email: "expired@example.com",
          password: "password123"
        })
      })
    );
    const cookie = extractSessionCookie(signupRes);

    await query(`UPDATE auth_sessions SET expires_at = $1`, [
      new Date(Date.now() - 60_000).toISOString()
    ]);

    const expiredSession = await sessionGet(
      new Request("http://localhost/api/auth/session", {
        headers: { cookie }
      })
    );
    expect(await expiredSession.json()).toEqual({ authenticated: false, user: null });

    expect(memDb.public.getTable("users")).toBeTruthy();
  });
});
