import crypto from "crypto";
import { neon } from "@neondatabase/serverless";

export type QueryRow = Record<string, unknown>;

export type QueryExecutor = <T extends QueryRow = QueryRow>(
  text: string,
  params?: readonly unknown[]
) => Promise<T[]>;

export const INITIAL_SCHEMA_VERSION = "001_initial_schema";

const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS schema_migrations (
    version TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS auth_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_id ON auth_sessions(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires_at ON auth_sessions(expires_at)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS feedback (
    id TEXT PRIMARY KEY,
    session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL,
    original_product_id TEXT NOT NULL,
    replacement_product_id TEXT NOT NULL,
    event TEXT NOT NULL CHECK (event IN ('accepted', 'dismissed')),
    catalog_version TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_feedback_session_id ON feedback(session_id)`
];

declare global {
  // eslint-disable-next-line no-var
  var __nutriNeonExecutor: QueryExecutor | undefined;
  // eslint-disable-next-line no-var
  var __nutriNeonUrlHash: string | undefined;
  // eslint-disable-next-line no-var
  var __nutriSchemaPromise: Promise<void> | undefined;
  // eslint-disable-next-line no-var
  var __nutriTestExecutor: QueryExecutor | undefined;
}

export type DatabaseEnvName =
  | "NUTRI_RECEIPT_DB_POSTGRES_URL"
  | "POSTGRES_URL"
  | "DATABASE_URL";

const DATABASE_ENV_PRIORITY: readonly DatabaseEnvName[] = [
  "NUTRI_RECEIPT_DB_POSTGRES_URL",
  "POSTGRES_URL",
  "DATABASE_URL"
];

export function resolveDatabaseEnvName(): DatabaseEnvName | null {
  for (const name of DATABASE_ENV_PRIORITY) {
    if (process.env[name]?.trim()) {
      return name;
    }
  }
  return null;
}

export function resolveDatabaseUrl(): string {
  const envName = resolveDatabaseEnvName();
  const url = envName ? process.env[envName]?.trim() : undefined;
  if (!url) {
    throw new Error(
      "Postgres connection string is not configured. Set NUTRI_RECEIPT_DB_POSTGRES_URL, POSTGRES_URL, or DATABASE_URL."
    );
  }
  return url;
}

function getQueryExecutor(): QueryExecutor {
  if (globalThis.__nutriTestExecutor) {
    return globalThis.__nutriTestExecutor;
  }

  const connectionString = resolveDatabaseUrl();
  const urlHash = crypto.createHash("sha256").update(connectionString).digest("hex");

  if (globalThis.__nutriNeonExecutor && globalThis.__nutriNeonUrlHash === urlHash) {
    return globalThis.__nutriNeonExecutor;
  }

  const sql = neon(connectionString);
  const executor: QueryExecutor = async <T extends QueryRow = QueryRow>(
    text: string,
    params: readonly unknown[] = []
  ): Promise<T[]> => {
    const rows = await sql.query(text, [...params]);
    return rows as T[];
  };

  globalThis.__nutriNeonExecutor = executor;
  globalThis.__nutriNeonUrlHash = urlHash;
  globalThis.__nutriSchemaPromise = undefined;
  return executor;
}

export async function runMigrations(executor: QueryExecutor = getQueryExecutor()): Promise<void> {
  for (const statement of SCHEMA_STATEMENTS) {
    await executor(statement);
  }
  await executor(
    `INSERT INTO schema_migrations (version)
     VALUES ($1)
     ON CONFLICT (version) DO NOTHING`,
    [INITIAL_SCHEMA_VERSION]
  );
}

export async function ensureSchema(): Promise<void> {
  const executor = getQueryExecutor();
  if (!globalThis.__nutriSchemaPromise) {
    globalThis.__nutriSchemaPromise = runMigrations(executor).catch((error) => {
      globalThis.__nutriSchemaPromise = undefined;
      throw error;
    });
  }
  await globalThis.__nutriSchemaPromise;
}

export async function query<T extends QueryRow = QueryRow>(
  text: string,
  params: readonly unknown[] = []
): Promise<T[]> {
  await ensureSchema();
  const executor = getQueryExecutor();
  return executor<T>(text, params);
}

export function setTestQueryExecutor(executor: QueryExecutor | null): void {
  globalThis.__nutriTestExecutor = executor ?? undefined;
  globalThis.__nutriSchemaPromise = undefined;
}

export function resetDbState(): void {
  globalThis.__nutriNeonExecutor = undefined;
  globalThis.__nutriNeonUrlHash = undefined;
  globalThis.__nutriSchemaPromise = undefined;
  globalThis.__nutriTestExecutor = undefined;
}
