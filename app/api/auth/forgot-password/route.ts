import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import { forgotPasswordSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    forgotPasswordSchema.parse(await request.json());
    // Account-neutral response: does not confirm whether the address exists
    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email address, reset instructions have been queued."
    });
  } catch (error) {
    return apiError(error);
  }
}
