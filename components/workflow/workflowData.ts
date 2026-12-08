export type NodeKind = "trigger" | "ai" | "logic" | "action";

export interface PaletteItem {
  id: string;
  name: string;
  icon: string;
  kind: NodeKind;
  defaultSubtitle: string;
  defaultBadge: string;
}

export interface PaletteCategory {
  title: string;
  items: PaletteItem[];
}

export interface WorkflowNode {
  id: string;
  title: string;
  kind: NodeKind;
  icon: string;
  x: number;
  y: number;
  // Trigger / Action / Logic fields
  method?: string;
  endpoint?: string;
  condition?: string;
  channel?: string;
  actionLabel?: string;
  // AI fields
  model?: string;
  latencyMs?: number;
  systemPrompt?: string;
  temperature?: number;
  strictJson?: boolean;
}

export interface WorkflowEdge {
  id: string;
  fromId: string;
  toId: string;
  fromPort?: "default" | "high" | "normal";
  color: string;
}

export interface ExecutionRun {
  id: string;
  timestamp: string;
  scope: "flow" | "step";
  targetTitle: string;
  status: "200 OK";
  durationMs: number;
}

export const PALETTE_CATEGORIES: PaletteCategory[] = [
  {
    title: "Triggers",
    items: [
      { id: "webhook", name: "Webhook", icon: "webhook", kind: "trigger", defaultSubtitle: "/api/v1/event", defaultBadge: "POST" },
      { id: "schedule", name: "Schedule", icon: "schedule", kind: "trigger", defaultSubtitle: "0 */1 * * *", defaultBadge: "CRON" }
    ]
  },
  {
    title: "AI Agents",
    items: [
      { id: "llm-prompt", name: "LLM Prompt", icon: "smart_toy", kind: "ai", defaultSubtitle: "gemini-2.5-flash", defaultBadge: "180ms" },
      { id: "classifier", name: "Classifier", icon: "psychology", kind: "ai", defaultSubtitle: "gemini-2.5-pro", defaultBadge: "240ms" }
    ]
  },
  {
    title: "Logic",
    items: [
      { id: "if-else", name: "If/Else Rule", icon: "alt_route", kind: "logic", defaultSubtitle: "condition == true", defaultBadge: "Branch" },
      { id: "delay", name: "Delay", icon: "hourglass_empty", kind: "logic", defaultSubtitle: "wait 500ms", defaultBadge: "Timer" }
    ]
  },
  {
    title: "Actions",
    items: [
      { id: "http-request", name: "HTTP Request", icon: "http", kind: "action", defaultSubtitle: "api.internal", defaultBadge: "REST" },
      { id: "slack", name: "Slack", icon: "tag", kind: "action", defaultSubtitle: "#ops-alerts", defaultBadge: "Slack" },
      { id: "database", name: "Database", icon: "database", kind: "action", defaultSubtitle: "tickets_db", defaultBadge: "SQL" }
    ]
  }
];

export const INITIAL_NODES: WorkflowNode[] = [
  {
    id: "node-webhook",
    title: "Webhook Received",
    kind: "trigger",
    icon: "webhook",
    x: 36,
    y: 116,
    method: "POST",
    endpoint: "/api/v1/ticket"
  },
  {
    id: "node-classifier",
    title: "Intent Classifier",
    kind: "ai",
    icon: "psychology",
    x: 332,
    y: 112,
    model: "gemini-2.5-pro",
    latencyMs: 240,
    systemPrompt: `Classify incoming support tickets into:\n{\n  "intent": "bug | billing | access",\n  "urgency": "P1 | P2 | P3",\n  "confidence": 0.0-1.0\n}`,
    temperature: 0.2,
    strictJson: true
  },
  {
    id: "node-priority",
    title: "Priority Check",
    kind: "logic",
    icon: "alt_route",
    x: 140,
    y: 336,
    condition: 'urgency == "P1"'
  },
  {
    id: "node-slack",
    title: "Notify Engineering",
    kind: "action",
    icon: "tag",
    x: 448,
    y: 344,
    channel: "#eng-oncall",
    actionLabel: "Slack"
  }
];

export const INITIAL_EDGES: WorkflowEdge[] = [
  {
    id: "edge-1",
    fromId: "node-webhook",
    toId: "node-classifier",
    fromPort: "default",
    color: "#6366F1"
  },
  {
    id: "edge-2",
    fromId: "node-classifier",
    toId: "node-priority",
    fromPort: "default",
    color: "#6366F1"
  },
  {
    id: "edge-3",
    fromId: "node-priority",
    toId: "node-slack",
    fromPort: "high",
    color: "#F59E0B"
  }
];
