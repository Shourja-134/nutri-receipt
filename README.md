# Nutri-Receipt

> **Demo Project for Practice** — Deterministic healthy grocery swap recommendations built with Next.js, TypeScript, and Neon Serverless Postgres.

**Live Demo:** [https://nutri-receipt-ai.vercel.app/](https://nutri-receipt-ai.vercel.app/)

![Nutri-Receipt preview](./Nutri_2.0_Png.png)

---

## Overview

Nutri-Receipt helps shoppers discover practical, budget-aware grocery swaps grounded in deterministic nutrition, prep-time, dietary, and allergen rules—while letting you protect favorite comfort foods.

### User Flow

1. **Authenticate** — Create an account or sign in via HTTP-only signed session cookies backed by Neon Serverless Postgres (`users`, `auth_sessions`).
2. **Set Preferences** — Choose an optimization priority (`save`, `balanced`, or `health`), max prep time, dietary tags, and allergens to avoid.
3. **Create or Scan a Basket** — Start with a sample basket, add items manually, or upload a receipt photo for OCR extraction (with seamless fallback to manual receipt review).
4. **Review Receipt Lines** — Verify, edit, or add parsed items before matching them to the product catalog.
5. **Explore Smart Swaps** — Get rule-verified alternatives with price differences, nutrition gains, and optional AI or template explanations.
6. **Apply & Track Feedback** — Apply individual swaps or apply all at once while recording accepted/dismissed feedback in Postgres (`sessions`, `feedback`).

---

## Database & Vercel Setup (Neon Postgres)

Nutri-Receipt uses `@neondatabase/serverless` over HTTPS with parameterized queries (`$1`, `$2`, ...) and requires no local filesystem storage.

### Required Environment Variables

Configure these in `.env.local` for local development and in **Vercel → Project Settings → Environment Variables** for Production and Preview deployments:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NUTRI_RECEIPT_DB_POSTGRES_URL` | **Yes** (or `POSTGRES_URL` / `DATABASE_URL`) | Pooled Neon Postgres connection string configured by Vercel's Neon integration (checked first by `lib/db.ts`, falling back to `POSTGRES_URL` then `DATABASE_URL`). |
| `APP_SESSION_SECRET` | **Yes** (in production) | Secret used to sign and verify the HTTP-only `nutri_session` cookie. Must be set in production (`NODE_ENV=production`). |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | Optional | Enables AI receipt OCR parsing and swap explanations; deterministic fallback works without keys. |

Copy `.env.example` to `.env.local` and fill in placeholder values without committing `.env.local`.

### Schema Migration

An idempotent migration script is tracked at [`db/migrations/001_initial_schema.sql`](db/migrations/001_initial_schema.sql). It creates `schema_migrations`, `users`, `auth_sessions`, `sessions`, and `feedback` tables plus supporting indexes.

- **Automatic cold-start initialization:** On the first database query in a serverless instance, `ensureSchema()` in `lib/db.ts` safely runs all `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS` statements and records `001_initial_schema` in `schema_migrations`.
- **Manual execution (recommended for production deploys):** You can also apply `db/migrations/001_initial_schema.sql` directly in the Neon SQL Editor or via `psql "$NUTRI_RECEIPT_DB_POSTGRES_URL" -f db/migrations/001_initial_schema.sql`.
