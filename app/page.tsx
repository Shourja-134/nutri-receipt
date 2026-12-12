"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { products, CATALOG_VERSION } from "@/lib/catalog";
import type {
  BasketLine,
  OptimizationResult,
  Preferences,
  ReceiptLine,
  Recommendation
} from "@/lib/types";
import { BasketEditor } from "@/components/BasketEditor";
import { QuickSetup } from "@/components/QuickSetup";
import { ReceiptReview } from "@/components/ReceiptReview";
import { ResultsPanel } from "@/components/ResultsPanel";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { StudioTopBar } from "@/components/studio/StudioTopBar";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronRight,
  CornerDownRight,
  Plus,
  Receipt,
  Search,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Zap
} from "lucide-react";

const defaults: Preferences = {
  priority: "balanced",
  maxPrepMinutes: 15,
  dietaryTags: [],
  excludedAllergens: [],
  cuisinePreferences: ["Indian-friendly"]
};

const demoBasket: BasketLine[] = [
  { productId: "sugary-cereal", quantity: 1, isComfortFood: false },
  { productId: "instant-noodles", quantity: 1, isComfortFood: false },
  { productId: "potato-chips", quantity: 1, isComfortFood: false },
  { productId: "soda", quantity: 1, isComfortFood: true }
];

type Stage = "landing" | "setup" | "basket" | "receipt-review" | "results";

const STAGE_LABELS: Record<Stage, string> = {
  landing: "Ready",
  setup: "Rules",
  "receipt-review": "OCR Review",
  basket: "Basket",
  results: "Ready"
};

export default function Home() {
  const [accessState, setAccessState] = useState<"checking" | "login" | "app">("checking");
  const [stage, setStage] = useState<Stage>("landing");
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const [basket, setBasket] = useState<BasketLine[]>([]);
  const [draftItems, setDraftItems] = useState<ReceiptLine[]>([]);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null);
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [shimmering, setShimmering] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [addedFlashId, setAddedFlashId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [explanations, setExplanations] = useState<
    Record<string, { text: string; source: string }>
  >({});
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const productMap = useMemo(() => new Map(products.map((product) => [product.id, product])), []);
  const names = useMemo(
    () => new Map(products.map((product) => [product.id, product.name])),
    []
  );

  useEffect(() => {
    return () => {
      if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    };
  }, [receiptPreviewUrl]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        if (!response.ok) {
          if (!cancelled) setAccessState("login");
          return;
        }
        const body = await response.json();
        if (!cancelled) {
          setAccessState(body?.authenticated ? "app" : "login");
        }
      } catch {
        if (!cancelled) setAccessState("login");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const ensureSession = async () => {
    if (sessionId) return sessionId;
    try {
      const response = await fetch("/api/session", { method: "POST" });
      if (response.status === 401) {
        setAccessState("login");
        return undefined;
      }
      if (!response.ok) return undefined;
      const body = await response.json();
      const id = body?.session?.id as string | undefined;
      if (id) setSessionId(id);
      return id;
    } catch {
      return undefined;
    }
  };

  const enterApp = () => {
    setAccessState("app");
    void ensureSession();
  };

  const restart = () => {
    setBasket([]);
    setResult(null);
    setApplied(new Set());
    setExplanations({});
    setStage("landing");
    setNotice(null);
    if (receiptPreviewUrl) {
      URL.revokeObjectURL(receiptPreviewUrl);
      setReceiptPreviewUrl(null);
    }
    setReceiptFileName(null);
  };

  const signOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors during logout and clear local UI state
    }
    setSessionId(undefined);
    setAccessState("login");
    restart();
  };

  const begin = (source: "demo" | "manual" | "receipt") => {
    setNotice(null);

    if (source === "receipt") {
      inputRef.current?.click();
      return;
    }

    setBasket(source === "demo" ? demoBasket : []);
    setStage("setup");
  };

  const uploadReceipt = async (file: File) => {
    setLoading(true);
    setNotice(null);
    if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    setReceiptPreviewUrl(URL.createObjectURL(file));
    setReceiptFileName(file.name);

    try {
      const form = new FormData();
      form.set("image", file);

      const response = await fetch("/api/receipt", { method: "POST", body: form });
      const body = await response.json();
      if (response.status === 401) {
        setAccessState("login");
        return;
      }
      if (!response.ok) {
        if (Array.isArray(body?.draftItems)) {
          setDraftItems(body.draftItems);
          setNotice(
            body.error ||
              "Receipt analysis is temporarily unavailable. Review or add items manually."
          );
          setStage("receipt-review");
          return;
        }
        throw new Error(body.error || "We could not read that receipt.");
      }

      setDraftItems(body.draftItems ?? []);
      setStage("receipt-review");
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not read that receipt.";
      setNotice(message);
      setStage("landing");
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const confirmReceipt = async () => {
    setLoading(true);
    setNotice(null);

    try {
      const usable = draftItems.filter((item) => item.rawLabel.trim());
      const response = await fetch("/api/catalog-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: usable })
      });

      const body = await response.json();
      if (response.status === 401) {
        setAccessState("login");
        return;
      }
      if (!response.ok) throw new Error(body.error || "We could not match those items.");

      const matchedByProduct = new Map<string, BasketLine>();
      let matchedCount = 0;
      for (const match of body.matches as Array<{ candidates: Array<{ productId: string }> }>) {
        const candidate = match.candidates[0];
        if (!candidate) continue;
        matchedCount += 1;
        const existing = matchedByProduct.get(candidate.productId);
        if (existing) {
          existing.quantity = Math.min(100, existing.quantity + 1);
        } else {
          matchedByProduct.set(candidate.productId, {
            productId: candidate.productId,
            quantity: 1,
            isComfortFood: false
          });
        }
      }

      setBasket(Array.from(matchedByProduct.values()));
      setNotice(
        matchedCount === usable.length
          ? null
          : "Some receipt lines need a manual product choice. Review them from the basket list."
      );
      setStage("setup");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not match those items.";
      setNotice(message);
    } finally {
      setLoading(false);
    }
  };

  const triggerShimmer = () => {
    setShimmering(true);
    window.setTimeout(() => setShimmering(false), 750);
  };

  const analyzeBasket = async (targetBasket: BasketLine[] = basket) => {
    if (targetBasket.length === 0) return;
    setLoading(true);
    setNotice(null);

    try {
      const response = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          basket: targetBasket,
          preferences,
          catalogVersion: CATALOG_VERSION
        })
      });

      const body = (await response.json()) as OptimizationResult & { error?: string };
      if (response.status === 401) {
        setAccessState("login");
        return;
      }
      if (!response.ok) throw new Error(body.error || "Could not analyze this basket.");

      setResult(body);
      setApplied(new Set(body.recommendations.map((item) => item.originalProductId)));
      setExplanations({});
      setStage("results");
      triggerShimmer();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not analyze this basket.";
      setNotice(message);
    } finally {
      setLoading(false);
    }
  };

  const analyze = () => analyzeBasket(basket);

  const sendFeedback = async (
    originalProductId: string,
    replacementProductId: string,
    event: "accepted" | "dismissed"
  ) => {
    try {
      const activeSessionId = await ensureSession();
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId,
          originalProductId,
          replacementProductId,
          event,
          catalogVersion: CATALOG_VERSION
        })
      });
    } catch {
      // Non-blocking feedback logging
    }
  };

  const applySingleSwap = (originalProductId: string) => {
    const rec = result?.recommendations.find(
      (item) => item.originalProductId === originalProductId
    );
    const wasApplied = applied.has(originalProductId);

    setApplied((current) => {
      const next = new Set(current);
      if (next.has(originalProductId)) {
        next.delete(originalProductId);
      } else {
        next.add(originalProductId);
      }
      return next;
    });

    if (rec) {
      void sendFeedback(
        rec.originalProductId,
        rec.replacementProductId,
        wasApplied ? "dismissed" : "accepted"
      );
    }
  };

  const applyAllSwaps = () => {
    if (!result) return;
    setApplied(new Set(result.recommendations.map((item) => item.originalProductId)));
    result.recommendations.forEach((rec) => {
      void sendFeedback(rec.originalProductId, rec.replacementProductId, "accepted");
    });
  };

  const explainRecommendation = async (item: Recommendation) => {
    const original = productMap.get(item.originalProductId);
    const replacement = productMap.get(item.replacementProductId);
    if (!original || !replacement) return;

    setExplainingId(item.originalProductId);
    try {
      const reasons = [
        item.eligibility.budgetSafe ? "fits your budget target" : "upgrades nutrition",
        item.eligibility.lifestyleSafe ? "matches dietary and allergen rules" : "respects pantry picks",
        item.eligibility.effortSafe ? "stays within prep limit" : "practical everyday prep"
      ];

      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          original: original.name,
          replacement: replacement.name,
          originalPrice: original.price,
          replacementPrice: replacement.price,
          nutritionGain: Math.max(1, Math.min(9, Math.round(item.nutritionGain))),
          reasons,
          userPriority: preferences.priority
        })
      });

      const body = await response.json();
      if (response.status === 401) {
        setAccessState("login");
        return;
      }
      if (!response.ok) throw new Error(body.error || "Could not generate explanation.");

      setExplanations((prev) => ({
        ...prev,
        [item.originalProductId]: {
          text: body.explanation,
          source: body.source ?? "template"
        }
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not explain swap.";
      setNotice(message);
    } finally {
      setExplainingId(null);
    }
  };

  const quickAddProduct = (productId: string) => {
    const existingIndex = basket.findIndex((line) => line.productId === productId);
    const nextBasket =
      existingIndex >= 0
        ? basket.map((line, index) =>
            index === existingIndex
              ? { ...line, quantity: Math.min(100, line.quantity + 1) }
              : line
          )
        : [...basket, { productId, quantity: 1, isComfortFood: false }];

    setBasket(nextBasket);
    setAddedFlashId(productId);
    window.setTimeout(() => {
      setAddedFlashId((curr) => (curr === productId ? null : curr));
    }, 850);

    if (stage === "landing") {
      setStage("basket");
    } else if (stage === "results") {
      void analyzeBasket(nextBasket);
    }
  };

  const basketTotal = basket.reduce(
    (sum, line) => sum + (productMap.get(line.productId)?.price ?? 0) * line.quantity,
    0
  );

  const appliedSavings =
    result?.recommendations
      .filter((item) => applied.has(item.originalProductId))
      .reduce((total, item) => total + item.savings, 0) ?? 0;

  const projectedTotal = Math.max(0, basketTotal - appliedSavings);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [catalogSearch]);

  if (accessState === "checking") {
    return (
      <main
        className="min-h-screen bg-[#0B0E14] text-on-surface flex items-center justify-center gap-3"
        aria-busy="true"
      >
        <span className="loading-spinner" aria-hidden="true" />
        <span className="font-body text-sm text-zinc-400">Opening Nutri-Receipt…</span>
      </main>
    );
  }

  if (accessState === "login") {
    return <AuthPanel onContinue={enterApp} />;
  }

  const rulesCompleted = stage === "basket" || stage === "receipt-review" || stage === "results";
  const basketCompleted = stage === "results";
  const swapsActive = stage === "results";
  const prepPct = Math.min(100, Math.max(0, ((preferences.maxPrepMinutes - 5) / 55) * 100));

  const pipelineNodes: Array<{
    id: Stage;
    label: string;
    completed: boolean;
    active: boolean;
    enabled: boolean;
  }> = [
    {
      id: "landing",
      label: "Entry Source",
      completed: stage !== "landing",
      active: stage === "landing",
      enabled: true
    },
    {
      id: "setup",
      label: "Priority Rules",
      completed: rulesCompleted,
      active: stage === "setup",
      enabled: true
    },
    {
      id: "basket",
      label: "Basket Input",
      completed: basketCompleted,
      active: stage === "basket" || stage === "receipt-review",
      enabled: true
    },
    {
      id: "results",
      label: "Swap Engine",
      completed: false,
      active: swapsActive,
      enabled: Boolean(result) || basket.length > 0
    }
  ];

  const hasHighFiberSwap =
    stage === "results" &&
    Boolean(
      result?.recommendations.some(
        (rec) =>
          applied.has(rec.originalProductId) &&
          productMap.get(rec.replacementProductId)?.tags.includes("high-fibre")
      )
    );

  const dietaryTagLabel =
    preferences.dietaryTags.length > 0
      ? preferences.dietaryTags.join(", ")
      : hasHighFiberSwap
      ? "high-fiber"
      : "none";

  return (
    <div className="min-h-screen grid grid-rows-[auto_1fr] bg-[#0B0E14] text-on-surface">
      <StudioTopBar
        title="Nutri-Receipt"
        brandHighlight
        badgeText={STAGE_LABELS[stage]}
        badgeTone={stage === "setup" ? "logic" : "success"}
        badgePulse
        activeRoute="nutri"
        onLogoClick={restart}
        centerSlot={
          <nav
            aria-label="Pipeline stepper"
            className="flex items-center gap-1 rounded-full bg-slate-900/75 border border-white/10 px-1.5 py-1 shadow-inner"
          >
            <button
              type="button"
              onClick={() => setStage("setup")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-xs font-medium transition-all ${
                stage === "setup"
                  ? "bg-gradient-to-r from-violet-600 to-indigo-500 text-white shadow-[0_0_16px_rgba(139,92,246,0.4)]"
                  : rulesCompleted
                  ? "bg-emerald-500/15 border border-emerald-400/35 text-emerald-300"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <span>1. Rules</span>
              {rulesCompleted && <Check className="w-3 h-3" />}
            </button>

            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />

            <button
              type="button"
              onClick={() => setStage("basket")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-xs font-medium transition-all ${
                stage === "basket" || stage === "receipt-review"
                  ? "bg-gradient-to-r from-violet-600 to-indigo-500 text-white shadow-[0_0_16px_rgba(139,92,246,0.4)]"
                  : basketCompleted
                  ? "bg-emerald-500/15 border border-emerald-400/35 text-emerald-300"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <span>2. Basket ({basket.length})</span>
              {basketCompleted && <Check className="w-3 h-3" />}
            </button>

            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />

            <button
              type="button"
              disabled={!result && basket.length === 0}
              onClick={() => (result ? setStage("results") : void analyze())}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-xs font-medium transition-all disabled:opacity-40 ${
                swapsActive
                  ? "bg-gradient-to-r from-violet-600 to-blue-500 text-white shadow-[0_0_18px_rgba(139,92,246,0.48)]"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <span>3. Swaps</span>
            </button>
          </nav>
        }
        rightSlot={
          <>
            <div className="hidden sm:flex items-center gap-1.5 pr-2 border-r border-white/10">
              <button
                type="button"
                aria-label="Focus grocery search"
                title="Focus grocery search"
                onClick={() => searchInputRef.current?.focus()}
                className="w-8 h-8 rounded-full bg-slate-900/80 border border-white/10 text-zinc-400 hover:text-zinc-100 hover:border-white/25 inline-flex items-center justify-center transition-colors"
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Toggle rules inspector"
                title="Toggle rules inspector"
                onClick={() => setInspectorOpen((open) => !open)}
                className={`w-8 h-8 rounded-full border inline-flex items-center justify-center transition-colors ${
                  inspectorOpen
                    ? "bg-violet-500/20 border-violet-400/40 text-violet-200"
                    : "bg-slate-900/80 border-white/10 text-zinc-400 hover:text-zinc-100"
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="studio-button-secondary min-h-[32px] h-8 px-3"
            >
              Sign out
            </button>

            <button
              type="button"
              disabled={basket.length === 0 || loading}
              onClick={analyze}
              className="studio-button-primary min-h-[32px] h-8 px-3.5"
            >
              <span>{loading ? "Running..." : "Run Optimize"}</span>
              <Zap className="w-3.5 h-3.5 fill-current" />
            </button>
          </>
        }
      />

      <input
        ref={inputRef}
        className="hidden"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) uploadReceipt(file);
        }}
      />

      {/* 3-Column Workspace: Left Sidebar (~280px) | Center Fluid | Right Inspector (~280px) */}
      <div
        className={`grid grid-cols-1 ${
          inspectorOpen ? "lg:grid-cols-[280px_1fr_280px]" : "lg:grid-cols-[280px_1fr]"
        } min-w-0`}
      >
        {/* Left Sidebar: Catalog & Pipeline Panel */}
        <aside
          aria-label="Pipeline & Catalog"
          className="w-full lg:w-[280px] bg-slate-950/65 backdrop-blur-xl border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col shrink-0"
        >
          <div className="p-3.5 border-b border-white/10">
            <label className="relative flex items-center w-full">
              <span className="sr-only">Search catalog items</span>
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={catalogSearch}
                onChange={(event) => setCatalogSearch(event.target.value)}
                placeholder="Search groceries..."
                className="w-full rounded-xl bg-slate-900/75 border border-white/10 pl-9 pr-3 py-2 font-body text-xs text-zinc-100 placeholder-zinc-500 focus:border-violet-400/70 focus:ring-1 focus:ring-violet-400/40 focus:outline-none transition-all"
              />
            </label>
          </div>

          <div className="p-3.5 flex flex-col gap-5 overflow-y-auto max-h-80 lg:max-h-[calc(100vh-58px)]">
            {/* Pipeline Stages */}
            <div className="flex flex-col gap-1.5">
              <h2 className="font-label text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-1 mb-0.5">
                Pipeline Stages
              </h2>
              {pipelineNodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  disabled={!node.enabled}
                  onClick={() =>
                    node.id === "results" && !result ? void analyze() : setStage(node.id)
                  }
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:opacity-40 disabled:pointer-events-none ${
                    node.active
                      ? "bg-gradient-to-r from-violet-500/20 to-blue-500/15 border-violet-400/55 text-zinc-50 shadow-[0_0_20px_rgba(139,92,246,0.22)]"
                      : "bg-slate-900/60 border-white/10 text-zinc-300 hover:text-zinc-50 hover:border-white/20"
                  }`}
                >
                  <span className="font-label text-xs font-medium truncate">{node.label}</span>
                  {node.active ? (
                    <span className="px-2 py-0.5 rounded-full bg-violet-500/25 border border-violet-400/40 font-label text-[11px] font-semibold text-violet-200 shrink-0">
                      Active
                    </span>
                  ) : node.completed ? (
                    <span className="w-5 h-5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  ) : null}
                </button>
              ))}
            </div>

            {/* Quick-Add Grocery Catalog (12) */}
            <div className="flex flex-col gap-1.5">
              <h2 className="font-label text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-1 mb-0.5">
                Quick-Add Catalog ({filteredCatalog.length})
              </h2>
              {filteredCatalog.map((product) => {
                const flashed = addedFlashId === product.id;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => quickAddProduct(product.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      flashed
                        ? "bg-emerald-500/15 border-emerald-400/45"
                        : "bg-slate-900/60 border-white/10 hover:border-white/20 hover:bg-slate-900/90"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block font-label text-xs font-medium text-zinc-100 truncate">
                        {product.name}
                      </span>
                      <span className="block font-mono text-[11px] text-zinc-400 tabular-nums">
                        ${product.price.toFixed(2)}
                      </span>
                    </div>
                    <span
                      className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                        flashed
                          ? "bg-emerald-500/25 border-emerald-400/50 text-emerald-300"
                          : "bg-slate-800/80 border-white/10 text-zinc-300 group-hover:bg-emerald-500/20 group-hover:border-emerald-400/40 group-hover:text-emerald-300"
                      }`}
                    >
                      {flashed ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Center Workspace */}
        <main className="relative canvas-dot-grid overflow-y-auto min-w-0 p-4 sm:p-6 lg:p-7">
          <div className="mx-auto max-w-4xl space-y-5">
            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="studio-card specular-emerald flex items-center gap-3 px-4 py-3 text-sm text-zinc-100"
              >
                <span className="loading-spinner" aria-hidden="true" />
                <span>Checking price, preferences, and prep time…</span>
              </div>
            )}

            {notice && (
              <div
                role="alert"
                className="flex items-center gap-2.5 rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 font-body text-xs sm:text-sm text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{notice}</span>
              </div>
            )}

            {stage === "landing" && (
              <section className="space-y-5 animate-stage-enter">
                {/* Luminous Aurora Hero Card */}
                <div className="studio-card aurora-hero specular-emerald p-6 sm:p-8 grid gap-6 md:grid-cols-[1.15fr_0.85fr] items-center">
                  <div className="space-y-4">
                    <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 font-label text-xs uppercase tracking-wider font-semibold text-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 text-emerald-400 beacon-dot" />
                      Healthy choices, real-life rules
                    </p>
                    <h1 className="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50 leading-tight">
                      Good food choices.{" "}
                      <span className="bg-gradient-to-r from-violet-300 via-indigo-300 to-emerald-300 bg-clip-text text-transparent">
                        On your terms.
                      </span>
                    </h1>
                    <p className="font-body text-sm text-zinc-300 leading-relaxed">
                      See practical grocery swaps grounded in price, prep time, and dietary
                      rules—without giving up comfort foods.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => begin("demo")}
                        className="studio-button-primary h-10 px-4"
                      >
                        <span>Explore a sample basket</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <span className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 font-mono text-xs text-zinc-400">
                        Deterministic rules · v{CATALOG_VERSION}
                      </span>
                    </div>
                  </div>

                  {/* Floating Preview Swap Card */}
                  <div
                    className="studio-card specular-violet p-4 space-y-3 shadow-[0_0_32px_rgba(139,92,246,0.2)]"
                    aria-label="Example basket savings preview"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <span className="font-title text-sm font-semibold text-zinc-100">
                        Your basket, reimagined
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 font-mono text-xs font-semibold text-emerald-300 tabular-nums">
                        Save $1.50
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between font-body text-xs text-zinc-400">
                        <span className="line-through">Everyday cereal</span>
                        <span className="font-mono tabular-nums">$4.29</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="swap-flow-track flex-1" />
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/30 font-label text-xs text-violet-300 shrink-0">
                          <CornerDownRight className="w-3 h-3" />
                          Verified swap
                        </span>
                      </div>
                      <div className="flex items-center justify-between font-title text-sm font-semibold text-zinc-50">
                        <span>Whole grain oats</span>
                        <span className="font-mono text-emerald-300 tabular-nums">$2.79</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Entry Mode Cards */}
                <div className="grid gap-4 md:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => begin("demo")}
                    className="studio-card interactive-card specular-violet p-5 text-left flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-400/30 text-violet-300 flex items-center justify-center">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <span className="font-label text-xs font-semibold text-violet-300 uppercase">
                        Quick Start
                      </span>
                    </div>
                    <strong className="font-title text-sm font-semibold text-zinc-100">
                      Try the sample basket
                    </strong>
                    <span className="font-body text-xs text-zinc-400 leading-relaxed">
                      Get a feel for deterministic swap recommendations with a ready 4-item basket.
                    </span>
                    <span className="mt-auto pt-2 font-label text-xs font-semibold text-violet-300 inline-flex items-center gap-1">
                      See how it works <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => begin("manual")}
                    className="studio-card interactive-card specular-sky p-5 text-left flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center">
                        <ShoppingCart className="w-4 h-4" />
                      </span>
                      <span className="font-label text-xs font-semibold text-sky-300 uppercase">
                        Manual
                      </span>
                    </div>
                    <strong className="font-title text-sm font-semibold text-zinc-100">
                      Add your groceries
                    </strong>
                    <span className="font-body text-xs text-zinc-400 leading-relaxed">
                      Choose the exact items you buy regularly and protect comfort foods.
                    </span>
                    <span className="mt-auto pt-2 font-label text-xs font-semibold text-sky-300 inline-flex items-center gap-1">
                      Create a basket <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => begin("receipt")}
                    className="studio-card interactive-card specular-emerald p-5 text-left flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center">
                        <Receipt className="w-4 h-4" />
                      </span>
                      <span className="font-label text-xs font-semibold text-emerald-300 uppercase">
                        OCR Scan
                      </span>
                    </div>
                    <strong className="font-title text-sm font-semibold text-zinc-100">
                      Scan a receipt
                    </strong>
                    <span className="font-body text-xs text-zinc-400 leading-relaxed">
                      Upload a receipt photo and verify every parsed item before optimizing.
                    </span>
                    <span className="mt-auto pt-2 font-label text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
                      Upload receipt <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </div>
              </section>
            )}

            {stage === "setup" && (
              <QuickSetup
                value={preferences}
                onChange={setPreferences}
                onContinue={() => setStage("basket")}
              />
            )}

            {stage === "basket" && (
              <BasketEditor
                basket={basket}
                products={products}
                onChange={setBasket}
                onAnalyze={analyze}
              />
            )}

            {stage === "receipt-review" && (
              <ReceiptReview
                items={draftItems}
                onChange={setDraftItems}
                onConfirm={confirmReceipt}
                onBack={() => setStage("landing")}
                previewUrl={receiptPreviewUrl}
                fileName={receiptFileName}
                onUploadAnother={() => begin("receipt")}
              />
            )}

            {stage === "results" && result && (
              <ResultsPanel
                result={result}
                names={names}
                productMap={productMap}
                applied={applied}
                onApply={applySingleSwap}
                onApplyAll={applyAllSwaps}
                onRestart={restart}
                explanations={explanations}
                explainingId={explainingId}
                onExplain={explainRecommendation}
                shimmering={shimmering}
              />
            )}
          </div>
        </main>

        {/* Right Sidebar: Rules Inspector (~280px) */}
        {inspectorOpen && (
          <aside
            aria-label="Basket & Rules Inspector"
            className="w-full lg:w-[280px] bg-slate-950/65 backdrop-blur-xl border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col justify-between shrink-0"
          >
            <div>
              <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
                <h2 className="font-title text-sm font-semibold text-zinc-100">
                  Rules Inspector
                </h2>
                <SlidersHorizontal className="w-4 h-4 text-violet-400 shrink-0" />
              </div>

              <div className="p-4 space-y-5">
                {/* Optimization Priority Dropdown */}
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-medium text-zinc-400">
                    Optimization Priority
                  </span>
                  <select
                    value={preferences.priority}
                    onChange={(event) =>
                      setPreferences((prev) => ({
                        ...prev,
                        priority: event.target.value as Preferences["priority"]
                      }))
                    }
                    className="w-full rounded-xl bg-slate-900/80 border border-white/10 px-3 py-2 font-mono text-xs text-zinc-100 focus:border-violet-400 focus:ring-1 focus:ring-violet-400 focus:outline-none"
                  >
                    <option value="balanced">balanced (nutrition + cost)</option>
                    <option value="save">max savings</option>
                    <option value="health">max nutrition</option>
                  </select>
                </label>

                {/* Max Prep Time Slider (5m to 60m) */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="inspector-prep-slider"
                      className="font-label text-xs font-medium text-zinc-400"
                    >
                      Max Prep Time
                    </label>
                    <span className="font-mono text-xs font-semibold text-violet-300 tabular-nums">
                      {preferences.maxPrepMinutes}m
                    </span>
                  </div>
                  <input
                    id="inspector-prep-slider"
                    type="range"
                    min={5}
                    max={60}
                    step={5}
                    value={preferences.maxPrepMinutes}
                    onChange={(event) =>
                      setPreferences((prev) => ({
                        ...prev,
                        maxPrepMinutes: Number(event.target.value)
                      }))
                    }
                    style={{
                      background: `linear-gradient(90deg, #8b5cf6 0%, #6366f1 ${prepPct}%, #1e293b ${prepPct}%)`
                    }}
                    className="studio-slider w-full cursor-pointer"
                  />
                  <div className="flex justify-between font-mono text-[11px] text-zinc-500 tabular-nums">
                    <span>5m</span>
                    <span>30m</span>
                    <span>60m</span>
                  </div>
                </div>

                {/* Basket Summary Box */}
                <div className="studio-card-inset p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-zinc-400">Basket items:</span>
                    <span className="text-zinc-100 font-semibold tabular-nums">
                      {basket.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs gap-2">
                    <span className="text-zinc-400">Estimated total:</span>
                    {stage === "results" && result && appliedSavings !== 0 ? (
                      <span className="tabular-nums text-right">
                        <span className="line-through text-zinc-500 mr-1">
                          ${basketTotal.toFixed(2)}
                        </span>
                        <span className="text-zinc-400 mr-1">→</span>
                        <span className="text-emerald-300 font-semibold">
                          ${projectedTotal.toFixed(2)}
                        </span>
                      </span>
                    ) : (
                      <span className="text-zinc-100 font-semibold tabular-nums">
                        ${basketTotal.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs gap-2">
                    <span className="text-zinc-400">Dietary tags:</span>
                    <span
                      className={`px-2 py-0.5 rounded-md border truncate max-w-[130px] ${
                        dietaryTagLabel !== "none"
                          ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300"
                          : "bg-slate-900 border-white/10 text-zinc-400"
                      }`}
                    >
                      {dietaryTagLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs gap-2">
                    <span className="text-zinc-400">Excluded allergens:</span>
                    <span
                      className={`truncate max-w-[130px] ${
                        preferences.excludedAllergens.length > 0
                          ? "text-rose-300"
                          : "text-zinc-400"
                      }`}
                    >
                      {preferences.excludedAllergens.length > 0
                        ? preferences.excludedAllergens.join(", ")
                        : "none"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-white/10 space-y-2">
              <button
                type="button"
                disabled={basket.length === 0 || loading}
                onClick={analyze}
                className="studio-button-primary w-full h-10"
              >
                <span>{loading ? "Optimizing..." : "Analyze Basket"}</span>
              </button>
              <button
                type="button"
                onClick={() => begin("receipt")}
                className="studio-button-secondary w-full h-9"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                <span>Scan Receipt Photo</span>
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
