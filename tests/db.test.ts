import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { newDb } from "pg-mem";
import {
  INITIAL_SCHEMA_VERSION,
  ensureSchema,
  query,
  resetDbState,
  resolveDatabaseEnvName,
  resolveDatabaseUrl,
  runMigrations,
  setTestQueryExecutor,
  type QueryRow
} from "@/lib/db";

describe("Postgres configuration and safe schema migrations", () => {
  const originalPrimaryUrl = process.env.NUTRI_RECEIPT_DB_POSTGRES_URL;
  const originalPostgresUrl = process.env.POSTGRES_URL;
  const originalDatabaseUrl = process.env.DATABASE_URL;

  beforeEach(() => {
    resetDbState();
    delete process.env.NUTRI_RECEIPT_DB_POSTGRES_URL;
    delete process.env.POSTGRES_URL;
    delete process.env.DATABASE_URL;
  });

  afterEach(() => {
    resetDbState();
    if (originalPrimaryUrl === undefined) {
      delete process.env.NUTRI_RECEIPT_DB_POSTGRES_URL;
    } else {
      process.env.NUTRI_RECEIPT_DB_POSTGRES_URL = originalPrimaryUrl;
    }
    if (originalPostgresUrl === undefined) {
      delete process.env.POSTGRES_URL;
    } else {
      process.env.POSTGRES_URL = originalPostgresUrl;
    }
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
  });

  it("prefers NUTRI_RECEIPT_DB_POSTGRES_URL, falls back to POSTGRES_URL then DATABASE_URL, and throws cleanly when unset", () => {
    expect(() => resolveDatabaseUrl()).toThrow(
      /NUTRI_RECEIPT_DB_POSTGRES_URL, POSTGRES_URL, or DATABASE_URL/
    );
    expect(resolveDatabaseEnvName()).toBeNull();

    process.env.DATABASE_URL = "postgresql://user:pass@example.invalid/db_fallback";
    expect(resolveDatabaseEnvName()).toBe("DATABASE_URL");
    expect(resolveDatabaseUrl()).toBe("postgresql://user:pass@example.invalid/db_fallback");

    process.env.POSTGRES_URL = "postgresql://user:pass@example.invalid/db_secondary";
    expect(resolveDatabaseEnvName()).toBe("POSTGRES_URL");
    expect(resolveDatabaseUrl()).toBe("postgresql://user:pass@example.invalid/db_secondary");

    process.env.NUTRI_RECEIPT_DB_POSTGRES_URL = "postgresql://user:pass@example.invalid/db_primary";
    expect(resolveDatabaseEnvName()).toBe("NUTRI_RECEIPT_DB_POSTGRES_URL");
    expect(resolveDatabaseUrl()).toBe("postgresql://user:pass@example.invalid/db_primary");
  });

  it("applies idempotent migrations and executes parameterized queries", async () => {
    const mem = newDb({ noAstCoverageCheck: true });
    const { Pool } = mem.adapters.createPg();
    const pool = new Pool();
    const calls: Array<{ text: string; params: readonly unknown[] }> = [];

    setTestQueryExecutor(async <T extends QueryRow = QueryRow>(text: string, params: readonly unknown[] = []) => {
      calls.push({ text, params });
      const result = await pool.query(text, [...params]);
      return (result.rows ?? []) as T[];
    });

    await ensureSchema();
    await runMigrations();

    const migrationRows = await query<{ version: string }>(
      `SELECT version FROM schema_migrations WHERE version = $1`,
      [INITIAL_SCHEMA_VERSION]
    );
    expect(migrationRows).toEqual([{ version: INITIAL_SCHEMA_VERSION }]);

    const injectionLikeEmail = "victim@example.com' OR '1'='1";
    const rows = await query<{ id: string }>(
      `SELECT id FROM users WHERE email = $1`,
      [injectionLikeEmail]
    );
    expect(rows).toEqual([]);
    expect(calls.some((call) => call.text.includes("$1") && call.params[0] === injectionLikeEmail)).toBe(
      true
    );
  });
});
