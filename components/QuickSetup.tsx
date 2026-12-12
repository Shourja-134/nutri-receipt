"use client";

import type { Preferences } from "@/lib/types";
import { ArrowRight, Check, Clock, HeartPulse, Leaf, PiggyBank, Scale, ShieldAlert } from "lucide-react";

const priorities: Array<{
  id: Preferences["priority"];
  title: string;
  copy: string;
  Icon: typeof PiggyBank;
}> = [
  { id: "save", title: "Save the most", copy: "Lower the total basket cost.", Icon: PiggyBank },
  { id: "balanced", title: "Balanced", copy: "Improve nutrition without extra spend.", Icon: Scale },
  { id: "health", title: "Healthiest possible", copy: "Maximise nutrition gains.", Icon: HeartPulse }
];

export function QuickSetup({
  value,
  onChange,
  onContinue
}: {
  value: Preferences;
  onChange: (value: Preferences) => void;
  onContinue: () => void;
}) {
  const toggle = (field: "dietaryTags" | "excludedAllergens", item: string) => {
    const current = value[field];
    const next = current.includes(item)
      ? current.filter((entry) => entry !== item)
      : [...current, item];
    onChange({ ...value, [field]: next });
  };

  return (
    <section className="studio-card specular-amber p-6 space-y-6 animate-stage-enter">
      <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="font-label text-label-sm text-amber-400 uppercase tracking-wider font-semibold">
            Rule Configuration · Step 01
          </p>
          <h2 className="mt-1 font-headline text-xl font-bold text-zinc-50 tracking-tight">
            What matters most for this basket?
          </h2>
          <p className="mt-1 font-body text-body-md text-zinc-400">
            We’ll use these deterministic rules to filter swaps. You can adjust them anytime in the Rules Inspector.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 font-mono text-mono-xs text-amber-300 shrink-0 capitalize">
          {value.priority}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {priorities.map(({ id, title, copy, Icon }) => {
          const active = value.priority === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange({ ...value, priority: id })}
              aria-pressed={active}
              className={`rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                active
                  ? "border-violet-400/60 bg-violet-500/15 ring-1 ring-violet-400/30 shadow-[0_0_24px_rgba(139,92,246,0.22)]"
                  : "border-white/10 bg-slate-900/60 hover:border-white/20 hover:bg-slate-900/85"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                    active
                      ? "bg-violet-500/20 border-violet-400/40 text-violet-300"
                      : "bg-slate-800/80 border-white/10 text-zinc-400"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                {active && (
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </div>
              <strong className="block font-title text-sm font-semibold text-zinc-100">{title}</strong>
              <span className="mt-1 block font-body text-xs text-zinc-400 leading-relaxed">
                {copy}
              </span>
            </button>
          );
        })}
      </div>

      <label className="studio-card-inset flex flex-wrap items-center justify-between gap-4 p-4">
        <span className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </span>
          <span>
            <strong className="block font-title text-sm font-semibold text-zinc-100">
              Maximum cooking time
            </strong>
            <span className="mt-0.5 block font-body text-xs text-zinc-400">
              Keep suggested swaps practical for your day.
            </span>
          </span>
        </span>
        <select
          value={value.maxPrepMinutes}
          onChange={(event) => onChange({ ...value, maxPrepMinutes: Number(event.target.value) })}
          className="rounded-lg bg-slate-950/80 border border-white/10 px-3 py-2 font-mono text-xs text-zinc-100 focus:border-violet-400 focus:ring-1 focus:ring-violet-400 focus:outline-none"
        >
          <option value={5}>5 minutes</option>
          <option value={15}>15 minutes</option>
          <option value={30}>30 minutes</option>
          <option value={45}>45 minutes</option>
          <option value={60}>60 minutes</option>
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="studio-card-inset space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-400" />
            <div>
              <p className="font-title text-sm font-semibold text-zinc-100">Dietary needs</p>
              <p className="font-body text-xs text-zinc-400">Select all that apply.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {["vegetarian", "vegan"].map((item) => {
              const active = value.dietaryTags.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggle("dietaryTags", item)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-lg border font-label text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    active
                      ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.2)]"
                      : "bg-slate-900/70 border-white/10 text-zinc-400 hover:text-zinc-100 hover:border-white/20"
                  }`}
                >
                  {item[0].toUpperCase() + item.slice(1)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="studio-card-inset space-y-3 p-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <div>
              <p className="font-title text-sm font-semibold text-zinc-100">Avoid allergens</p>
              <p className="font-body text-xs text-zinc-400">Exclude swaps containing these.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {["gluten", "milk"].map((item) => {
              const active = value.excludedAllergens.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggle("excludedAllergens", item)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-lg border font-label text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                    active
                      ? "bg-rose-500/20 border-rose-400/45 text-rose-300 shadow-[0_0_14px_rgba(244,63,94,0.2)]"
                      : "bg-slate-900/70 border-white/10 text-zinc-400 hover:text-zinc-100 hover:border-white/20"
                  }`}
                >
                  {item[0].toUpperCase() + item.slice(1)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <button type="button" className="studio-button-primary w-full h-10" onClick={onContinue}>
        <span>Continue to basket</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </section>
  );
}
