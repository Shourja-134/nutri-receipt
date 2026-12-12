"use client";

import type { Product, BasketLine } from "@/lib/types";
import { Lock, Play, Plus, ShoppingCart, ShieldCheck, Unlock, X } from "lucide-react";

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
    <section className="space-y-4 animate-stage-enter">
      {/* Header Summary */}
      <div className="studio-card aurora-hero specular-sky p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 font-label text-label-sm text-sky-400 uppercase tracking-wider font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 text-sky-400 beacon-dot" />
            Basket Input · Step 02
          </p>
          <h2 className="mt-1 font-headline text-xl sm:text-2xl font-bold text-zinc-50 tracking-tight">
            What are you shopping for?
          </h2>
          <p className="mt-1 font-body text-xs sm:text-sm text-zinc-300">
            Verify items in your basket. Lock comfort foods to protect them from swaps.
          </p>
        </div>

        <div className="studio-card-inset px-4 py-2.5 text-right shrink-0">
          <span className="block font-label text-xs uppercase tracking-wider text-zinc-400">
            Basket total
          </span>
          <strong className="font-mono text-xl font-bold text-zinc-50 tabular-nums">
            ${total.toFixed(2)}
          </strong>
        </div>
      </div>

      {/* Basket Items Container */}
      <div className="studio-card specular-violet p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between pb-1">
          <h3 className="font-title text-sm font-semibold text-zinc-100">
            Verified Basket Items ({basket.length})
          </h3>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            {basket.filter((b) => b.isComfortFood).length} comfort locked
          </span>
        </div>

        {basket.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-slate-900/50 px-6 py-12 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-violet-500/15 border border-violet-400/35 text-violet-300">
              <ShoppingCart className="w-5 h-5" />
            </span>
            <p className="mt-3 font-title text-sm font-semibold text-zinc-100">
              Your basket is ready for its first item
            </p>
            <p className="mt-1 font-body text-xs text-zinc-400">
              Use the picker below or click + on items in the Quick-Add Catalog.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {basket.map((line, index) => {
              const product = selected(line.productId);
              const locked = line.isComfortFood;

              return (
                <div
                  key={`${line.productId}-${index}`}
                  className={`rounded-xl border p-3.5 transition-all duration-150 ${
                    locked
                      ? "bg-amber-500/[0.08] border-amber-400/45 shadow-[0_0_20px_rgba(245,158,11,0.12)]"
                      : "studio-card-inset interactive-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="font-title text-sm font-semibold text-zinc-100">
                          {product?.name ?? line.productId}
                        </strong>
                        {product && (
                          <span className="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 font-mono text-xs text-zinc-300 tabular-nums">
                            score {product.nutritionScore}/10
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-zinc-400 tabular-nums">
                        {product?.packSizeLabel ? `${product.packSizeLabel} · ` : ""}$
                        {product?.price.toFixed(2)} each · {product?.prepMinutes}m prep
                      </p>
                      {locked && (
                        <p className="mt-1 font-body text-xs text-amber-300/90">
                          No swaps will be suggested for this item
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${product?.name} from basket`}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-label text-xs text-rose-300 hover:bg-rose-500/15 transition-colors shrink-0"
                      onClick={() => onChange(basket.filter((_, lineIndex) => lineIndex !== index))}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2.5">
                    <label className="flex items-center gap-2 font-label text-xs">
                      <span className="text-zinc-400">Qty</span>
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
                        className="w-16 rounded-lg border border-white/10 bg-slate-950/80 px-2 py-1 text-center font-mono text-xs text-zinc-100 focus:border-violet-400 focus:outline-none tabular-nums"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => update(index, { isComfortFood: !locked })}
                      aria-pressed={locked}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-label text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        locked
                          ? "border-amber-400/50 bg-amber-500/20 text-amber-200 shadow-[0_0_14px_rgba(245,158,11,0.2)]"
                          : "border-emerald-400/35 bg-emerald-500/15 text-emerald-300 hover:border-amber-400/40 hover:bg-amber-500/15 hover:text-amber-200"
                      }`}
                    >
                      {locked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Locked Comfort Food</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Verified · Keep comfort</span>
                          <Unlock className="w-3 h-3 opacity-70" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <label className="block pt-1">
          <span className="sr-only">Add a product</span>
          <div className="relative flex items-center">
            <Plus className="w-4 h-4 text-violet-300 absolute left-3 pointer-events-none" />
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
              className="w-full rounded-xl border border-dashed border-white/20 bg-slate-900/70 pl-9 pr-3 py-2.5 font-label text-xs font-medium text-violet-200 focus:border-violet-400 focus:ring-1 focus:ring-violet-400 focus:outline-none"
            >
              <option value="">Add a grocery item...</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} (${product.price.toFixed(2)})
                </option>
              ))}
            </select>
          </div>
        </label>
      </div>

      <button
        type="button"
        disabled={basket.length === 0}
        className="studio-button-primary w-full h-10"
        onClick={onAnalyze}
      >
        <Play className="w-4 h-4 fill-current" />
        <span>Find my smart swaps</span>
      </button>
    </section>
  );
}
