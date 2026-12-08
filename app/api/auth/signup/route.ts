import { NextResponse } from "next/server";
import { createAuthSession, createUserAccount, setSessionCookie } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { signUpSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const input = signUpSchema.parse(await request.json());
    const user = await createUserAccount(input);
    if (!user) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const { sessionId, expiresAt } = await createAuthSession(user.id);
    const response = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(response, sessionId, expiresAt);
    return response;
  } catch (error) {
    return apiError(error);
  }
}
