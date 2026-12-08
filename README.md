# Nutri-Receipt

> **Demo Project for Practice** — Deterministic healthy grocery swap recommendations built with Next.js, TypeScript, and Node's built-in SQLite.

**Live Demo:** [https://nutri-receipt-ai.vercel.app/](https://nutri-receipt-ai.vercel.app/)

![Nutri-Receipt preview](./Nutri_2.0_Png.png)

---

## Overview

Nutri-Receipt helps shoppers discover practical, budget-aware grocery swaps grounded in deterministic nutrition, prep-time, dietary, and allergen rules—while letting you protect favorite comfort foods.

### User Flow

1. **Authenticate** — Create an account or sign in via HTTP-only signed session cookies backed by `node:sqlite`.
2. **Set Preferences** — Choose an optimization priority (`save`, `balanced`, or `health`), max prep time, dietary tags, and allergens to avoid.
3. **Create or Scan a Basket** — Start with a sample basket, add items manually, or upload a receipt photo for OCR extraction (with seamless fallback to manual receipt review).
4. **Review Receipt Lines** — Verify, edit, or add parsed items before matching them to the product catalog.
5. **Explore Smart Swaps** — Get rule-verified alternatives with price differences, nutrition gains, and optional AI or template explanations.
6. **Apply & Track Feedback** — Apply individual swaps or apply all at once while recording accepted/dismissed feedback.