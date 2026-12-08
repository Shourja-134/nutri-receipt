"use client";

import type { OptimizationResult, Recommendation } from "@/lib/types";
import { formatSavingsDelta } from "@/lib/optimizer";
import { MaterialIcon } from "@/components/studio/StudioPrimitives";

export function ResultsPanel({
  result,
  names,
  applied,
  onApply,
  onApplyAll,
  onRestart,
  explanations,
  explainingId,
  onExplain
}: {
  result: OptimizationResult;
  names: Map<string, string>;
  applied: Set<string>;
  onApply: (original: string) => void;
  onApplyAll: () => void;
  onRestart: () => void;
  explanations?: Record<string, { text: string; source: string }>;
  explainingId?: string | null;
  onExplain?: (item: Recommendation) => void;
}) {
  const appliedSavings = result.recommendations
    .filter((item) => applied.has(item.originalProductId))
    .reduce((total, item) => total + item.savings, 0);

  return (
    <section className="space-y-gutter-lg">
      {/* Impact Summary Card */}
      <div
        className="studio-card border-t-2 border-t-ai p-gutter-xl space-y-gutter-lg"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div>
            <p className="font-label text-label-sm uppercase tracking-wider text-ai">
              Your basket impact · Step 03
            </p>
            <h2 className="mt-gutter-xs font-headline text-headline-md text-on-surface">
              Make the change that fits
            </h2>
            <p className="mt-gutter-xs max-w-md font-body text-body-md text-on-surface-variant">
              Apply swaps below to update your basket total. Every recommendation respects your rules.
            </p>
          </div>
          <div
            className={`rounded-md border px-gutter-lg py-gutter-sm text-right shrink-0 ${
              result.totals.savings < 0
                ? "bg-logic/15 border-logic/30"
                : "bg-success/15 border-success/30"
            }`}
          >
            <p
              className={`font-label text-label-sm uppercase tracking-wider ${
                result.totals.savings < 0 ? "text-logic" : "text-success"
              }`}
            >
              {result.totals.savings < 0 ? "Health upgrade cost" : "Available savings"}
            </p>
            <strong
              className={`mt-0.5 block font-mono text-xl tabular-nums ${
                result.totals.savings < 0 ? "text-logic" : "text-success"
              }`}
            >
              {result.totals.savings < 0
                ? `+$${Math.abs(result.totals.savings).toFixed(2)}`
                : `$${result.totals.savings.toFixed(2)}`}
            </strong>
          </div>
        </div>

        <div className="grid gap-gutter-sm sm:grid-cols-3">
          <div className="rounded-md border border-outline-variant bg-surface-container-high p-gutter-md">
            <p className="font-label text-label-sm text-on-surface-variant">Current basket</p>
            <strong className="mt-1 block font-mono text-lg text-on-surface tabular-nums">
              ${result.totals.current.toFixed(2)}
            </strong>
          </div>
          <div className="rounded-md border border-outline-variant bg-surface-container-high p-gutter-md">
            <p className="font-label text-label-sm text-on-surface-variant">After applied swaps</p>
            <strong className="mt-1 block font-mono text-lg text-on-surface tabular-nums">
              ${(result.totals.current - appliedSavings).toFixed(2)}
            </strong>
          </div>
          <div className="rounded-md border border-accent/40 bg-primary/15 p-gutter-md">
            <p className="font-label text-label-sm text-accent">
              {appliedSavings < 0 ? "Added cost" : "Saved so far"}
            </p>
            <strong className="mt-1 block font-mono text-lg text-accent tabular-nums">
              {appliedSavings < 0
                ? `+$${Math.abs(appliedSavings).toFixed(2)}`
                : `$${appliedSavings.toFixed(2)}`}
            </strong>
          </div>
        </div>

        <p className="font-mono text-mono-xs text-on-surface-variant">
          {applied.size === 0
            ? "No swaps applied yet."
            : appliedSavings > 0
            ? `$${appliedSavings.toFixed(2)} saved with the swaps you applied.`
            : appliedSavings < 0
            ? `+$${Math.abs(appliedSavings).toFixed(2)} extra for the healthier swaps you applied.`
            : "$0.00 price change with the swaps you applied."}
        </p>
      </div>

      {result.recommendations.length > 0 && (
        <button type="button" className="studio-button-primary w-full h-9" onClick={onApplyAll}>
          <MaterialIcon name="done_all" className="text-[16px]" />
          <span>
            Apply all {result.recommendations.length} eligible{" "}
            {result.recommendations.length === 1 ? "swap" : "swaps"}
          </span>
        </button>
      )}

      {result.recommendations.length === 0 && (
        <div className="studio-card p-gutter-xl text-center">
          <span
            className="mx-auto grid h-10 w-10 place-items-center rounded-md bg-success/15 border border-success/30 text-success"
            aria-hidden="true"
          >
            <MaterialIcon name="check" className="text-[20px]" />
          </span>
          <h3 className="mt-gutter-md font-title text-title-md text-on-surface">
            Your basket already fits your rules
          </h3>
          <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">
            We didn’t find a verified swap that would improve your basket. You can adjust your
            preferences or start with different items.
          </p>
        </div>
      )}

      <div className="space-y-gutter-md">
        {result.recommendations.map((item) => {
          const isApplied = applied.has(item.originalProductId);
          const explanation = explanations?.[item.originalProductId];
          const isExplaining = explainingId === item.originalProductId;

          return (
            <article
              key={item.originalProductId}
              className={`studio-card border-t-2 p-gutter-lg transition-colors duration-state-change ${
                isApplied
                  ? "border-accent border-t-success ring-1 ring-accent/35"
                  : "border-t-trigger hover:border-outline"
              }`}
            >
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="min-w-0">
                  <p className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                    Swap candidate
                  </p>
                  <p className="mt-1 font-body text-body-sm text-on-surface-variant line-through">
                    {names.get(item.originalProductId) ?? item.originalProductId}
                  </p>
                  <h3 className="mt-0.5 font-title text-title-md text-on-surface flex items-center gap-gutter-xs">
                    <MaterialIcon name="arrow_forward" className="text-[16px] text-trigger" />
                    <span>{names.get(item.replacementProductId) ?? item.replacementProductId}</span>
                  </h3>
                </div>
                <span
                  className={`shrink-0 rounded border px-gutter-sm py-0.5 font-mono text-mono-xs tabular-nums ${
                    item.savings < 0
                      ? "bg-logic/15 border-logic/30 text-logic"
                      : "bg-success/15 border-success/30 text-success"
                  }`}
                >
                  {formatSavingsDelta(item.savings)}
                </span>
              </div>

              <div className="mt-gutter-md flex flex-wrap gap-gutter-sm">
                <span className="px-gutter-sm py-0.5 rounded bg-surface-container-high border border-outline-variant font-mono text-mono-xs text-ai">
                  +{item.nutritionGain} nutrition
                </span>
                <span className="px-gutter-sm py-0.5 rounded bg-surface-container-high border border-outline-variant font-label text-label-sm text-on-surface-variant">
                  Fits preferences
                </span>
                <span className="px-gutter-sm py-0.5 rounded bg-surface-container-high border border-outline-variant font-label text-label-sm text-on-surface-variant">
                  No extra prep
                </span>
              </div>

              {explanation ? (
                <div className="mt-gutter-md rounded bg-surface-container-high border border-outline-variant p-gutter-md space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-ai uppercase tracking-wider">
                      Grounded Explanation ({explanation.source})
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface">{explanation.text}</p>
                </div>
              ) : (
                <p className="mt-gutter-md font-body text-body-sm text-on-surface-variant">
                  A verified alternative that fits the rules you selected.
                </p>
              )}

              <div className="mt-gutter-md flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  aria-pressed={isApplied}
                  className={
                    isApplied
                      ? "studio-button-secondary flex-1 h-8"
                      : "studio-button-primary flex-1 h-8"
                  }
                  onClick={() => onApply(item.originalProductId)}
                >
                  <MaterialIcon name={isApplied ? "undo" : "check"} className="text-[15px]" />
                  <span>{isApplied ? "Applied · Undo" : "Apply swap"}</span>
                </button>

                {onExplain && (
                  <button
                    type="button"
                    disabled={isExplaining}
                    onClick={() => onExplain(item)}
                    className="studio-button-secondary h-8 shrink-0"
                  >
                    <MaterialIcon name="psychology" className="text-[15px] text-ai" />
                    <span>{isExplaining ? "Explaining..." : "Explain"}</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {result.exclusions.length > 0 && (
        <div className="rounded-md bg-logic/10 border border-logic/30 p-gutter-md font-body text-body-sm text-logic">
          Some items stay as they are because there is no verified swap that fits your rules.
        </div>
      )}

      <button type="button" onClick={onRestart} className="studio-button-secondary w-full h-9">
        <MaterialIcon name="refresh" className="text-[16px]" />
        <span>Start a new basket</span>
      </button>
    </section>
  );
}
