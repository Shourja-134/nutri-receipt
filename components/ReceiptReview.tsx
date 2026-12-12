"use client";

import { ArrowRight, Plus, Receipt, RefreshCw, ScanLine, Trash2, Upload } from "lucide-react";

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
  onBack,
  previewUrl,
  fileName,
  onUploadAnother
}: {
  items: ReceiptLine[];
  onChange: (items: ReceiptLine[]) => void;
  onConfirm: () => void;
  onBack: () => void;
  previewUrl?: string | null;
  fileName?: string | null;
  onUploadAnother?: () => void;
}) {
  const estimatedSubtotal = items.reduce(
    (sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1),
    0
  );

  return (
    <section className="space-y-4 animate-stage-enter">
      {/* Header Banner */}
      <div className="studio-card aurora-emerald-panel specular-emerald p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-2 font-label text-label-sm text-emerald-300 uppercase tracking-wider font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 text-emerald-400 beacon-dot" />
            OCR Receipt Parsing & Verification · {items.length}{" "}
            {items.length === 1 ? "item" : "items"}
          </p>
          <h2 className="font-headline text-xl sm:text-2xl font-bold text-zinc-50 tracking-tight">
            Review your <span className="text-emerald-300">parsed basket.</span>
          </h2>
          <p className="font-body text-xs sm:text-sm text-zinc-300">
            Edit unclear line items or remove extras before matching to the deterministic catalog.
          </p>
        </div>

        <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 font-mono text-xs text-emerald-300 tabular-nums shrink-0 flex items-center gap-1.5">
          <ScanLine className="w-3.5 h-3.5" />
          OCR Active
        </span>
      </div>

      {/* Dual-Pane OCR Visual + Editable Line Items */}
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        {/* Left: Receipt OCR Scan Preview */}
        <div className="studio-card specular-emerald p-4 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-title text-sm font-semibold text-zinc-100">Receipt OCR Scan</h3>
              <p className="font-mono text-xs text-zinc-400 truncate">
                {fileName || "receipt_scan.jpg"} · {items.length} detected
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 font-label text-xs text-emerald-300 shrink-0">
              Parsed
            </span>
          </div>

          <div className="relative rounded-xl bg-slate-950/90 border border-white/10 p-4 flex items-center justify-center overflow-hidden min-h-[240px]">
            <div className="ocr-laser-beam" aria-hidden="true" />
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Uploaded grocery receipt preview"
                className="max-h-64 w-auto rounded-md object-contain shadow-2xl border border-white/15"
              />
            ) : (
              <div className="w-full max-w-[260px] rounded-lg bg-slate-100 text-zinc-900 p-4 font-mono text-xs space-y-2 shadow-2xl">
                <div className="text-center border-b border-dashed border-zinc-400 pb-2">
                  <p className="font-bold tracking-wide">GROCERY RECEIPT</p>
                  <p className="text-zinc-500">OCR Line Extraction</p>
                </div>
                {items.length === 0 ? (
                  <p className="text-center text-zinc-500 py-4">No parsed lines yet</p>
                ) : (
                  <div className="space-y-1.5">
                    {items.slice(0, 6).map((line, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-2 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-600/35"
                      >
                        <span className="truncate font-semibold">
                          [OCR] {line.rawLabel || "Unlabeled item"}
                        </span>
                        <span className="tabular-nums shrink-0">
                          {line.price !== null ? `$${line.price.toFixed(2)}` : "--"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="border-t border-dashed border-zinc-400 pt-2 flex justify-between font-bold">
                  <span>SUBTOTAL</span>
                  <span className="tabular-nums">${estimatedSubtotal.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="studio-button-secondary" onClick={onBack}>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <button
              type="button"
              className="studio-button-secondary"
              onClick={onUploadAnother ?? onBack}
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Upload new photo</span>
            </button>
          </div>
        </div>

        {/* Right: Editable Parsed Lines */}
        <div className="studio-card specular-violet p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-title text-sm font-semibold text-zinc-100">
              Parsed Basket Lines ({items.length})
            </h3>
            <span className="px-2.5 py-0.5 rounded-lg bg-slate-950/80 border border-white/10 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
              ${estimatedSubtotal.toFixed(2)}
            </span>
          </div>

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-slate-900/50 px-6 py-10 text-center">
              <Receipt className="w-7 h-7 text-zinc-400 mx-auto" />
              <p className="mt-2 font-title text-sm font-semibold text-zinc-100">No items found yet</p>
              <p className="mt-1 font-body text-xs text-zinc-400">
                Add the items from your receipt below to continue.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-0.5">
              {items.map((item, index) => {
                const confidenceBadge =
                  item.confidence === "low"
                    ? "bg-rose-500/15 border-rose-400/35 text-rose-300"
                    : item.confidence === "medium"
                    ? "bg-amber-500/15 border-amber-400/35 text-amber-300"
                    : "bg-emerald-500/15 border-emerald-400/35 text-emerald-300";

                return (
                  <div key={index} className="studio-card-inset p-3 space-y-2">
                    <div className="flex items-center gap-2">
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
                        className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950/75 px-3 py-1.5 font-mono text-xs text-zinc-100 focus:border-violet-400 focus:ring-1 focus:ring-violet-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Delete ${item.rawLabel || `item ${index + 1}`}`}
                        onClick={() => onChange(items.filter((_, lineIndex) => lineIndex !== index))}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-label text-xs text-rose-300 hover:bg-rose-500/15 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-zinc-400">
                      <span className="tabular-nums">
                        {item.price === null ? "Price unclear" : `$${item.price.toFixed(2)}`} · Qty{" "}
                        {item.quantity ?? 1}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full border ${confidenceBadge}`}>
                        {item.confidence} confidence
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() =>
                onChange([...items, { rawLabel: "", price: null, quantity: 1, confidence: "low" }])
              }
              className="studio-button-secondary w-full"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>Add a missing item</span>
            </button>

            <button
              type="button"
              disabled={!items.some((item) => item.rawLabel.trim())}
              className="studio-button-primary w-full h-10"
              onClick={onConfirm}
            >
              <span>Match items to basket</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
