"use client";

import type { Preferences } from "@/lib/types";
import { MaterialIcon } from "@/components/studio/StudioPrimitives";

const priorities: Array<{ id: Preferences["priority"]; title: string; copy: string; icon: string }> = [
  { id: "save", title: "Save the most", copy: "Lower the total basket cost.", icon: "savings" },
  { id: "balanced", title: "Balanced", copy: "Improve nutrition without extra spend.", icon: "balance" },
  { id: "health", title: "Healthiest possible", copy: "Maximise nutrition gains.", icon: "favorite" }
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
    const next = current.includes(item) ? current.filter((entry) => entry !== item) : [...current, item];
    onChange({ ...value, [field]: next });
  };

  return (
    <section className="studio-card border-t-2 border-t-logic p-gutter-xl space-y-gutter-xl">
      <div className="flex items-start justify-between gap-gutter-md border-b border-outline-variant pb-gutter-lg">
        <div>
          <p className="font-label text-label-sm text-logic uppercase tracking-wider">
            Rule Configuration · Step 01
          </p>
          <h2 className="mt-gutter-xs font-headline text-headline-md text-on-surface">
            What matters most for this basket?
          </h2>
          <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">
            We’ll use these deterministic rules to filter swaps. You can adjust them anytime.
          </p>
        </div>
        <span className="px-gutter-sm py-0.5 rounded bg-logic/15 border border-logic/30 font-mono text-mono-xs text-logic shrink-0">
          {value.priority}
        </span>
      </div>

      <div className="grid gap-gutter-md sm:grid-cols-3">
        {priorities.map((item) => {
          const active = value.priority === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange({ ...value, priority: item.id })}
              aria-pressed={active}
              className={`rounded-md border p-gutter-lg text-left transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                active
                  ? "border-accent bg-primary/15 ring-1 ring-accent/35 shadow-[0_0_20px_rgba(99,102,241,0.18)]"
                  : "border-outline-variant bg-surface-container-high hover:border-outline"
              }`}
            >
              <div className="flex items-center justify-between mb-gutter-sm">
                <MaterialIcon
                  name={item.icon}
                  className={`text-[18px] ${active ? "text-accent" : "text-on-surface-variant"}`}
                />
                {active && (
                  <span className="inline-block w-2 h-2 rounded-full bg-accent ring-2 ring-accent/30" />
                )}
              </div>
              <strong className="block font-title text-title-sm text-on-surface">{item.title}</strong>
              <span className="mt-1 block font-body text-body-sm text-on-surface-variant">
                {item.copy}
              </span>
            </button>
          );
        })}
      </div>

      <label className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-outline-variant bg-surface-container-high p-gutter-lg">
        <span>
          <strong className="block font-title text-title-sm text-on-surface">
            Maximum cooking time
          </strong>
          <span className="mt-0.5 block font-body text-body-sm text-on-surface-variant">
            Keep suggested recipes practical for your day.
          </span>
        </span>
        <select
          value={value.maxPrepMinutes}
          onChange={(event) => onChange({ ...value, maxPrepMinutes: Number(event.target.value) })}
          className="rounded bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
        >
          <option value={5}>5 minutes</option>
          <option value={15}>15 minutes</option>
          <option value={30}>30 minutes</option>
        </select>
      </label>

      <div className="grid gap-gutter-lg sm:grid-cols-2">
        <div className="space-y-gutter-sm rounded-md border border-outline-variant bg-surface-container-high p-gutter-lg">
          <div>
            <p className="font-title text-title-sm text-on-surface">Dietary needs</p>
            <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
              Select all that apply.
            </p>
          </div>
          <div className="flex flex-wrap gap-gutter-sm">
            {["vegetarian", "vegan"].map((item) => {
              const active = value.dietaryTags.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggle("dietaryTags", item)}
                  aria-pressed={active}
                  className={`px-gutter-md py-1 rounded border font-label text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    active
                      ? "bg-trigger/15 border-trigger/40 text-trigger"
                      : "bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-outline"
                  }`}
                >
                  {item[0].toUpperCase() + item.slice(1)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-gutter-sm rounded-md border border-outline-variant bg-surface-container-high p-gutter-lg">
          <div>
            <p className="font-title text-title-sm text-on-surface">Avoid allergens</p>
            <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
              Exclude swaps containing these ingredients.
            </p>
          </div>
          <div className="flex flex-wrap gap-gutter-sm">
            {["gluten", "milk"].map((item) => {
              const active = value.excludedAllergens.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggle("excludedAllergens", item)}
                  aria-pressed={active}
                  className={`px-gutter-md py-1 rounded border font-label text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    active
                      ? "bg-error/15 border-error/40 text-error"
                      : "bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-outline"
                  }`}
                >
                  {item[0].toUpperCase() + item.slice(1)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <button type="button" className="studio-button-primary w-full h-9" onClick={onContinue}>
        <span>Continue to basket</span>
        <MaterialIcon name="arrow_forward" className="text-[16px]" />
      </button>
    </section>
  );
}
