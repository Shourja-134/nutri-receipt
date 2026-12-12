import crypto from "crypto";
import { query } from "@/lib/db";

export type SessionRecord = {
  id: string;
  userId?: string;
  createdAt: string;
};

export type FeedbackRecord = {
  id: string;
  sessionId?: string;
  originalProductId: string;
  replacementProductId: string;
  event: "accepted" | "dismissed";
  catalogVersion: string;
  createdAt: string;
};

function toIsoString(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return String(value);
}

export async function createSession(userId?: string): Promise<SessionRecord> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  await query(`INSERT INTO sessions (id, user_id, created_at) VALUES ($1, $2, $3)`, [
    id,
    userId ?? null,
    createdAt
  ]);

  return {
    id,
    ...(userId ? { userId } : {}),
    createdAt
  };
}

export async function getSession(sessionId?: string, userId?: string): Promise<SessionRecord | null> {
  if (!sessionId) return null;

  const rows = userId
    ? await query<{ id: string; user_id: string | null; created_at: unknown }>(
        `SELECT id, user_id, created_at
         FROM sessions
         WHERE id = $1 AND (user_id = $2 OR user_id IS NULL)`,
        [sessionId, userId]
      )
    : await query<{ id: string; user_id: string | null; created_at: unknown }>(
        `SELECT id, user_id, created_at
         FROM sessions
         WHERE id = $1`,
        [sessionId]
      );

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    ...(row.user_id ? { userId: row.user_id } : {}),
    createdAt: toIsoString(row.created_at)
  };
}

export async function logFeedback(
  input: Omit<FeedbackRecord, "id" | "createdAt">
): Promise<FeedbackRecord> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  await query(
    `INSERT INTO feedback (id, session_id, original_product_id, replacement_product_id, event, catalog_version, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      input.sessionId ?? null,
      input.originalProductId,
      input.replacementProductId,
      input.event,
      input.catalogVersion,
      createdAt
    ]
  );

  return {
    id,
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    originalProductId: input.originalProductId,
    replacementProductId: input.replacementProductId,
    event: input.event,
    catalogVersion: input.catalogVersion,
    createdAt
  };
}

export async function getStoreStats(): Promise<{ sessionCount: number; feedbackCount: number }> {
  const rows = await query<{ session_count: unknown; feedback_count: unknown }>(
    `SELECT
       (SELECT COUNT(*) FROM sessions) AS session_count,
       (SELECT COUNT(*) FROM feedback) AS feedback_count`
  );

  const row = rows[0];
  return {
    sessionCount: Number(row?.session_count ?? 0),
    feedbackCount: Number(row?.feedback_count ?? 0)
  };
}
