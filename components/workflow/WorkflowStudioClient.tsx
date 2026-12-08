"use client";

import { useEffect, useState } from "react";
import { StudioTopBar } from "@/components/studio/StudioTopBar";
import { MaterialIcon, StudioIconButton } from "@/components/studio/StudioPrimitives";
import { NodeLibrarySidebar } from "@/components/workflow/NodeLibrarySidebar";
import { WorkflowCanvas } from "@/components/workflow/WorkflowCanvas";
import { NodeInspector } from "@/components/workflow/NodeInspector";
import {
  INITIAL_EDGES,
  INITIAL_NODES,
  type ExecutionRun,
  type PaletteItem,
  type WorkflowEdge,
  type WorkflowNode
} from "@/components/workflow/workflowData";

const STORAGE_KEY = "flowforge-support-ticket-triage-v1";

export default function WorkflowStudioPage() {
  const [title, setTitle] = useState("Support Ticket Triage");
  const [nodes, setNodes] = useState<WorkflowNode[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<WorkflowEdge[]>(INITIAL_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("node-classifier");
  const [past, setPast] = useState<WorkflowNode[][]>([]);
  const [future, setFuture] = useState<WorkflowNode[][]>([]);
  const [statusBadge, setStatusBadge] = useState<"Draft" | "Saved" | "Running">("Draft");
  const [running, setRunning] = useState(false);
  const [activeRunNodeId, setActiveRunNodeId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [runs, setRuns] = useState<ExecutionRun[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as { title?: string; nodes?: WorkflowNode[]; edges?: WorkflowEdge[] };
      if (parsed.title) setTitle(parsed.title);
      if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) setNodes(parsed.nodes);
      if (Array.isArray(parsed.edges)) setEdges(parsed.edges);
      setStatusBadge("Saved");
    } catch {
      // Ignore malformed local state
    }
  }, []);

  const commitNodes = (updater: (current: WorkflowNode[]) => WorkflowNode[]) => {
    setNodes((current) => {
      const next = updater(current);
      setPast((prev) => [...prev.slice(-19), current]);
      setFuture([]);
      setStatusBadge("Draft");
      return next;
    });
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [nodes, ...prev]);
    setNodes(previous);
    setStatusBadge("Draft");
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev, nodes]);
    setNodes(next);
    setStatusBadge("Draft");
  };

  const handleSave = () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ title, nodes, edges }));
    setStatusBadge("Saved");
  };

  const handleAddNode = (item: PaletteItem) => {
    const id = `node-${item.id}-${Date.now().toString(36)}`;
    const offset = (nodes.length % 5) * 28;
    const newNode: WorkflowNode = {
      id,
      title: item.name,
      kind: item.kind,
      icon: item.icon,
      x: 100 + offset,
      y: 180 + offset,
      method: item.kind === "trigger" ? item.defaultBadge : undefined,
      endpoint: item.kind === "trigger" ? item.defaultSubtitle : undefined,
      model: item.kind === "ai" ? item.defaultSubtitle : undefined,
      latencyMs: item.kind === "ai" ? 195 : undefined,
      systemPrompt:
        item.kind === "ai"
          ? '{\n  "summary": "string",\n  "confidence": 0.0\n}'
          : undefined,
      temperature: item.kind === "ai" ? 0.2 : undefined,
      strictJson: item.kind === "ai" ? true : undefined,
      condition: item.kind === "logic" ? item.defaultSubtitle : undefined,
      channel: item.kind === "action" ? item.defaultSubtitle : undefined,
      actionLabel: item.kind === "action" ? item.defaultBadge : undefined
    };

    commitNodes((current) => [...current, newNode]);
    if (selectedNodeId) {
      setEdges((prev) => [
        ...prev,
        {
          id: `edge-${Date.now().toString(36)}`,
          fromId: selectedNodeId,
          toId: id,
          fromPort: "default",
          color: "#6366F1"
        }
      ]);
    }
    setSelectedNodeId(id);
  };

  const handleMoveNode = (id: string, x: number, y: number) => {
    setNodes((current) => current.map((n) => (n.id === id ? { ...n, x, y } : n)));
    setStatusBadge("Draft");
  };

  const handleUpdateNode = (id: string, patch: Partial<WorkflowNode>) => {
    commitNodes((current) => current.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  const handleTestStep = async (node: WorkflowNode) => {
    const durationMs = node.latencyMs ?? 240;
    setActiveRunNodeId(node.id);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 450));
    setActiveRunNodeId(null);
    setRuns((prev) => [
      {
        id: `run-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        scope: "step",
        targetTitle: node.title,
        status: "200 OK",
        durationMs
      },
      ...prev.slice(0, 9)
    ]);
    return durationMs;
  };

  const handleRunFlow = async () => {
    if (running) return;
    setRunning(true);
    setStatusBadge("Running");
    const started = performance.now();

    for (const node of nodes) {
      setActiveRunNodeId(node.id);
      await new Promise<void>((resolve) => window.setTimeout(resolve, 260));
    }

    const durationMs = Math.round(performance.now() - started);
    setActiveRunNodeId(null);
    setRunning(false);
    setStatusBadge("Saved");
    setRuns((prev) => [
      {
        id: `run-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        scope: "flow",
        targetTitle: title,
        status: "200 OK",
        durationMs
      },
      ...prev.slice(0, 9)
    ]);
  };

  const selectedNode = nodes.find((node) => node.id === selectedNodeId) ?? null;

  return (
    <div className="min-h-screen grid grid-rows-[48px_1fr] bg-surface text-on-surface relative">
      <StudioTopBar
        title={title}
        onTitleChange={(next) => {
          setTitle(next);
          setStatusBadge("Draft");
        }}
        titleLabel="Workflow title"
        badgeText={statusBadge}
        badgeTone={statusBadge === "Running" ? "accent" : statusBadge === "Saved" ? "success" : "neutral"}
        activeRoute="workflow"
        rightSlot={
          <>
            <div className="flex items-center gap-gutter-xs pr-gutter-sm border-r border-outline-variant">
              <StudioIconButton
                icon="undo"
                label="Undo"
                onClick={handleUndo}
                disabled={past.length === 0}
              />
              <StudioIconButton
                icon="redo"
                label="Redo"
                onClick={handleRedo}
                disabled={future.length === 0}
              />
              <StudioIconButton
                icon="history"
                label="Execution history"
                active={historyOpen}
                onClick={() => setHistoryOpen((open) => !open)}
              />
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="studio-button-secondary h-8"
            >
              Save
            </button>

            <button
              id="run-flow-btn"
              type="button"
              disabled={running}
              onClick={handleRunFlow}
              className="studio-button-primary h-8"
            >
              <MaterialIcon name="play_arrow" className="text-[16px]" filled />
              <span>{running ? "Running..." : "Run Flow"}</span>
            </button>
          </>
        }
      />

      {historyOpen && (
        <section
          aria-label="Execution history"
          className="absolute right-4 top-14 z-40 w-80 rounded-md bg-surface-container border border-outline-variant shadow-xl p-gutter-md"
        >
          <div className="flex items-center justify-between pb-gutter-sm border-b border-outline-variant">
            <h2 className="font-title text-title-sm text-on-surface">Execution History</h2>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="font-label text-label-sm text-on-surface-variant hover:text-on-surface"
            >
              Close
            </button>
          </div>
          {runs.length === 0 ? (
            <p className="py-gutter-md font-body text-body-sm text-on-surface-variant">
              No runs yet. Click Run Flow or Test Step to record an execution.
            </p>
          ) : (
            <ul className="mt-gutter-sm flex flex-col gap-gutter-xs max-h-60 overflow-y-auto">
              {runs.map((run) => (
                <li
                  key={run.id}
                  className="flex items-center justify-between rounded bg-surface-container-high border border-outline-variant px-gutter-sm py-1.5"
                >
                  <div className="min-w-0">
                    <p className="font-label text-label-sm text-on-surface truncate">{run.targetTitle}</p>
                    <p className="font-mono text-mono-xs text-on-surface-variant">
                      {run.scope.toUpperCase()} · {run.timestamp}
                    </p>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-success/15 border border-success/30 font-mono text-mono-xs text-success tabular-nums shrink-0">
                    {run.durationMs}ms
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr_320px] min-w-0">
        <NodeLibrarySidebar onAddNode={handleAddNode} />
        <WorkflowCanvas
          nodes={nodes}
          edges={edges}
          selectedNodeId={selectedNodeId}
          activeRunNodeId={activeRunNodeId}
          onSelectNode={setSelectedNodeId}
          onMoveNode={handleMoveNode}
        />
        <NodeInspector
          node={selectedNode}
          onUpdateNode={handleUpdateNode}
          onTestStep={handleTestStep}
          onClose={() => setSelectedNodeId(null)}
        />
      </div>
    </div>
  );
}
