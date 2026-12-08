"use client";

import { useState } from "react";
import { MaterialIcon } from "@/components/studio/StudioPrimitives";
import { PALETTE_CATEGORIES, type PaletteItem } from "./workflowData";

export function NodeLibrarySidebar({
  onAddNode
}: {
  onAddNode: (item: PaletteItem) => void;
}) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

  return (
    <aside
      aria-label="Node Library"
      className="w-full lg:w-60 bg-surface-container border-b lg:border-b-0 lg:border-r border-outline-variant flex flex-col shrink-0"
    >
      <div className="p-gutter-md border-b border-outline-variant">
        <label className="relative flex items-center w-full">
          <span className="sr-only font-label text-label-md">Search nodes</span>
          <MaterialIcon
            name="search"
            className="text-[16px] text-on-surface-variant absolute left-2.5 pointer-events-none"
          />
          <input
            id="node-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search nodes..."
            className="w-full rounded bg-surface-container-high border border-outline-variant pl-8 pr-gutter-sm py-1.5 font-body text-body-sm text-on-surface placeholder-on-surface-variant focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none transition-colors duration-state-change ease-state-change"
          />
        </label>
      </div>

      <nav className="p-gutter-md flex flex-col gap-gutter-lg overflow-y-auto max-h-60 lg:max-h-none">
        {PALETTE_CATEGORIES.map((category) => {
          const matches = category.items.filter(
            (item) => !normalized || item.name.toLowerCase().includes(normalized)
          );
          if (matches.length === 0) return null;

          return (
            <div key={category.title} className="flex flex-col gap-gutter-xs">
              <h2 className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider px-gutter-xs mb-0.5">
                {category.title}
              </h2>
              {matches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onAddNode(item)}
                  className="flex items-center justify-between gap-gutter-sm px-gutter-sm py-1.5 rounded bg-surface-container-high border border-outline-variant hover:border-outline hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change ease-state-change cursor-grab text-left group"
                >
                  <span className="flex items-center gap-gutter-sm min-w-0">
                    <MaterialIcon name={item.icon} className="text-[16px] text-on-surface-variant" />
                    <span className="font-label text-label-md text-on-surface truncate">
                      {item.name}
                    </span>
                  </span>
                  <MaterialIcon
                    name="add"
                    className="text-[14px] text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity duration-state-change"
                  />
                </button>
              ))}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
