import { NextResponse } from "next/server";
import { getStoreStats } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const stats = await getStoreStats();
    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
      database: {
        sessions: stats.sessionCount,
        feedback: stats.feedbackCount
      }
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        timestamp: new Date().toISOString(),
        error: "Database unavailable"
      },
      { status: 503 }
    );
  }
}
