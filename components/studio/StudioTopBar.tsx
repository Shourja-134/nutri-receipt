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
  badgePulse = false,
  brandHighlight = false,
  activeRoute,
  onLogoClick,
  centerSlot,
  rightSlot
}: {
  title: string;
  onTitleChange?: (value: string) => void;
  titleLabel?: string;
  badgeText?: string;
  badgeTone?: "neutral" | "success" | "accent" | "logic" | "error";
  badgePulse?: boolean;
  brandHighlight?: boolean;
  activeRoute: "nutri" | "workflow";
  onLogoClick?: () => void;
  centerSlot?: ReactNode;
  rightSlot?: ReactNode;
}) {
  return (
    <header className="min-h-[56px] bg-slate-950/75 backdrop-blur-xl border-b border-white/10 px-gutter-lg py-1.5 flex flex-wrap items-center justify-between gap-gutter-md z-30 shrink-0 shadow-[0_8px_30px_-14px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.06)]">
      {/* Left: App logo, title, status badge, workspace route switch */}
      <div className="flex items-center gap-gutter-md min-w-0">
        {onLogoClick ? (
          <button
            type="button"
            onClick={onLogoClick}
            className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-transform hover:scale-105"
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
              className="bg-transparent border border-transparent hover:border-white/10 focus:border-violet-400 focus:bg-slate-900/80 focus:outline-none focus:ring-0 rounded px-gutter-sm py-0.5 font-title text-title-md text-on-surface w-44 sm:w-52 transition-colors duration-state-change ease-state-change truncate"
            />
          ) : (
            <span
              className={`font-title text-[15px] font-bold tracking-tight truncate px-gutter-xs ${
                brandHighlight ? "text-emerald-400" : "text-on-surface"
              }`}
            >
              {title}
            </span>
          )}

          {badgeText && (
            <StudioStatusBadge tone={badgeTone} pulse={badgePulse}>
              {badgeText}
            </StudioStatusBadge>
          )}
        </div>

        {process.env.NEXT_PUBLIC_ENABLE_WORKFLOW_STUDIO === "true" && (
          <nav
            aria-label="Studio workspace switch"
            className="hidden xl:flex items-center gap-gutter-xs pl-gutter-md ml-gutter-xs border-l border-white/10"
          >
            <Link
              href="/"
              className={`px-gutter-sm py-1 rounded font-label text-label-sm transition-colors duration-state-change ease-state-change ${
                activeRoute === "nutri"
                  ? "bg-slate-800/90 text-on-surface border border-white/10"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-slate-900"
              }`}
            >
              Nutri-Receipt
            </Link>
            <Link
              href="/workflow"
              className={`px-gutter-sm py-1 rounded font-label text-label-sm transition-colors duration-state-change ease-state-change ${
                activeRoute === "workflow"
                  ? "bg-slate-800/90 text-on-surface border border-white/10"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-slate-900"
              }`}
            >
              FlowForge Studio
            </Link>
          </nav>
        )}
      </div>

      {/* Center: Interactive 3-step chevron progress stepper */}
      {centerSlot && (
        <div className="hidden md:flex items-center justify-center min-w-0">
          {centerSlot}
        </div>
      )}

      {/* Right actions */}
      <div className="flex items-center gap-gutter-sm shrink-0">{rightSlot}</div>
    </header>
  );
}
