import { NextResponse } from "next/server";
import { clearSessionCookie, deleteAuthSession, getAuthenticatedUser } from "@/lib/auth";
import { apiError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (user) {
      await deleteAuthSession(user.sessionId);
    }

    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return apiError(error);
  }
}
