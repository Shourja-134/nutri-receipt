"use client";

import type { OptimizationResult, Product, Recommendation } from "@/lib/types";
import { formatSavingsDelta } from "@/lib/optimizer";
import {
  ArrowRight,
  Check,
  Cookie,
  CornerDownRight,
  CupSoda,
  Leaf,
  Package,
  RefreshCw,
  Snowflake,
  Sparkles,
  Star,
  TrendingUp,
  Utensils,
  Wheat
} from "lucide-react";

function CategoryThumb({
  category,
  tone
}: {
  category?: Product["category"];
  tone: "muted" | "emerald";
}) {
  const Icon =
    category === "breakfast"
      ? Wheat
      : category === "drink"
      ? CupSoda
      : category === "snack"
      ? Cookie
      : category === "frozen"
      ? Snowflake
      : category === "staple"
      ? Utensils
      : Package;

  return (
    <span
      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
        tone === "emerald"
          ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.2)]"
          : "bg-slate-800/80 border-white/10 text-zinc-400"
      }`}
    >
      <Icon className="w-5 h-5" />
    </span>
  );
}

function warningChipFor(product?: Product): { label: string; tone: "rose" | "amber" } {
  if (!product) return { label: "Lower nutrition", tone: "amber" };
  if (product.id === "sugary-cereal" || product.id === "soda") {
    return { label: "High added sugar", tone: "rose" };
  }
  if (product.id === "instant-noodles") {
    return { label: "High sodium", tone: "amber" };
  }
  if (product.id === "potato-chips" || product.id === "frozen-pizza") {
    return { label: "Saturated fats", tone: "amber" };
  }
  if (product.id === "white-bread") {
    return { label: "Refined grains", tone: "amber" };
  }
  return { label: `Score ${product.nutritionScore}/10`, tone: "amber" };
}

function benefitLabelFor(product?: Product): string {
  if (!product) return "Rule-verified swap";
  if (product.id === "rolled-oats") return "High fiber • Low glycemic";
  if (product.id === "whole-wheat-pasta") return "Whole grain • Low sodium";
  if (product.id === "roasted-chickpeas") return "Protein rich • Baked";
  if (product.id === "sparkling-water") return "Zero sugar • Hydrating";
  if (product.id === "wholegrain-bread") return "Wholegrain • High fiber";
  if (product.id === "frozen-vegetable-mix") return "Plant-rich • Quick prep";
  const tags = product.tags.slice(0, 2).map((t) => t.replace(/-/g, " "));
  return tags.length > 0 ? tags.join(" • ") : `Score ${product.nutritionScore}/10`;
}

function fiberGainFor(item: Recommendation, replacement?: Product): number {
  const hasHighFiber = replacement?.tags.includes("high-fibre");
  return hasHighFiber ? Math.max(5, Math.round(item.nutritionGain)) : Math.max(2, Math.round(item.nutritionGain * 0.6));
}

export function ResultsPanel({
  result,
  names,
  productMap,
  applied,
  onApply,
  onApplyAll,
  onRestart,
  explanations,
  explainingId,
  onExplain,
  shimmering = false
}: {
  result: OptimizationResult;
  names: Map<string, string>;
  productMap?: Map<string, Product>;
  applied: Set<string>;
  onApply: (original: string) => void;
  onApplyAll: () => void;
  onRestart: () => void;
  explanations?: Record<string, { text: string; source: string }>;
  explainingId?: string | null;
  onExplain?: (item: Recommendation) => void;
  shimmering?: boolean;
}) {
  const activeRecommendations = result.recommendations.filter((item) =>
    applied.has(item.originalProductId)
  );

  const appliedSavings = activeRecommendations.reduce((total, item) => total + item.savings, 0);
  const roundedSavings = Math.round((appliedSavings + Number.EPSILON) * 100) / 100;
  const pctReduction =
    result.totals.current > 0
      ? Math.max(0, Math.round((roundedSavings / result.totals.current) * 100))
      : 0;

  const fiberGained = activeRecommendations.reduce(
    (sum, item) => sum + fiberGainFor(item, productMap?.get(item.replacementProductId)),
    0
  );
  const scorePts = activeRecommendations.reduce(
    (sum, item) => sum + Math.round(item.nutritionGain * 1.15),
    0
  );
  const grade =
    scorePts >= 22 ? "A-" : scorePts >= 15 ? "B+" : scorePts >= 8 ? "B" : scorePts > 0 ? "B-" : "C";

  return (
    <section className="space-y-4 animate-stage-enter" aria-live="polite">
      {/* Hero Summary Card */}
      <div className="studio-card aurora-emerald-panel specular-emerald border-emerald-400/35 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="space-y-2 min-w-0">
            <p className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-wider font-semibold text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 text-emerald-400 beacon-dot" />
              Optimized Swaps Ready
            </p>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50 leading-tight">
              {roundedSavings < 0 ? (
                <>
                  Health upgrade:{" "}
                  <span className="font-mono text-amber-300 tabular-nums">
                    +${Math.abs(roundedSavings).toFixed(2)}
                  </span>{" "}
                  on this basket.
                </>
              ) : (
                <>
                  You’re saving{" "}
                  <span className="font-mono text-emerald-400 tabular-nums">
                    ${roundedSavings.toFixed(2)}
                  </span>{" "}
                  on this basket.
                </>
              )}
            </h2>
            <p className="font-body text-xs sm:text-sm text-zinc-300">
              {activeRecommendations.length} of {result.recommendations.length} swaps accepted •{" "}
              {roundedSavings >= 0
                ? `Your basket cost reduced by ${pctReduction}%`
                : "Maximizing nutrition density"}{" "}
              • +{fiberGained}g total fiber added
            </p>
          </div>

          {/* 3 Nested Glass KPI Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
            <div className="studio-card-inset specular-emerald p-3.5 min-w-[124px]">
              <div className="flex items-center gap-1.5 text-zinc-400">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-label text-xs">Total Saved</span>
              </div>
              <strong
                className={`mt-1.5 block font-mono text-lg font-bold tabular-nums ${
                  roundedSavings < 0 ? "text-amber-300" : "text-emerald-300"
                }`}
              >
                {roundedSavings < 0
                  ? `+$${Math.abs(roundedSavings).toFixed(2)}`
                  : `$${roundedSavings.toFixed(2)}`}
              </strong>
              <span className="font-body text-xs text-zinc-400">
                {roundedSavings < 0 ? "Health upgrade" : `${pctReduction}% reduction`}
              </span>
            </div>

            <div className="studio-card-inset specular-sky p-3.5 min-w-[124px]">
              <div className="flex items-center gap-1.5 text-zinc-400">
                <Leaf className="w-3.5 h-3.5 text-sky-400" />
                <span className="font-label text-xs">Fiber Gained</span>
              </div>
              <strong className="mt-1.5 block font-mono text-lg font-bold text-sky-300 tabular-nums">
                +{fiberGained}g
              </strong>
              <span className="font-body text-xs text-zinc-400">
                {fiberGained >= 12 ? "Daily target met" : "Fiber boost"}
              </span>
            </div>

            <div className="studio-card-inset specular-violet p-3.5 min-w-[128px]">
              <div className="flex items-center gap-1.5 text-zinc-400">
                <Star className="w-3.5 h-3.5 text-violet-400" />
                <span className="font-label text-xs">Nutrition Score</span>
              </div>
              <strong className="mt-1.5 block font-mono text-lg font-bold text-violet-300 tabular-nums">
                +{scorePts} pts
              </strong>
              <span className="font-body text-xs text-emerald-300 font-medium">{grade} Grade</span>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {result.recommendations.length === 0 && (
        <div className="studio-card p-8 text-center">
          <span
            className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300"
            aria-hidden="true"
          >
            <Check className="w-5 h-5" />
          </span>
          <h3 className="mt-3 font-title text-base font-semibold text-zinc-100">
            Your basket already fits your rules
          </h3>
          <p className="mt-1 font-body text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
            We didn’t find a verified swap that would improve your basket under your current rules.
            Adjust your preferences in the Rules Inspector or add more items.
          </p>
        </div>
      )}

      {/* Bulk Accept Action (when not all applied) */}
      {result.recommendations.length > 0 && applied.size < result.recommendations.length && (
        <button type="button" className="studio-button-emerald w-full h-10" onClick={onApplyAll}>
          <Check className="w-4 h-4" />
          <span>
            Accept all {result.recommendations.length} verified{" "}
            {result.recommendations.length === 1 ? "swap" : "swaps"}
          </span>
        </button>
      )}

      {/* Swap Comparison Rows */}
      <div className="space-y-3">
        {result.recommendations.map((item) => {
          const isApplied = applied.has(item.originalProductId);
          const original = productMap?.get(item.originalProductId);
          const replacement = productMap?.get(item.replacementProductId);
          const warning = warningChipFor(original);
          const benefit = benefitLabelFor(replacement);
          const explanation = explanations?.[item.originalProductId];
          const isExplaining = explainingId === item.originalProductId;

          return (
            <article
              key={item.originalProductId}
              className={`studio-card p-3.5 sm:p-4 space-y-3 transition-all duration-200 ${
                shimmering ? "optimize-shimmer" : ""
              } ${
                isApplied
                  ? "specular-emerald border-emerald-400/35"
                  : "border-white/10 opacity-80"
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_144px_1fr] items-center gap-3">
                {/* Left: Current Item Glass Card */}
                <div className="studio-card-inset p-3.5 flex items-start gap-3">
                  <CategoryThumb category={original?.category} tone="muted" />
                  <div className="min-w-0 flex-1">
                    <p className="font-label text-xs uppercase tracking-wider text-zinc-500">
                      Current item
                    </p>
                    <h3 className="font-title text-sm font-semibold text-zinc-200 truncate">
                      {names.get(item.originalProductId) ?? item.originalProductId}
                    </h3>
                    <p className="font-mono text-xs text-zinc-400 tabular-nums mt-0.5">
                      {original?.packSizeLabel ?? "Standard"} • $
                      {(original?.price ?? 0).toFixed(2)}
                    </p>
                    <span
                      className={`mt-2 inline-block px-2 py-0.5 rounded-md border font-label text-xs font-medium ${
                        warning.tone === "rose"
                          ? "bg-rose-500/15 border-rose-400/35 text-rose-300"
                          : "bg-amber-500/15 border-amber-400/35 text-amber-300"
                      }`}
                    >
                      {warning.label}
                    </span>
                  </div>
                </div>

                {/* Center Bridge: Directional Glow Arrow */}
                <div className="flex flex-col items-center justify-center gap-1.5 px-1 py-1">
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums ${
                      item.savings < 0 ? "text-amber-300" : "text-cyan-300"
                    }`}
                  >
                    <CornerDownRight className="w-3.5 h-3.5" />
                    <span>
                      {item.savings < 0
                        ? formatSavingsDelta(item.savings)
                        : `Swap to save $${item.savings.toFixed(2)}`}
                    </span>
                  </span>

                  <div className="flex items-center w-full gap-1">
                    <div className="swap-flow-track flex-1" />
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  </div>

                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 font-label text-xs font-medium text-emerald-300">
                    <Sparkles className="w-3 h-3" />
                    <span>Verified Swap</span>
                  </span>
                </div>

                {/* Right: Recommended Swap Glass Card */}
                <div
                  className={`rounded-xl p-3.5 border flex items-start justify-between gap-3 transition-colors ${
                    isApplied
                      ? "bg-emerald-500/[0.08] border-emerald-400/35 shadow-[inset_0_1px_0_rgba(167,243,208,0.12)]"
                      : "studio-card-inset"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <CategoryThumb category={replacement?.category} tone="emerald" />
                    <div className="min-w-0">
                      <p className="font-label text-xs uppercase tracking-wider text-emerald-300 font-semibold">
                        Recommended swap
                      </p>
                      <h3 className="font-title text-sm font-semibold text-zinc-50 truncate">
                        {names.get(item.replacementProductId) ?? item.replacementProductId}
                      </h3>
                      <p className="font-mono text-xs text-zinc-300 tabular-nums mt-0.5">
                        {replacement?.packSizeLabel ?? "Verified"} • $
                        {(replacement?.price ?? 0).toFixed(2)}
                      </p>
                      <span className="mt-2 inline-block px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 font-label text-xs font-medium text-emerald-200">
                        {benefit}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-pressed={isApplied}
                      onClick={() => onApply(item.originalProductId)}
                      className={
                        isApplied
                          ? "studio-button-emerald px-3 py-1.5 min-h-[30px]"
                          : "studio-button-secondary px-3 py-1.5 min-h-[30px]"
                      }
                    >
                      {isApplied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Accepted</span>
                        </>
                      ) : (
                        <span>+ Accept</span>
                      )}
                    </button>

                    {onExplain && (
                      <button
                        type="button"
                        disabled={isExplaining}
                        onClick={() => onExplain(item)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 font-label text-xs text-violet-300 transition-colors disabled:opacity-50"
                      >
                        {isExplaining ? "Explaining..." : "✦ Explain"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {explanation && (
                <div className="rounded-xl bg-violet-500/10 border border-violet-400/30 px-3.5 py-2.5 text-xs text-zinc-200 flex items-start justify-between gap-3">
                  <div>
                    <span className="font-semibold text-violet-300 mr-1.5">
                      Grounded Explanation ({explanation.source}):
                    </span>
                    <span>{explanation.text}</span>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {result.exclusions.length > 0 && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-4 py-3 font-body text-xs text-amber-200">
          {result.exclusions.length}{" "}
          {result.exclusions.length === 1 ? "item stays" : "items stay"} unchanged due to comfort
          food locks or your active dietary/prep rules.
        </div>
      )}

      <button type="button" onClick={onRestart} className="studio-button-secondary w-full h-10">
        <RefreshCw className="w-4 h-4" />
        <span>Start a new basket</span>
      </button>
    </section>
  );
}
