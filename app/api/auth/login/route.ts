import { NextResponse } from "next/server";
import { createAuthSession, setSessionCookie, verifyUserCredentials } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await request.json());
    const user = await verifyUserCredentials(input);
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const { sessionId, expiresAt } = await createAuthSession(user.id);
    const response = NextResponse.json({ user });
    setSessionCookie(response, sessionId, expiresAt);
    return response;
  } catch (error) {
    return apiError(error);
  }
}
