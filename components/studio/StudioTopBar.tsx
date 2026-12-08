"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { StudioLogoMark, StudioStatusBadge } from "./StudioPrimitives";

export function StudioTopBar({
  title,
  onTitleChange,
  titleLabel = "Workspace title",
  badgeText,
  badgeTone = "neutral",
  activeRoute,
  onLogoClick,
  rightSlot
}: {
  title: string;
  onTitleChange?: (value: string) => void;
  titleLabel?: string;
  badgeText?: string;
  badgeTone?: "neutral" | "success" | "accent" | "logic" | "error";
  activeRoute: "nutri" | "workflow";
  onLogoClick?: () => void;
  rightSlot?: ReactNode;
}) {
  return (
    <header className="h-12 bg-surface-container border-b border-outline-variant px-gutter-lg flex items-center justify-between gap-gutter-md z-30 shrink-0">
      {/* Left: App logo, title, status badge, workspace route switch */}
      <div className="flex items-center gap-gutter-md min-w-0">
        {onLogoClick ? (
          <button
            type="button"
            onClick={onLogoClick}
            className="shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Reset workspace view"
          >
            <StudioLogoMark />
          </button>
        ) : (
          <StudioLogoMark />
        )}

        <div className="flex items-center gap-gutter-sm min-w-0">
          {onTitleChange ? (
            <input
              type="text"
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
              aria-label={titleLabel}
              className="bg-transparent border border-transparent hover:border-outline-variant focus:border-accent focus:bg-surface-container-high focus:outline-none focus:ring-0 rounded px-gutter-sm py-0.5 font-title text-title-md text-on-surface w-44 sm:w-52 transition-colors duration-state-change ease-state-change truncate"
            />
          ) : (
            <span className="font-title text-title-md text-on-surface truncate px-gutter-xs">
              {title}
            </span>
          )}

          {badgeText && <StudioStatusBadge tone={badgeTone}>{badgeText}</StudioStatusBadge>}
        </div>

        {process.env.NEXT_PUBLIC_ENABLE_WORKFLOW_STUDIO === "true" && (
          <nav
            aria-label="Studio workspace switch"
            className="hidden md:flex items-center gap-gutter-xs pl-gutter-md ml-gutter-xs border-l border-outline-variant"
          >
            <Link
              href="/"
              className={`px-gutter-sm py-1 rounded font-label text-label-sm transition-colors duration-state-change ease-state-change ${
                activeRoute === "nutri"
                  ? "bg-surface-container-highest text-on-surface border border-outline-variant"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
              }`}
            >
              Nutri-Receipt
            </Link>
            <Link
              href="/workflow"
              className={`px-gutter-sm py-1 rounded font-label text-label-sm transition-colors duration-state-change ease-state-change ${
                activeRoute === "workflow"
                  ? "bg-surface-container-highest text-on-surface border border-outline-variant"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
              }`}
            >
              FlowForge Studio
            </Link>
          </nav>
        )}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-gutter-sm shrink-0">{rightSlot}</div>
    </header>
  );
}
