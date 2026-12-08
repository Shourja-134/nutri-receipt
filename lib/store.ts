import crypto from "crypto";
import { getDb } from "@/lib/db";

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

export async function createSession(userId?: string): Promise<SessionRecord> {
  const db = getDb();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  db.prepare(`INSERT INTO sessions (id, user_id, created_at) VALUES (?, ?, ?)`).run(
    id,
    userId ?? null,
    createdAt
  );

  return {
    id,
    ...(userId ? { userId } : {}),
    createdAt
  };
}

export async function getSession(sessionId?: string, userId?: string): Promise<SessionRecord | null> {
  if (!sessionId) return null;
  const db = getDb();

  const row = (
    userId
      ? db
          .prepare(
            `SELECT id, user_id, created_at
             FROM sessions
             WHERE id = ? AND (user_id = ? OR user_id IS NULL)`
          )
          .get(sessionId, userId)
      : db
          .prepare(
            `SELECT id, user_id, created_at
             FROM sessions
             WHERE id = ?`
          )
          .get(sessionId)
  ) as { id: string; user_id: string | null; created_at: string } | undefined;

  if (!row) return null;

  return {
    id: row.id,
    ...(row.user_id ? { userId: row.user_id } : {}),
    createdAt: row.created_at
  };
}

export async function logFeedback(
  input: Omit<FeedbackRecord, "id" | "createdAt">
): Promise<FeedbackRecord> {
  const db = getDb();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO feedback (id, session_id, original_product_id, replacement_product_id, event, catalog_version, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.sessionId ?? null,
    input.originalProductId,
    input.replacementProductId,
    input.event,
    input.catalogVersion,
    createdAt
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
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM sessions) AS session_count,
         (SELECT COUNT(*) FROM feedback) AS feedback_count`
    )
    .get() as { session_count: number; feedback_count: number } | undefined;

  return {
    sessionCount: Number(row?.session_count ?? 0),
    feedbackCount: Number(row?.feedback_count ?? 0)
  };
}
