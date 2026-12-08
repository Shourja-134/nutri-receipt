"use client";

import { MaterialIcon } from "@/components/studio/StudioPrimitives";

export type ReceiptLine = {
  rawLabel: string;
  price: number | null;
  quantity: number | null;
  confidence: "high" | "medium" | "low";
};

export function ReceiptReview({
  items,
  onChange,
  onConfirm,
  onBack
}: {
  items: ReceiptLine[];
  onChange: (items: ReceiptLine[]) => void;
  onConfirm: () => void;
  onBack: () => void;
}) {
  return (
    <section className="studio-card border-t-2 border-t-trigger p-gutter-xl space-y-gutter-lg">
      <div className="flex items-start justify-between gap-gutter-md border-b border-outline-variant pb-gutter-lg">
        <div>
          <p className="font-label text-label-sm text-trigger uppercase tracking-wider">
            Receipt Review · {items.length} {items.length === 1 ? "item" : "items"}
          </p>
          <h2 className="mt-gutter-xs font-headline text-headline-md text-on-surface">
            Does everything look right?
          </h2>
          <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">
            Edit unclear names or remove items you didn’t buy. We won’t optimize an unreviewed receipt.
          </p>
        </div>
        <span className="px-gutter-sm py-0.5 rounded bg-trigger/15 border border-trigger/30 font-mono text-mono-xs text-trigger tabular-nums shrink-0">
          OCR
        </span>
      </div>

      {items.length === 0 && (
        <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-high px-gutter-xl py-section text-center">
          <MaterialIcon name="receipt_long" className="text-[28px] text-on-surface-variant" />
          <p className="mt-gutter-sm font-title text-title-sm text-on-surface">No items found yet</p>
          <p className="mt-1 font-body text-body-sm text-on-surface-variant">
            Add the items from your receipt below to continue.
          </p>
        </div>
      )}

      <div className="space-y-gutter-sm">
        {items.map((item, index) => {
          const confidenceBadge =
            item.confidence === "low"
              ? "bg-error/15 border-error/30 text-error"
              : item.confidence === "medium"
              ? "bg-logic/15 border-logic/30 text-logic"
              : "bg-success/15 border-success/30 text-success";

          return (
            <div
              key={index}
              className="rounded-md border border-outline-variant bg-surface-container-high p-gutter-md space-y-gutter-sm"
            >
              <div className="flex items-center gap-gutter-sm">
                <input
                  aria-label={`Receipt item ${index + 1}`}
                  value={item.rawLabel}
                  onChange={(event) =>
                    onChange(
                      items.map((line, lineIndex) =>
                        lineIndex === index ? { ...line, rawLabel: event.target.value } : line
                      )
                    )
                  }
                  className="min-w-0 flex-1 rounded border border-outline-variant bg-surface-container px-gutter-md py-1.5 font-mono text-mono-sm text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={`Delete ${item.rawLabel || `item ${index + 1}`}`}
                  onClick={() => onChange(items.filter((_, lineIndex) => lineIndex !== index))}
                  className="inline-flex items-center gap-1 rounded px-gutter-sm py-1.5 font-label text-label-sm text-error hover:bg-error/15 transition-colors duration-state-change"
                >
                  <MaterialIcon name="delete" className="text-[15px]" />
                  <span>Delete</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm font-mono text-mono-xs text-on-surface-variant">
                <span className="tabular-nums">
                  {item.price === null ? "Price unclear" : `$${item.price.toFixed(2)}`} · Qty{" "}
                  {item.quantity ?? 1}
                </span>
                <span className={`px-gutter-sm py-0.5 rounded border ${confidenceBadge}`}>
                  {item.confidence} confidence
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() =>
          onChange([...items, { rawLabel: "", price: null, quantity: 1, confidence: "low" }])
        }
        className="studio-button-secondary w-full h-9"
      >
        <MaterialIcon name="add" className="text-[16px]" />
        <span>Add a missing item</span>
      </button>

      <div className="grid gap-gutter-sm sm:grid-cols-2 pt-gutter-xs">
        <button type="button" className="studio-button-secondary h-9" onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          disabled={!items.some((item) => item.rawLabel.trim())}
          className="studio-button-primary h-9"
          onClick={onConfirm}
        >
          <span>Match items to basket</span>
          <MaterialIcon name="arrow_forward" className="text-[16px]" />
        </button>
      </div>
    </section>
  );
}
