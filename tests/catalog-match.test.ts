import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthMock = vi.fn();

vi.mock("@/lib/auth", () => ({
  requireAuth: requireAuthMock
}));

describe("POST /api/catalog-match", () => {
  beforeEach(() => {
    requireAuthMock.mockReset();
  });

  it("rejects unauthenticated requests with 401", async () => {
    requireAuthMock.mockResolvedValue({
      user: null,
      errorResponse: NextResponse.json({ error: "Authentication required." }, { status: 401 })
    });

    const { POST } = await import("@/app/api/catalog-match/route");
    const response = await POST(
      new Request("http://localhost/api/catalog-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: [{ rawLabel: "Sugary cereal" }] })
      })
    );

    expect(response.status).toBe(401);
  });

  it("matches catalog items for authenticated users", async () => {
    requireAuthMock.mockResolvedValue({
      user: {
        id: "user-1",
        fullName: "Test User",
        email: "test@example.com",
        sessionId: "sess-1"
      },
      errorResponse: null
    });

    const { POST } = await import("@/app/api/catalog-match/route");
    const response = await POST(
      new Request("http://localhost/api/catalog-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: [{ rawLabel: "Sugary cereal" }, { rawLabel: "sparkling water" }]
        })
      })
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.matches).toHaveLength(2);
    expect(body.matches[0].candidates[0]).toMatchObject({
      productId: "sugary-cereal",
      confidence: 1
    });
    expect(body.matches[1].candidates[0]).toMatchObject({
      productId: "sparkling-water",
      confidence: 1
    });
  });

  it("returns 400 for invalid request payloads", async () => {
    requireAuthMock.mockResolvedValue({
      user: {
        id: "user-1",
        fullName: "Test User",
        email: "test@example.com",
        sessionId: "sess-1"
      },
      errorResponse: null
    });

    const { POST } = await import("@/app/api/catalog-match/route");
    const response = await POST(
      new Request("http://localhost/api/catalog-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: [] })
      })
    );

    expect(response.status).toBe(400);
  });
});
