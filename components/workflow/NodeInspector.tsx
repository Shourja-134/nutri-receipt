"use client";

import { useState } from "react";
import { MaterialIcon, StudioIconButton, StudioToggle } from "@/components/studio/StudioPrimitives";
import type { WorkflowNode } from "./workflowData";

const ICON_COLOR: Record<WorkflowNode["kind"], string> = {
  trigger: "text-trigger",
  ai: "text-ai",
  logic: "text-logic",
  action: "text-action"
};

export function NodeInspector({
  node,
  onUpdateNode,
  onTestStep,
  onClose
}: {
  node: WorkflowNode | null;
  onUpdateNode: (id: string, patch: Partial<WorkflowNode>) => void;
  onTestStep: (node: WorkflowNode) => Promise<number>;
  onClose: () => void;
}) {
  const [testLabel, setTestLabel] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  if (!node) {
    return (
      <aside
        aria-label="Node Inspector"
        className="w-full lg:w-80 bg-surface-container border-t lg:border-t-0 lg:border-l border-outline-variant flex flex-col items-center justify-center p-gutter-xl text-center shrink-0"
      >
        <MaterialIcon name="touch_app" className="text-[24px] text-on-surface-variant mb-gutter-sm" />
        <p className="font-title text-title-sm text-on-surface">No node selected</p>
        <p className="mt-1 font-body text-body-sm text-on-surface-variant">
          Click any node on the canvas to inspect and edit its configuration.
        </p>
      </aside>
    );
  }

  const handleTestStep = async () => {
    setTesting(true);
    setTestLabel("Testing...");
    const durationMs = await onTestStep(node);
    setTesting(false);
    setTestLabel(`200 OK (${durationMs}ms)`);
    window.setTimeout(() => setTestLabel(null), 1600);
  };

  return (
    <aside
      aria-label="Node Inspector"
      className="w-full lg:w-80 bg-surface-container border-t lg:border-t-0 lg:border-l border-outline-variant flex flex-col justify-between shrink-0"
    >
      <div className="flex flex-col">
        {/* Inspector Header */}
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <MaterialIcon name={node.icon} className={`text-[18px] ${ICON_COLOR[node.kind]} shrink-0`} />
            <h2 id="inspector-title" className="font-title text-title-md text-on-surface truncate">
              {node.title}
            </h2>
          </div>
          <StudioIconButton icon="close" label="Close inspector" onClick={onClose} />
        </div>

        {/* Form Controls */}
        <form className="p-gutter-lg flex flex-col gap-gutter-lg" onSubmit={(e) => e.preventDefault()}>
          {node.kind === "ai" ? (
            <>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-variant">Model</span>
                <select
                  value={node.model ?? "gemini-2.5-pro"}
                  onChange={(event) => onUpdateNode(node.id, { model: event.target.value })}
                  className="w-full rounded bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none transition-colors duration-state-change ease-state-change"
                >
                  <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                  <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                  <option value="claude-3.7-sonnet">claude-3.7-sonnet</option>
                  <option value="gpt-4o">gpt-4o</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-variant">System Prompt</span>
                <textarea
                  rows={8}
                  value={node.systemPrompt ?? ""}
                  onChange={(event) => onUpdateNode(node.id, { systemPrompt: event.target.value })}
                  className="w-full rounded bg-surface-container-high border border-outline-variant p-gutter-md font-mono text-mono-sm text-on-surface placeholder-outline focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none resize-none transition-colors duration-state-change ease-state-change"
                />
              </label>

              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <label htmlFor="temp-slider" className="font-label text-label-md text-on-surface-variant">
                    Temperature
                  </label>
                  <span id="temp-value" className="font-mono text-mono-sm text-on-surface tabular-nums">
                    {(node.temperature ?? 0.2).toFixed(1)}
                  </span>
                </div>
                <input
                  id="temp-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={node.temperature ?? 0.2}
                  onChange={(event) =>
                    onUpdateNode(node.id, { temperature: Number(event.target.value) })
                  }
                  className="studio-slider w-full cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-gutter-sm border-t border-outline-variant">
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-on-surface">Strict JSON Output</span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Enforce response schema
                  </span>
                </div>
                <StudioToggle
                  id="json-toggle"
                  label="Strict JSON Output"
                  checked={Boolean(node.strictJson)}
                  onChange={(next) => onUpdateNode(node.id, { strictJson: next })}
                />
              </div>
            </>
          ) : (
            <>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-variant">Node Name</span>
                <input
                  type="text"
                  value={node.title}
                  onChange={(event) => onUpdateNode(node.id, { title: event.target.value })}
                  className="w-full rounded bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none transition-colors duration-state-change ease-state-change"
                />
              </label>

              {node.kind === "trigger" && (
                <>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface-variant">HTTP Method</span>
                    <select
                      value={node.method ?? "POST"}
                      onChange={(event) => onUpdateNode(node.id, { method: event.target.value })}
                      className="w-full rounded bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                    >
                      <option value="POST">POST</option>
                      <option value="GET">GET</option>
                      <option value="PUT">PUT</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface-variant">Endpoint Path</span>
                    <input
                      type="text"
                      value={node.endpoint ?? "/api/v1/ticket"}
                      onChange={(event) => onUpdateNode(node.id, { endpoint: event.target.value })}
                      className="w-full rounded bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                    />
                  </label>
                </>
              )}

              {node.kind === "logic" && (
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    High-Branch Expression
                  </span>
                  <input
                    type="text"
                    value={node.condition ?? 'urgency == "P1"'}
                    onChange={(event) => onUpdateNode(node.id, { condition: event.target.value })}
                    className="w-full rounded bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                  />
                </label>
              )}

              {node.kind === "action" && (
                <>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface-variant">Target Channel</span>
                    <input
                      type="text"
                      value={node.channel ?? "#eng-oncall"}
                      onChange={(event) => onUpdateNode(node.id, { channel: event.target.value })}
                      className="w-full rounded bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface-variant">Integration</span>
                    <input
                      type="text"
                      value={node.actionLabel ?? "Slack"}
                      onChange={(event) => onUpdateNode(node.id, { actionLabel: event.target.value })}
                      className="w-full rounded bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                    />
                  </label>
                </>
              )}
            </>
          )}
        </form>
      </div>

      {/* Bottom Action: Full-width Test Step Button */}
      <div className="p-gutter-lg border-t border-outline-variant">
        <button
          id="test-step-btn"
          type="button"
          disabled={testing}
          onClick={handleTestStep}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-surface-container-high text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container-highest hover:border-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change ease-state-change disabled:opacity-60"
        >
          <MaterialIcon name="science" className="text-[16px] text-accent" />
          <span>{testLabel ?? "Test Step"}</span>
        </button>
      </div>
    </aside>
  );
}
