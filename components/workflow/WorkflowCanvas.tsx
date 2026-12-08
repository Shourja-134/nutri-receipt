"use client";

import { useRef, useState } from "react";
import { MaterialIcon } from "@/components/studio/StudioPrimitives";
import type { NodeKind, WorkflowEdge, WorkflowNode } from "./workflowData";

const CARD_WIDTH = 224; // Tailwind w-56

const KIND_META: Record<
  NodeKind,
  { borderTop: string; iconColor: string; portBg: string; portRing: string }
> = {
  trigger: {
    borderTop: "border-t-trigger",
    iconColor: "text-trigger",
    portBg: "bg-trigger",
    portRing: "ring-trigger/40"
  },
  ai: {
    borderTop: "border-t-ai",
    iconColor: "text-ai",
    portBg: "bg-ai",
    portRing: "ring-ai/45"
  },
  logic: {
    borderTop: "border-t-logic",
    iconColor: "text-logic",
    portBg: "bg-logic",
    portRing: "ring-logic/40"
  },
  action: {
    borderTop: "border-t-action",
    iconColor: "text-action",
    portBg: "bg-action",
    portRing: "ring-action/45"
  }
};

function getPortPosition(node: WorkflowNode, side: "in" | "out", port?: "default" | "high" | "normal") {
  if (side === "in") {
    const offsetY = node.kind === "ai" ? 54 : 50;
    return { x: node.x, y: node.y + offsetY };
  }
  if (node.kind === "logic") {
    return {
      x: node.x + CARD_WIDTH,
      y: node.y + (port === "normal" ? 84 : 56)
    };
  }
  const offsetY = node.kind === "ai" ? 54 : 50;
  return { x: node.x + CARD_WIDTH, y: node.y + offsetY };
}

function buildBezierPath(start: { x: number; y: number }, end: { x: number; y: number }) {
  // Wrap-back curve when target sits left of source (matching Stitch Edge 2)
  if (end.x < start.x - 40) {
    const midY = (start.y + end.y) / 2;
    const midX = (start.x + end.x) / 2;
    return `M ${start.x} ${start.y} C ${start.x + 69} ${start.y}, ${start.x + 69} ${midY}, ${midX} ${midY} C ${end.x - 50} ${midY}, ${end.x - 50} ${end.y}, ${end.x} ${end.y}`;
  }
  const dx = Math.max(36, (end.x - start.x) / 2);
  return `M ${start.x} ${start.y} C ${start.x + dx} ${start.y}, ${end.x - dx} ${end.y}, ${end.x} ${end.y}`;
}

export function WorkflowCanvas({
  nodes,
  edges,
  selectedNodeId,
  activeRunNodeId,
  onSelectNode,
  onMoveNode
}: {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  selectedNodeId: string | null;
  activeRunNodeId: string | null;
  onSelectNode: (id: string) => void;
  onMoveNode: (id: string, x: number, y: number) => void;
}) {
  const [toolMode, setToolMode] = useState<"select" | "pan">("select");
  const [zoom, setZoom] = useState(100);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showMinimap, setShowMinimap] = useState(false);

  const dragRef = useRef<{
    kind: "node" | "pan";
    nodeId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const scale = zoom / 100;

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    const dx = (event.clientX - drag.startClientX) / (drag.kind === "node" ? scale : 1);
    const dy = (event.clientY - drag.startClientY) / (drag.kind === "node" ? scale : 1);

    if (drag.kind === "node" && drag.nodeId) {
      onMoveNode(
        drag.nodeId,
        Math.max(12, Math.round(drag.origX + dx)),
        Math.max(12, Math.round(drag.origY + dy))
      );
    } else if (drag.kind === "pan") {
      setPan({ x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const fitToView = () => {
    setZoom(100);
    setPan({ x: 0, y: 0 });
  };

  return (
    <main
      className={`relative bg-surface canvas-dot-grid overflow-hidden min-w-0 min-h-[580px] lg:min-h-[680px] select-none ${
        toolMode === "pan" ? "cursor-grab active:cursor-grabbing" : ""
      }`}
      onPointerDown={(event) => {
        if (toolMode === "pan" && event.target === event.currentTarget) {
          dragRef.current = {
            kind: "pan",
            startClientX: event.clientX,
            startClientY: event.clientY,
            origX: pan.x,
            origY: pan.y
          };
        }
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Transformed Canvas Layer */}
      <div
        className="relative w-full h-full min-h-[580px] lg:min-h-[680px] origin-top-left transition-transform duration-state-change ease-state-change"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`
        }}
      >
        {/* SVG Bezier Connections Layer */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-0 overflow-visible"
          aria-hidden="true"
        >
          {edges.map((edge) => {
            const from = nodeMap.get(edge.fromId);
            const to = nodeMap.get(edge.toId);
            if (!from || !to) return null;
            const start = getPortPosition(from, "out", edge.fromPort);
            const end = getPortPosition(to, "in");
            const d = buildBezierPath(start, end);
            const isHighlighted = activeRunNodeId === from.id || activeRunNodeId === to.id;

            return (
              <g key={edge.id}>
                <path
                  d={d}
                  stroke={edge.color}
                  strokeOpacity={isHighlighted ? 0.45 : 0.24}
                  strokeWidth={isHighlighted ? 7 : 5}
                  fill="none"
                />
                <path
                  d={d}
                  stroke={edge.color}
                  strokeWidth={2}
                  fill="none"
                  opacity={isHighlighted ? 1 : 0.9}
                />
              </g>
            );
          })}
        </svg>

        {/* Node Cards Layer */}
        <div className="relative w-full h-full min-h-[680px] z-10">
          {nodes.map((node) => {
            const meta = KIND_META[node.kind];
            const isSelected = node.id === selectedNodeId;
            const isRunning = node.id === activeRunNodeId;

            return (
              <article
                key={node.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={node.title}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectNode(node.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectNode(node.id);
                  }
                }}
                onPointerDown={(event) => {
                  if (toolMode !== "select") return;
                  event.stopPropagation();
                  onSelectNode(node.id);
                  dragRef.current = {
                    kind: "node",
                    nodeId: node.id,
                    startClientX: event.clientX,
                    startClientY: event.clientY,
                    origX: node.x,
                    origY: node.y
                  };
                }}
                style={{ left: `${node.x}px`, top: `${node.y}px` }}
                className={`absolute w-56 rounded-md bg-surface-container border border-t-2 ${meta.borderTop} cursor-pointer transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isSelected
                    ? "border-accent ring-2 ring-accent/35 shadow-[0_0_24px_rgba(99,102,241,0.2)]"
                    : isRunning
                    ? "border-success ring-2 ring-success/35"
                    : "border-outline-variant hover:border-outline"
                }`}
              >
                {/* Input Port Handle (non-triggers) */}
                {node.kind !== "trigger" && (
                  <span
                    aria-hidden="true"
                    className={`absolute -left-1.5 ${
                      node.kind === "ai" ? "top-[52px]" : "top-[48px]"
                    } w-3 h-3 rounded-full ${
                      isSelected ? "bg-accent ring-accent/50" : `${meta.portBg} ${meta.portRing}`
                    } border-2 border-surface ring-2`}
                  />
                )}

                <header className="flex items-center justify-between px-gutter-md py-gutter-sm border-b border-outline-variant">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <MaterialIcon name={node.icon} className={`text-[16px] ${meta.iconColor} shrink-0`} />
                    <h3 className="font-title text-title-sm text-on-surface truncate">{node.title}</h3>
                  </div>
                  {isSelected && (
                    <span
                      role="status"
                      aria-label="Selected node"
                      className="inline-block w-2 h-2 rounded-full bg-accent ring-2 ring-accent/30 shrink-0"
                    />
                  )}
                </header>

                {node.kind === "trigger" && (
                  <div className="p-gutter-md flex items-center gap-gutter-xs">
                    <span className="px-1.5 py-0.5 rounded bg-trigger/15 border border-trigger/30 font-mono text-mono-xs text-trigger">
                      {node.method ?? "POST"}
                    </span>
                    <span className="font-mono text-mono-xs text-on-surface-variant truncate">
                      {node.endpoint ?? "/api/v1/ticket"}
                    </span>
                  </div>
                )}

                {node.kind === "ai" && (
                  <div className="p-gutter-md flex items-center justify-between gap-gutter-sm">
                    <span className="px-gutter-sm py-0.5 rounded bg-surface-container-high border border-outline-variant font-mono text-mono-xs text-on-surface truncate">
                      {node.model ?? "gemini-2.5-pro"}
                    </span>
                    <span
                      role="status"
                      className="inline-flex items-center px-gutter-sm py-0.5 rounded bg-success/15 border border-success/30 font-mono text-mono-xs text-success tabular-nums shrink-0"
                    >
                      {node.latencyMs ?? 240}ms
                    </span>
                  </div>
                )}

                {node.kind === "logic" && (
                  <div className="p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="relative flex items-center justify-between">
                      <span className="font-mono text-mono-xs text-on-surface-variant truncate">
                        {node.condition ?? 'urgency == "P1"'}
                      </span>
                      <span className="font-label text-label-sm text-logic shrink-0">High</span>
                      <span
                        aria-hidden="true"
                        className="absolute -right-[18px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-logic border-2 border-surface ring-2 ring-logic/45"
                      />
                    </div>
                    <div className="relative flex items-center justify-between pt-gutter-xs border-t border-outline-variant">
                      <span className="font-mono text-mono-xs text-on-surface-variant">else</span>
                      <span className="font-label text-label-sm text-on-surface-variant">Normal</span>
                      <span
                        aria-hidden="true"
                        className="absolute -right-[18px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-surface-container-highest border-2 border-outline"
                      />
                    </div>
                  </div>
                )}

                {node.kind === "action" && (
                  <div className="p-gutter-md flex items-center justify-between gap-gutter-sm">
                    <span className="font-mono text-mono-xs text-on-surface-variant truncate">
                      {node.channel ?? "#eng-oncall"}
                    </span>
                    <span className="font-label text-label-sm text-action shrink-0">
                      {node.actionLabel ?? "Slack"}
                    </span>
                  </div>
                )}

                {/* Output Port Handle (Trigger & AI nodes) */}
                {(node.kind === "trigger" || node.kind === "ai") && (
                  <span
                    aria-hidden="true"
                    className={`absolute -right-1.5 ${
                      node.kind === "ai" ? "top-[52px]" : "top-[48px]"
                    } w-3 h-3 rounded-full ${meta.portBg} border-2 border-surface ring-2 ${meta.portRing}`}
                  />
                )}
              </article>
            );
          })}
        </div>
      </div>

      {/* Optional Minimap Overlay */}
      {showMinimap && (
        <div
          aria-label="Canvas minimap"
          className="absolute bottom-20 right-4 z-20 w-44 h-28 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-2 pointer-events-none"
        >
          <div className="relative w-full h-full bg-surface/70 rounded-sm overflow-hidden">
            {nodes.map((node) => (
              <div
                key={node.id}
                style={{
                  left: `${Math.min(82, Math.max(4, (node.x / 760) * 100))}%`,
                  top: `${Math.min(78, Math.max(6, (node.y / 560) * 100))}%`
                }}
                className={`absolute w-5 h-3 rounded-[2px] ${
                  node.id === selectedNodeId ? "bg-accent" : "bg-outline"
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Floating Bottom-Center Pill Toolbar with Frosted Glass Effect */}
      <div
        role="toolbar"
        aria-label="Canvas controls"
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-surface-container/85 backdrop-blur-md border border-outline-variant"
      >
        <button
          type="button"
          aria-label="Select mode"
          title="Select mode"
          aria-pressed={toolMode === "select"}
          onClick={() => setToolMode("select")}
          className={`inline-flex items-center justify-center w-7 h-7 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change ease-state-change ${
            toolMode === "select"
              ? "bg-primary/20 text-accent"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          }`}
        >
          <MaterialIcon name="arrow_selector_tool" className="text-[16px]" />
        </button>
        <button
          type="button"
          aria-label="Pan mode"
          title="Pan mode"
          aria-pressed={toolMode === "pan"}
          onClick={() => setToolMode("pan")}
          className={`inline-flex items-center justify-center w-7 h-7 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change ease-state-change ${
            toolMode === "pan"
              ? "bg-primary/20 text-accent"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          }`}
        >
          <MaterialIcon name="pan_tool" className="text-[16px]" />
        </button>

        <span className="w-px h-4 bg-outline-variant mx-gutter-xs" aria-hidden="true" />

        <button
          type="button"
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => setZoom((z) => Math.max(60, z - 10))}
          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change ease-state-change"
        >
          <MaterialIcon name="remove" className="text-[16px]" />
        </button>
        <span className="font-mono text-mono-xs text-on-surface px-gutter-xs tabular-nums">
          {zoom}%
        </span>
        <button
          type="button"
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => setZoom((z) => Math.min(150, z + 10))}
          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change ease-state-change"
        >
          <MaterialIcon name="add" className="text-[16px]" />
        </button>

        <span className="w-px h-4 bg-outline-variant mx-gutter-xs" aria-hidden="true" />

        <button
          type="button"
          aria-label="Fit to view"
          title="Fit to view"
          onClick={fitToView}
          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change ease-state-change"
        >
          <MaterialIcon name="fit_screen" className="text-[16px]" />
        </button>
        <button
          type="button"
          aria-label="Toggle minimap"
          title="Toggle minimap"
          aria-pressed={showMinimap}
          onClick={() => setShowMinimap((shown) => !shown)}
          className={`inline-flex items-center justify-center w-7 h-7 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change ease-state-change ${
            showMinimap
              ? "bg-primary/20 text-accent"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          }`}
        >
          <MaterialIcon name="map" className="text-[16px]" />
        </button>
      </div>
    </main>
  );
}
