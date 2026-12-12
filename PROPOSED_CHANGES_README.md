# Nutri-Receipt — Proposed Changes & Cleanup Guide

This document outlines the recommended updates and cleanup items identified during the codebase review, organized by priority with each item's purpose and affected files.

---

## 1. Proposed Updates (Bug Fixes, Security, Tooling & Reliability)

| Priority | Area / Target File(s) | Proposed Change | Purpose |
| :--- | :--- | :--- | :--- |
| **P0** | [`components/auth/AuthPanel.tsx`](components/auth/AuthPanel.tsx), [`app/page.tsx`](app/page.tsx), `app/api/*` | Replace `sessionStorage` demo access flag with a real auth provider (HTTP-only session cookies) and server-side route authorization. | Prevent client-side auth bypass, protect user sessions, and align production login UI with real backend verification. |
| **P0** | [`lib/store.ts`](lib/store.ts), [`data/store.json`](data/store.json) | Migrate session and feedback persistence from local `data/store.json` file writes to a real database (e.g., Postgres, SQLite, or Supabase). | Eliminate concurrent write race conditions (such as parallel `/api/feedback` calls on **Apply all swaps**) and support serverless deployments. |
| **P0** | [`app/api/receipt/route.ts`](app/api/receipt/route.ts), [`app/api/explain/route.ts`](app/api/explain/route.ts), [`.env.example`](.env.example) | Wire `GEMINI_API_KEY` / `GEMINI_MODEL` / `GEMINI_VISION_MODEL` support alongside OpenAI (or remove unused Gemini variables from `.env.example`). | Ensure environment configuration matches actual server runtime behavior without misleading operators. |
| **P0** | [`app/page.tsx`](app/page.tsx), [`app/api/receipt/route.ts`](app/api/receipt/route.ts) | Handle fallback `draftItems` returned when receipt OCR is unavailable instead of discarding the payload on `!response.ok`. | Allow users to continue seamlessly into manual receipt review instead of bouncing back to the landing screen. |
| **P1** | [`components/BasketEditor.tsx`](components/BasketEditor.tsx), [`components/ResultsPanel.tsx`](components/ResultsPanel.tsx) | Merge duplicate `productId` entries by incrementing `quantity` when adding from the `<select>` picker. | Prevent duplicate React keys (`item.originalProductId`) and coupled toggle states in swap results. |
| **P1** | [`components/ResultsPanel.tsx`](components/ResultsPanel.tsx), [`lib/optimizer.ts`](lib/optimizer.ts) | Format negative `savings` values under `"health"` priority as `+$X.XX more` instead of `$-X.XX less`. | Avoid confusing negative-savings copy when a healthier alternative costs more than the original item. |
| **P1** | `.eslintrc.json`, [`package.json`](package.json) | Add `.eslintrc.json` extending `next/core-web-vitals`, and add a JS/TS test runner (e.g., Vitest) for [`lib/optimizer.ts`](lib/optimizer.ts) and [`lib/validation.ts`](lib/validation.ts). | Enable non-interactive `npm run lint` in CI and verify core deterministic swap/validation rules automatically. |
| **P2** | [`app/layout.tsx`](app/layout.tsx) | Self-host `Inter`, `JetBrains Mono`, and icons (or switch to a bundled SVG/icon package) instead of external `fonts.googleapis.com` links. | Prevent icon ligatures (`play_arrow`, `psychology`, etc.) from rendering as raw text when offline or behind strict CSP/networks. |
| **P2** | [`README.md`](README.md), [`components/auth/README.md`](components/auth/README.md) | Update `POST /api/health` → `GET /api/health`, align dark-studio architecture notes, and document active routes/env vars accurately. | Keep developer onboarding documentation accurate and synchronized with the codebase. |

---

## 2. Proposed Removals & Repository Cleanup

| Priority | Target Path / Symbol | Proposed Action | Purpose |
| :--- | :--- | :--- | :--- |
| **P1** | `UI UX updated/` | Delete folder (`AuthPanel.tsx`, `auth_components.dart`, `auth_screen.dart`, `auth_screen_test.dart`, `Integration`, `README.md`). | Remove unintegrated handoff/scratch files that are not imported by Next.js or Flutter. |
| **P1** | `flutter_auth/` | Move to a dedicated repository or separate monorepo workspace directory if still maintained, or remove if superseded. | Keep the Next.js application root clean and prevent mixed-toolchain confusion. |
| **P2** | [`app/workflow/page.tsx`](app/workflow/page.tsx), `components/workflow/`, route switch in [`components/studio/StudioTopBar.tsx`](components/studio/StudioTopBar.tsx) | Move **FlowForge Studio** to its own repository or gate behind a dev/feature flag unless intended as part of Nutri-Receipt. | Maintain a single, focused product surface and reduce bundle/maintenance overhead. |
| **P2** | [`tailwind.config.ts`](tailwind.config.ts) (`mint`, `lime`, `ink`, `soft`), `tsconfig.tsbuildinfo`, [`data/store.json`](data/store.json) | Remove unused legacy color aliases and add runtime build/data artifacts (`tsconfig.tsbuildinfo`, `data/store.json`) to `.gitignore`. | Eliminate dead design tokens and prevent local dev/test state from polluting Git diffs. |

---

## 3. Verification Checklist After Applying Changes

| Check | Command / Target | Purpose |
| :--- | :--- | :--- |
| **Type Safety** | `npx tsc --noEmit` | Confirm zero TypeScript errors across app, components, and API routes. |
| **Linting** | `npm run lint` | Verify ESLint runs non-interactively with zero warnings or errors. |
| **Production Build** | `npm run build` | Ensure Next.js static and dynamic routes compile cleanly. |
| **Unit / API Tests** | Unit tests for `optimizeBasket`, `validation.ts`, `/api/catalog-match` | Validate deterministic nutrition, price, allergen, and matching rules against regressions. |
