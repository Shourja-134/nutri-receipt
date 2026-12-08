import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { logFeedback, getSession } from "@/lib/store";
import { feedbackSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const payload = feedbackSchema.parse(await request.json());

    if (payload.sessionId) {
      const session = await getSession(payload.sessionId, auth.user.id);
      if (!session) {
        return NextResponse.json({ error: "Unknown shopping session." }, { status: 401 });
      }
    }

    await logFeedback({
      sessionId: payload.sessionId,
      originalProductId: payload.originalProductId,
      replacementProductId: payload.replacementProductId,
      event: payload.event,
      catalogVersion: payload.catalogVersion
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return apiError(error);
  }
}
