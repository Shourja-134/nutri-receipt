import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { createSession } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const session = await createSession(auth.user.id);
    return NextResponse.json({ ok: true, session });
  } catch (error) {
    return apiError(error);
  }
}
