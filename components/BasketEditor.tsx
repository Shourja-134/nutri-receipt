"use client";

import type { Product, BasketLine } from "@/lib/types";
import { MaterialIcon } from "@/components/studio/StudioPrimitives";

export type { BasketLine };

export function BasketEditor({
  basket,
  products,
  onChange,
  onAnalyze
}: {
  basket: BasketLine[];
  products: Product[];
  onChange: (basket: BasketLine[]) => void;
  onAnalyze: () => void;
}) {
  const selected = (id: string) => products.find((product) => product.id === id);
  const total = basket.reduce(
    (sum, line) => sum + (selected(line.productId)?.price ?? 0) * line.quantity,
    0
  );

  const update = (index: number, patch: Partial<BasketLine>) => {
    onChange(basket.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)));
  };

  return (
    <section className="space-y-gutter-lg">
      <div className="studio-card border-t-2 border-t-action p-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-sm text-action uppercase tracking-wider">
            Basket Input · Step 02
          </p>
          <h2 className="mt-gutter-xs font-headline text-headline-md text-on-surface">
            What are you shopping for?
          </h2>
          <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">
            Add the items you buy. We’ll find realistic, rule-verified alternatives.
          </p>
        </div>
        <div className="rounded-md border border-outline-variant bg-surface-container-high px-gutter-lg py-gutter-sm text-right shrink-0">
          <span className="block font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
            Basket total
          </span>
          <strong className="font-mono text-lg text-on-surface tabular-nums">
            ${total.toFixed(2)}
          </strong>
        </div>
      </div>

      <div className="studio-card p-gutter-lg space-y-gutter-md">
        {basket.length === 0 ? (
          <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-high px-gutter-xl py-section text-center">
            <span className="mx-auto grid h-10 w-10 place-items-center rounded-md bg-primary/15 border border-accent/40 text-accent">
              <MaterialIcon name="add_shopping_cart" className="text-[20px]" />
            </span>
            <p className="mt-gutter-md font-title text-title-sm text-on-surface">
              Your basket is ready for its first item
            </p>
            <p className="mt-1 font-body text-body-sm text-on-surface-variant">
              Use the picker below or click items from the left catalog sidebar.
            </p>
          </div>
        ) : (
          basket.map((line, index) => {
            const product = selected(line.productId);

            return (
              <div
                key={`${line.productId}-${index}`}
                className="rounded-md border border-outline-variant bg-surface-container-high p-gutter-md hover:border-outline transition-colors duration-state-change"
              >
                <div className="flex items-start justify-between gap-gutter-md">
                  <div className="min-w-0">
                    <strong className="font-title text-title-sm text-on-surface">
                      {product?.name ?? line.productId}
                    </strong>
                    <p className="mt-0.5 font-mono text-mono-xs text-on-surface-variant tabular-nums">
                      ${product?.price.toFixed(2)} each · {product?.prepMinutes} min prep · score{" "}
                      {product?.nutritionScore}/10
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${product?.name} from basket`}
                    className="inline-flex items-center gap-1 rounded px-gutter-sm py-1 font-label text-label-sm text-error hover:bg-error/15 transition-colors duration-state-change shrink-0"
                    onClick={() => onChange(basket.filter((_, lineIndex) => lineIndex !== index))}
                  >
                    <MaterialIcon name="close" className="text-[14px]" />
                    <span>Remove</span>
                  </button>
                </div>

                <div className="mt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md border-t border-outline-variant pt-gutter-sm">
                  <label className="flex items-center gap-gutter-sm font-label text-label-md">
                    <span className="text-on-surface-variant">Quantity</span>
                    <input
                      aria-label={`Quantity for ${product?.name}`}
                      type="number"
                      min="1"
                      max="100"
                      value={line.quantity}
                      onChange={(event) =>
                        update(index, {
                          quantity: Math.min(100, Math.max(1, Number(event.target.value) || 1))
                        })
                      }
                      className="w-16 rounded border border-outline-variant bg-surface-container px-2 py-1 text-center font-mono text-mono-sm text-on-surface focus:border-accent focus:outline-none tabular-nums"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => update(index, { isComfortFood: !line.isComfortFood })}
                    aria-pressed={line.isComfortFood}
                    className={`inline-flex items-center gap-1.5 rounded border px-gutter-md py-1 font-label text-label-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      line.isComfortFood
                        ? "border-logic/40 bg-logic/15 text-logic"
                        : "border-outline-variant bg-surface-container text-on-surface-variant hover:text-on-surface hover:border-outline"
                    }`}
                  >
                    <MaterialIcon
                      name={line.isComfortFood ? "star" : "star_outline"}
                      className="text-[14px]"
                      filled={line.isComfortFood}
                    />
                    <span>{line.isComfortFood ? "Keeping this" : "Keep comfort food"}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}

        <label className="block pt-gutter-xs">
          <span className="sr-only">Add a product</span>
          <select
            defaultValue=""
            aria-label="Add a grocery item"
            onChange={(event) => {
              const value = event.target.value;
              if (!value) return;
              const existingIndex = basket.findIndex((line) => line.productId === value);
              if (existingIndex >= 0) {
                onChange(
                  basket.map((line, index) =>
                    index === existingIndex
                      ? { ...line, quantity: Math.min(100, line.quantity + 1) }
                      : line
                  )
                );
              } else {
                onChange([...basket, { productId: value, quantity: 1, isComfortFood: false }]);
              }
              event.currentTarget.value = "";
            }}
            className="w-full rounded border border-dashed border-outline bg-surface-container-high px-gutter-md py-2.5 font-label text-label-md text-accent focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
          >
            <option value="">+ Add a grocery item...</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} (${product.price.toFixed(2)})
              </option>
            ))}
          </select>
        </label>
      </div>

      <button
        type="button"
        disabled={basket.length === 0}
        className="studio-button-primary w-full h-9"
        onClick={onAnalyze}
      >
        <MaterialIcon name="play_arrow" className="text-[16px]" filled />
        <span>Find my smart swaps</span>
      </button>
    </section>
  );
}
