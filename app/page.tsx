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
import { MaterialIcon, StudioIconButton } from "@/components/studio/StudioPrimitives";

const defaults: Preferences = {
  priority: "balanced",
  maxPrepMinutes: 15,
  dietaryTags: [],
  excludedAllergens: [],
  cuisinePreferences: ["Indian-friendly"]
};

const demoBasket: BasketLine[] = [
  { productId: "sugary-cereal", quantity: 1, isComfortFood: false },
  { productId: "soda", quantity: 1, isComfortFood: false },
  { productId: "potato-chips", quantity: 1, isComfortFood: false }
];

type Stage = "landing" | "setup" | "basket" | "receipt-review" | "results";

const STAGE_LABELS: Record<Stage, string> = {
  landing: "Ready",
  setup: "Rules",
  "receipt-review": "OCR Review",
  basket: "Basket",
  results: "Optimized"
};

export default function Home() {
  const [accessState, setAccessState] = useState<"checking" | "login" | "app">("checking");
  const [stage, setStage] = useState<Stage>("landing");
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const [basket, setBasket] = useState<BasketLine[]>([]);
  const [draftItems, setDraftItems] = useState<ReceiptLine[]>([]);
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [explanations, setExplanations] = useState<Record<string, { text: string; source: string }>>({});
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);
  const productMap = useMemo(() => new Map(products.map((product) => [product.id, product])), []);
  const names = useMemo(
    () => new Map(products.map((product) => [product.id, product.name])),
    []
  );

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
            body.error || "Receipt analysis is temporarily unavailable. Review or add items manually."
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

  const analyze = async () => {
    if (basket.length === 0) return;
    setLoading(true);
    setNotice(null);

    try {
      const response = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ basket, preferences, catalogVersion: CATALOG_VERSION })
      });

      const body = await response.json();
      if (response.status === 401) {
        setAccessState("login");
        return;
      }
      if (!response.ok) throw new Error(body.error || "Could not analyze this basket.");

      setResult(body);
      setApplied(new Set());
      setExplanations({});
      setStage("results");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not analyze this basket.";
      setNotice(message);
    } finally {
      setLoading(false);
    }
  };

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

  const restart = () => {
    setBasket([]);
    setResult(null);
    setApplied(new Set());
    setExplanations({});
    setStage("landing");
    setNotice(null);
  };

  const quickAddProduct = (productId: string) => {
    setBasket((current) => {
      const existingIndex = current.findIndex((line) => line.productId === productId);
      if (existingIndex >= 0) {
        return current.map((line, index) =>
          index === existingIndex ? { ...line, quantity: line.quantity + 1 } : line
        );
      }
      return [...current, { productId, quantity: 1, isComfortFood: false }];
    });
    if (stage === "landing") {
      setStage("basket");
    }
  };

  const basketTotal = basket.reduce(
    (sum, line) => sum + (productMap.get(line.productId)?.price ?? 0) * line.quantity,
    0
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [catalogSearch]);

  if (accessState === "checking") {
    return (
      <main className="min-h-screen bg-surface text-on-surface flex items-center justify-center gap-gutter-sm" aria-busy="true">
        <span className="loading-spinner" aria-hidden="true" />
        <span className="font-body text-body-md text-on-surface-variant">
          Opening Nutri-Receipt…
        </span>
      </main>
    );
  }

  if (accessState === "login") {
    return <AuthPanel onContinue={enterApp} />;
  }

  const pipelineNodes: Array<{ id: Stage; label: string; icon: string; color: string; enabled: boolean }> = [
    { id: "landing", label: "Entry Source", icon: "webhook", color: "text-trigger", enabled: true },
    { id: "setup", label: "Priority Rules", icon: "alt_route", color: "text-logic", enabled: true },
    { id: "basket", label: "Basket Input", icon: "shopping_basket", color: "text-action", enabled: true },
    { id: "results", label: "Swap Engine", icon: "psychology", color: "text-ai", enabled: Boolean(result) }
  ];

  return (
    <div className="min-h-screen grid grid-rows-[48px_1fr] bg-surface text-on-surface">
      <StudioTopBar
        title="Nutri-Receipt"
        badgeText={STAGE_LABELS[stage]}
        badgeTone={stage === "results" ? "success" : stage === "landing" ? "neutral" : "accent"}
        activeRoute="nutri"
        onLogoClick={restart}
        rightSlot={
          <>
            <div className="hidden sm:flex items-center gap-gutter-xs pr-gutter-sm border-r border-outline-variant">
              <StudioIconButton icon="restart_alt" label="Reset basket" onClick={restart} />
              <StudioIconButton
                icon="tune"
                label="Toggle rules inspector"
                active={inspectorOpen}
                onClick={() => setInspectorOpen((open) => !open)}
              />
            </div>

            <button
              type="button"
              onClick={signOut}
              className="studio-button-secondary h-8"
            >
              Sign out
            </button>

            <button
              type="button"
              disabled={basket.length === 0 || loading}
              onClick={analyze}
              className="studio-button-primary h-8"
            >
              <MaterialIcon name="play_arrow" className="text-[16px]" filled />
              <span>{loading ? "Running..." : "Run Optimize"}</span>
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

      {/* 3-Column Studio Workspace: Left Catalog/Pipeline (240px) | Center Canvas (1fr) | Right Inspector (320px) */}
      <div className={`grid grid-cols-1 ${inspectorOpen ? "lg:grid-cols-[240px_1fr_320px]" : "lg:grid-cols-[240px_1fr]"} min-w-0`}>
        {/* Left Sidebar: Pipeline Steps + Quick-Add Catalog */}
        <aside
          aria-label="Pipeline & Catalog"
          className="w-full lg:w-60 bg-surface-container border-b lg:border-b-0 lg:border-r border-outline-variant flex flex-col shrink-0"
        >
          <div className="p-gutter-md border-b border-outline-variant">
            <label className="relative flex items-center w-full">
              <span className="sr-only">Search catalog items</span>
              <MaterialIcon
                name="search"
                className="text-[16px] text-on-surface-variant absolute left-2.5 pointer-events-none"
              />
              <input
                type="search"
                value={catalogSearch}
                onChange={(event) => setCatalogSearch(event.target.value)}
                placeholder="Search groceries..."
                className="w-full rounded bg-surface-container-high border border-outline-variant pl-8 pr-gutter-sm py-1.5 font-body text-body-sm text-on-surface placeholder-on-surface-variant focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none transition-colors duration-state-change"
              />
            </label>
          </div>

          <div className="p-gutter-md flex flex-col gap-gutter-lg overflow-y-auto max-h-72 lg:max-h-[calc(100vh-110px)]">
            {/* Pipeline Nodes */}
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider px-gutter-xs mb-0.5">
                Pipeline Stages
              </h2>
              {pipelineNodes.map((node) => {
                const active = stage === node.id || (node.id === "basket" && stage === "receipt-review");
                return (
                  <button
                    key={node.id}
                    type="button"
                    disabled={!node.enabled}
                    onClick={() => setStage(node.id)}
                    className={`flex items-center justify-between gap-gutter-sm px-gutter-sm py-1.5 rounded border text-left transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40 disabled:pointer-events-none ${
                      active
                        ? "bg-primary/15 border-accent text-on-surface"
                        : "bg-surface-container-high border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-outline"
                    }`}
                  >
                    <span className="flex items-center gap-gutter-sm min-w-0">
                      <MaterialIcon name={node.icon} className={`text-[16px] ${node.color}`} />
                      <span className="font-label text-label-md truncate">{node.label}</span>
                    </span>
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Quick-Add Grocery Catalog */}
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider px-gutter-xs mb-0.5">
                Quick-Add Catalog ({filteredCatalog.length})
              </h2>
              {filteredCatalog.slice(0, 10).map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => quickAddProduct(product.id)}
                  className="flex items-center justify-between gap-gutter-sm px-gutter-sm py-1.5 rounded bg-surface-container-high border border-outline-variant hover:border-outline hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change text-left group"
                >
                  <span className="font-label text-label-sm text-on-surface truncate">
                    {product.name}
                  </span>
                  <span className="font-mono text-mono-xs text-on-surface-variant tabular-nums shrink-0">
                    ${product.price.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Center Canvas */}
        <main className="relative bg-surface canvas-dot-grid overflow-y-auto min-w-0 p-gutter-lg sm:p-gutter-xl pb-24">
          <div className="mx-auto max-w-3xl space-y-gutter-lg">
            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-gutter-sm rounded-md bg-surface-container border border-accent/40 px-gutter-lg py-gutter-md font-body text-body-md text-on-surface"
              >
                <span className="loading-spinner" aria-hidden="true" />
                <span>Checking price, preferences, and prep time…</span>
              </div>
            )}

            {notice && (
              <div
                role="alert"
                className="flex items-center gap-gutter-sm rounded-md bg-error/15 border border-error/40 px-gutter-lg py-gutter-md font-body text-body-md text-error"
              >
                <MaterialIcon name="error" className="text-[18px] shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            {stage === "landing" && (
              <section className="space-y-gutter-xl">
                {/* Hero Node Card */}
                <div className="studio-card border-t-2 border-t-accent p-gutter-xl sm:p-section grid gap-gutter-xl md:grid-cols-[1.15fr_0.85fr] items-center">
                  <div className="space-y-gutter-md">
                    <p className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-wider text-trigger">
                      <span className="w-2 h-2 rounded-full bg-trigger" />
                      Healthy choices, real-life rules
                    </p>
                    <h1 className="font-headline text-3xl sm:text-4xl font-semibold tracking-tight text-on-surface leading-tight">
                      Good food choices. <span className="text-accent">On your terms.</span>
                    </h1>
                    <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                      See practical grocery swaps grounded in price, prep time, and dietary rules—without giving up comfort foods.
                    </p>
                    <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                      <button
                        type="button"
                        onClick={() => begin("demo")}
                        className="studio-button-primary h-9 px-gutter-lg"
                      >
                        <span>Explore a sample basket</span>
                        <MaterialIcon name="arrow_forward" className="text-[16px]" />
                      </button>
                      <span className="font-mono text-mono-xs text-on-surface-variant">
                        Deterministic rules · v{CATALOG_VERSION}
                      </span>
                    </div>
                  </div>

                  {/* Preview Swap Node */}
                  <div
                    className="rounded-md bg-surface-container-high border border-accent/40 ring-1 ring-accent/25 shadow-[0_0_24px_rgba(99,102,241,0.16)] border-t-2 border-t-ai p-gutter-lg space-y-gutter-md"
                    aria-label="Example basket savings preview"
                  >
                    <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
                      <span className="font-title text-title-sm text-on-surface">
                        Your basket, reimagined
                      </span>
                      <span className="px-gutter-sm py-0.5 rounded bg-success/15 border border-success/30 font-mono text-mono-xs text-success tabular-nums">
                        Save $1.50
                      </span>
                    </div>
                    <div className="space-y-gutter-sm">
                      <div className="flex items-center justify-between font-body text-body-sm text-on-surface-variant">
                        <span>Everyday cereal</span>
                        <span className="font-mono text-mono-xs tabular-nums">$4.29</span>
                      </div>
                      <div className="flex items-center gap-gutter-xs font-label text-label-sm text-accent">
                        <MaterialIcon name="subdirectory_arrow_right" className="text-[14px]" />
                        <span>Verified swap</span>
                      </div>
                      <div className="flex items-center justify-between font-title text-title-sm text-on-surface">
                        <span>Whole grain oats</span>
                        <span className="font-mono text-mono-xs text-trigger tabular-nums">$2.79</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Entry Mode Node Cards */}
                <div className="grid gap-gutter-md md:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => begin("demo")}
                    className="studio-card border-t-2 border-t-accent p-gutter-lg text-left flex flex-col gap-gutter-sm hover:border-outline transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <div className="flex items-center justify-between w-full">
                      <MaterialIcon name="auto_awesome" className="text-[18px] text-accent" />
                      <span className="font-label text-label-sm text-accent uppercase">Quick Start</span>
                    </div>
                    <strong className="font-title text-title-md text-on-surface">
                      Try the sample basket
                    </strong>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Get a feel for deterministic swap recommendations with a ready basket.
                    </span>
                    <span className="mt-auto pt-gutter-sm font-label text-label-sm text-accent inline-flex items-center gap-1">
                      See how it works <MaterialIcon name="arrow_forward" className="text-[14px]" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => begin("manual")}
                    className="studio-card border-t-2 border-t-action p-gutter-lg text-left flex flex-col gap-gutter-sm hover:border-outline transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <div className="flex items-center justify-between w-full">
                      <MaterialIcon name="add_shopping_cart" className="text-[18px] text-action" />
                      <span className="font-label text-label-sm text-action uppercase">Manual</span>
                    </div>
                    <strong className="font-title text-title-md text-on-surface">
                      Add your groceries
                    </strong>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Choose the exact items you buy regularly and protect comfort foods.
                    </span>
                    <span className="mt-auto pt-gutter-sm font-label text-label-sm text-action inline-flex items-center gap-1">
                      Create a basket <MaterialIcon name="arrow_forward" className="text-[14px]" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => begin("receipt")}
                    className="studio-card border-t-2 border-t-trigger p-gutter-lg text-left flex flex-col gap-gutter-sm hover:border-outline transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <div className="flex items-center justify-between w-full">
                      <MaterialIcon name="receipt_long" className="text-[18px] text-trigger" />
                      <span className="font-label text-label-sm text-trigger uppercase">OCR Scan</span>
                    </div>
                    <strong className="font-title text-title-md text-on-surface">
                      Scan a receipt
                    </strong>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Upload a receipt photo and verify every parsed item before optimizing.
                    </span>
                    <span className="mt-auto pt-gutter-sm font-label text-label-sm text-trigger inline-flex items-center gap-1">
                      Upload receipt <MaterialIcon name="arrow_forward" className="text-[14px]" />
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
              />
            )}

            {stage === "results" && result && (
              <ResultsPanel
                result={result}
                names={names}
                applied={applied}
                onApply={applySingleSwap}
                onApplyAll={applyAllSwaps}
                onRestart={restart}
                explanations={explanations}
                explainingId={explainingId}
                onExplain={explainRecommendation}
              />
            )}
          </div>

          {/* Floating Bottom-Center Stage Pill */}
          <div
            role="toolbar"
            aria-label="Quick stage controls"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-gutter-xs px-gutter-md py-1 rounded-full bg-surface-container/85 backdrop-blur-md border border-outline-variant shadow-lg"
          >
            <button
              type="button"
              onClick={() => setStage("setup")}
              className={`px-gutter-sm py-1 rounded-full font-label text-label-sm transition-colors ${
                stage === "setup" ? "bg-primary/20 text-accent" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              1. Rules
            </button>
            <button
              type="button"
              onClick={() => setStage("basket")}
              className={`px-gutter-sm py-1 rounded-full font-label text-label-sm transition-colors ${
                stage === "basket" || stage === "receipt-review"
                  ? "bg-primary/20 text-accent"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              2. Basket ({basket.length})
            </button>
            <button
              type="button"
              disabled={!result}
              onClick={() => result && setStage("results")}
              className={`px-gutter-sm py-1 rounded-full font-label text-label-sm transition-colors disabled:opacity-40 ${
                stage === "results" ? "bg-primary/20 text-accent" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              3. Swaps
            </button>
          </div>
        </main>

        {/* Right Inspector Panel (320px): Live Rules & Basket State */}
        {inspectorOpen && (
          <aside
            aria-label="Basket & Rules Inspector"
            className="w-full lg:w-80 bg-surface-container border-t lg:border-t-0 lg:border-l border-outline-variant flex flex-col justify-between shrink-0"
          >
            <div>
              <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <MaterialIcon name="tune" className="text-[18px] text-accent shrink-0" />
                  <h2 className="font-title text-title-md text-on-surface truncate">
                    Rules Inspector
                  </h2>
                </div>
                <StudioIconButton
                  icon="close"
                  label="Close inspector"
                  onClick={() => setInspectorOpen(false)}
                />
              </div>

              <div className="p-gutter-lg space-y-gutter-lg">
                {/* Priority Selector */}
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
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
                    className="w-full rounded bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                  >
                    <option value="save">save (lowest spend)</option>
                    <option value="balanced">balanced (nutrition + cost)</option>
                    <option value="health">health (max nutrition)</option>
                  </select>
                </label>

                {/* Prep Time Slider */}
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="inspector-prep-slider"
                      className="font-label text-label-md text-on-surface-variant"
                    >
                      Max Prep Time
                    </label>
                    <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                      {preferences.maxPrepMinutes}m
                    </span>
                  </div>
                  <input
                    id="inspector-prep-slider"
                    type="range"
                    min={5}
                    max={30}
                    step={5}
                    value={preferences.maxPrepMinutes}
                    onChange={(event) =>
                      setPreferences((prev) => ({
                        ...prev,
                        maxPrepMinutes: Number(event.target.value)
                      }))
                    }
                    className="studio-slider w-full cursor-pointer"
                  />
                </div>

                {/* Live Telemetry Summary */}
                <div className="rounded-md bg-surface-container-high border border-outline-variant p-gutter-md space-y-gutter-sm">
                  <div className="flex items-center justify-between font-mono text-mono-xs">
                    <span className="text-on-surface-variant">Basket items</span>
                    <span className="text-on-surface tabular-nums">{basket.length}</span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-mono-xs">
                    <span className="text-on-surface-variant">Estimated total</span>
                    <span className="text-on-surface tabular-nums">${basketTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-mono-xs">
                    <span className="text-on-surface-variant">Dietary tags</span>
                    <span className="text-trigger truncate max-w-[140px]">
                      {preferences.dietaryTags.length > 0
                        ? preferences.dietaryTags.join(", ")
                        : "none"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-mono-xs">
                    <span className="text-on-surface-variant">Excluded allergens</span>
                    <span className="text-error truncate max-w-[140px]">
                      {preferences.excludedAllergens.length > 0
                        ? preferences.excludedAllergens.join(", ")
                        : "none"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-gutter-lg border-t border-outline-variant space-y-gutter-sm">
              <button
                type="button"
                disabled={basket.length === 0 || loading}
                onClick={analyze}
                className="studio-button-primary w-full h-9"
              >
                <MaterialIcon name="science" className="text-[16px]" />
                <span>{loading ? "Optimizing..." : "Analyze Basket"}</span>
              </button>
              <button
                type="button"
                onClick={() => begin("receipt")}
                className="studio-button-secondary w-full h-8"
              >
                <MaterialIcon name="upload_file" className="text-[16px] text-trigger" />
                <span>Scan Receipt Photo</span>
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
