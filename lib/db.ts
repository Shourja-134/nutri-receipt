import fs from "fs";
import path from "path";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";

type SqliteModule = {
  DatabaseSync: new (location: string) => DatabaseSyncType;
};

function loadSqliteModule(): SqliteModule {
  const getBuiltinModule = (
    process as unknown as { getBuiltinModule?: (id: string) => SqliteModule | undefined }
  ).getBuiltinModule;
  const mod = getBuiltinModule?.("node:sqlite");
  if (!mod?.DatabaseSync) {
    throw new Error("Node built-in node:sqlite is unavailable in this runtime (requires Node 22.5+).");
  }
  return mod;
}

declare global {
  // eslint-disable-next-line no-var
  var __nutriSqliteDb: DatabaseSyncType | undefined;
  // eslint-disable-next-line no-var
  var __nutriSqliteDbPath: string | undefined;
}

export function resolveDbPath(): string {
  return process.env.SQLITE_DB_PATH?.trim() || path.join(process.cwd(), "data", "nutri-receipt.db");
}

function initializeSchema(db: DatabaseSyncType): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_id ON auth_sessions(user_id);

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL,
      original_product_id TEXT NOT NULL,
      replacement_product_id TEXT NOT NULL,
      event TEXT NOT NULL CHECK (event IN ('accepted', 'dismissed')),
      catalog_version TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_feedback_session_id ON feedback(session_id);
  `);
}

export function getDb(): DatabaseSyncType {
  const dbPath = resolveDbPath();

  if (globalThis.__nutriSqliteDb && globalThis.__nutriSqliteDbPath === dbPath) {
    return globalThis.__nutriSqliteDb;
  }

  if (globalThis.__nutriSqliteDb) {
    try {
      globalThis.__nutriSqliteDb.close();
    } catch {
      // Ignore close errors when reconfiguring DB path
    }
    globalThis.__nutriSqliteDb = undefined;
    globalThis.__nutriSqliteDbPath = undefined;
  }

  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const { DatabaseSync } = loadSqliteModule();
  const db = new DatabaseSync(dbPath);
  initializeSchema(db);

  globalThis.__nutriSqliteDb = db;
  globalThis.__nutriSqliteDbPath = dbPath;
  return db;
}

export function closeDb(): void {
  if (globalThis.__nutriSqliteDb) {
    try {
      globalThis.__nutriSqliteDb.close();
    } catch {
      // Ignore close errors during cleanup
    }
    globalThis.__nutriSqliteDb = undefined;
    globalThis.__nutriSqliteDbPath = undefined;
  }
}
