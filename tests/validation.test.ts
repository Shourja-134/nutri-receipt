import { describe, expect, it } from "vitest";
import {
  catalogMatchSchema,
  explainSchema,
  feedbackSchema,
  forgotPasswordSchema,
  loginSchema,
  optimizeSchema,
  signUpSchema
} from "@/lib/validation";

describe("validation schemas", () => {
  it("validates optimizeSchema payloads and rejects empty or invalid quantities", () => {
    expect(
      optimizeSchema.safeParse({
        basket: [{ productId: "soda", quantity: 2, isComfortFood: false }],
        preferences: {
          priority: "balanced",
          maxPrepMinutes: 15,
          dietaryTags: ["vegetarian"],
          excludedAllergens: ["milk"],
          cuisinePreferences: []
        },
        catalogVersion: "demo-2026-09"
      }).success
    ).toBe(true);

    expect(
      optimizeSchema.safeParse({
        basket: [],
        preferences: {
          priority: "balanced",
          maxPrepMinutes: 15,
          dietaryTags: [],
          excludedAllergens: [],
          cuisinePreferences: []
        },
        catalogVersion: "demo-2026-09"
      }).success
    ).toBe(false);

    expect(
      optimizeSchema.safeParse({
        basket: [{ productId: "soda", quantity: 101, isComfortFood: false }],
        preferences: {
          priority: "save",
          maxPrepMinutes: 15,
          dietaryTags: [],
          excludedAllergens: [],
          cuisinePreferences: []
        },
        catalogVersion: "demo-2026-09"
      }).success
    ).toBe(false);
  });

  it("validates catalogMatchSchema and explainSchema", () => {
    expect(
      catalogMatchSchema.safeParse({
        lines: [{ rawLabel: "Sugary cereal", price: 5, quantity: 1 }]
      }).success
    ).toBe(true);
    expect(catalogMatchSchema.safeParse({ lines: [{ rawLabel: "" }] }).success).toBe(false);

    expect(
      explainSchema.safeParse({
        original: "Soda",
        replacement: "Sparkling water",
        originalPrice: 3,
        replacementPrice: 2,
        nutritionGain: 8,
        reasons: ["fits your budget target"],
        userPriority: "balanced"
      }).success
    ).toBe(true);
    expect(
      explainSchema.safeParse({
        original: "Soda",
        replacement: "Sparkling water",
        originalPrice: 3,
        replacementPrice: 2,
        nutritionGain: 12,
        reasons: ["fits your budget target"],
        userPriority: "balanced"
      }).success
    ).toBe(false);
  });

  it("validates feedbackSchema and auth schemas", () => {
    expect(
      feedbackSchema.safeParse({
        sessionId: "914164cf-c448-47a8-b635-90bafad78852",
        originalProductId: "soda",
        replacementProductId: "sparkling-water",
        event: "accepted",
        catalogVersion: "demo-2026-09"
      }).success
    ).toBe(true);
    expect(
      feedbackSchema.safeParse({
        sessionId: "not-a-uuid",
        originalProductId: "soda",
        replacementProductId: "sparkling-water",
        event: "accepted",
        catalogVersion: "demo-2026-09"
      }).success
    ).toBe(false);

    expect(
      signUpSchema.safeParse({
        fullName: "Ada Lovelace",
        email: "ada@example.com",
        password: "strongpassword"
      }).success
    ).toBe(true);
    expect(
      signUpSchema.safeParse({
        fullName: "A",
        email: "bad-email",
        password: "short"
      }).success
    ).toBe(false);

    expect(loginSchema.safeParse({ email: "ada@example.com", password: "secret" }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "ada@example.com" }).success).toBe(true);
  });
});
