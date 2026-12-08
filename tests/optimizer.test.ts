import { describe, expect, it, vi } from "vitest";
import { CATALOG_VERSION, productsById } from "@/lib/catalog";
import { formatSavingsDelta, optimizeBasket } from "@/lib/optimizer";
import type { Preferences, Product } from "@/lib/types";

const basePreferences: Preferences = {
  priority: "balanced",
  maxPrepMinutes: 15,
  dietaryTags: [],
  excludedAllergens: [],
  cuisinePreferences: ["Indian-friendly"]
};

describe("optimizeBasket", () => {
  it("recommends healthier lower-cost swaps and totals savings accurately", () => {
    const result = optimizeBasket({
      catalogVersion: CATALOG_VERSION,
      preferences: basePreferences,
      basket: [
        { productId: "soda", quantity: 1, isComfortFood: false },
        { productId: "potato-chips", quantity: 1, isComfortFood: false },
        { productId: "frozen-pizza", quantity: 1, isComfortFood: false }
      ]
    });

    expect(result.recommendations).toHaveLength(3);
    expect(result.recommendations.map((r) => r.replacementProductId)).toEqual([
      "sparkling-water",
      "roasted-chickpeas",
      "frozen-vegetable-mix"
    ]);
    expect(result.totals.current).toBe(13);
    expect(result.totals.savings).toBe(2.75);
    expect(result.totals.projected).toBe(10.25);
    expect(result.exclusions).toHaveLength(0);
  });

  it("excludes swaps whose prep time exceeds the original item prep time", () => {
    const result = optimizeBasket({
      catalogVersion: CATALOG_VERSION,
      preferences: basePreferences,
      basket: [{ productId: "sugary-cereal", quantity: 1, isComfortFood: false }]
    });

    expect(result.recommendations).toHaveLength(0);
    expect(result.exclusions).toEqual([
      { originalProductId: "sugary-cereal", reason: "no_eligible_swap" }
    ]);
  });

  it("scales savings by item quantity", () => {
    const result = optimizeBasket({
      catalogVersion: CATALOG_VERSION,
      preferences: basePreferences,
      basket: [{ productId: "soda", quantity: 3, isComfortFood: false }]
    });

    expect(result.recommendations[0]?.savings).toBe(3);
    expect(result.totals.current).toBe(9);
    expect(result.totals.projected).toBe(6);
  });

  it("respects comfort food exclusions", () => {
    const result = optimizeBasket({
      catalogVersion: CATALOG_VERSION,
      preferences: basePreferences,
      basket: [{ productId: "potato-chips", quantity: 1, isComfortFood: true }]
    });

    expect(result.recommendations).toHaveLength(0);
    expect(result.exclusions).toEqual([
      { originalProductId: "potato-chips", reason: "comfort_food" }
    ]);
  });

  it("filters out replacements containing excluded allergens", () => {
    const result = optimizeBasket({
      catalogVersion: CATALOG_VERSION,
      preferences: { ...basePreferences, excludedAllergens: ["gluten"] },
      basket: [
        { productId: "sugary-cereal", quantity: 1, isComfortFood: false },
        { productId: "frozen-pizza", quantity: 1, isComfortFood: false }
      ]
    });

    expect(result.recommendations).toHaveLength(1);
    expect(result.recommendations[0]?.replacementProductId).toBe("frozen-vegetable-mix");
    expect(result.exclusions).toEqual([
      { originalProductId: "sugary-cereal", reason: "no_eligible_swap" }
    ]);
  });

  it("enforces dietaryTags and prep time limits", () => {
    const veganResult = optimizeBasket({
      catalogVersion: CATALOG_VERSION,
      preferences: { ...basePreferences, dietaryTags: ["vegan"] },
      basket: [{ productId: "white-bread", quantity: 1, isComfortFood: false }]
    });
    expect(veganResult.exclusions).toEqual([
      { originalProductId: "white-bread", reason: "no_eligible_swap" }
    ]);

    const prepResult = optimizeBasket({
      catalogVersion: CATALOG_VERSION,
      preferences: { ...basePreferences, maxPrepMinutes: 5 },
      basket: [{ productId: "instant-noodles", quantity: 1, isComfortFood: false }]
    });
    expect(prepResult.exclusions).toEqual([
      { originalProductId: "instant-noodles", reason: "no_eligible_swap" }
    ]);
  });

  it("marks unknown product IDs as no_verified_match", () => {
    const result = optimizeBasket({
      catalogVersion: CATALOG_VERSION,
      preferences: basePreferences,
      basket: [{ productId: "unknown-item", quantity: 1, isComfortFood: false }]
    });

    expect(result.exclusions).toEqual([
      { originalProductId: "unknown-item", reason: "no_verified_match" }
    ]);
  });

  it("allows higher-cost healthier swaps under health priority and produces negative savings", () => {
    const baseSnack = productsById.get("potato-chips")!;
    const priceyUpgrade: Product = {
      ...productsById.get("roasted-chickpeas")!,
      id: "pricey-nuts",
      name: "Sprouted almonds",
      price: 5.25,
      nutritionScore: 10
    };
    const customOriginal: Product = {
      ...baseSnack,
      id: "custom-chips",
      healthierSwapIds: ["pricey-nuts"]
    };

    const originalGet = productsById.get.bind(productsById);
    const spy = vi.spyOn(productsById, "get").mockImplementation((id: string) => {
      if (id === "custom-chips") return customOriginal;
      if (id === "pricey-nuts") return priceyUpgrade;
      return originalGet(id);
    });

    try {
      const balanced = optimizeBasket({
        catalogVersion: CATALOG_VERSION,
        preferences: { ...basePreferences, priority: "balanced" },
        basket: [{ productId: "custom-chips", quantity: 1, isComfortFood: false }]
      });
      expect(balanced.recommendations).toHaveLength(0);

      const health = optimizeBasket({
        catalogVersion: CATALOG_VERSION,
        preferences: { ...basePreferences, priority: "health" },
        basket: [{ productId: "custom-chips", quantity: 1, isComfortFood: false }]
      });
      expect(health.recommendations).toHaveLength(1);
      expect(health.recommendations[0]?.savings).toBe(-1.25);
      expect(health.recommendations[0]?.eligibility.budgetSafe).toBe(false);
      expect(health.totals.projected).toBe(5.25);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("formatSavingsDelta", () => {
  it("formats positive and zero savings as $X.XX less", () => {
    expect(formatSavingsDelta(1.5)).toBe("$1.50 less");
    expect(formatSavingsDelta(0)).toBe("$0.00 less");
    expect(formatSavingsDelta(-0)).toBe("$0.00 less");
  });

  it("formats negative savings under health priority as +$X.XX more", () => {
    expect(formatSavingsDelta(-1.25)).toBe("+$1.25 more");
  });
});
