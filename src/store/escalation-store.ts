import { create } from "zustand";
import type { WidgetId } from "@/lib/widgets/catalog";
import type { ExceptionKind } from "@/lib/widgets/exceptions";
import { getWidgetExceptions } from "@/lib/widgets/exceptions";
import {
  ROLE_LABEL,
  SEVERITY_META,
  WORKFLOW_BY_ID,
  channelLabel,
  routeEscalation,
  severityFor,
  type EscalationRole,
  type EscalationSeverity,
  type EscalationStatus,
  type EscalationWorkflowDef,
  type NotifyChannel,
} from "@/lib/escalation/workflows";

const STORAGE_KEY = "warehouse-ops-escalations:v1";

export type EscalationEvent = {
  id: string;
  at: string;
  kind: "created" | "advanced" | "status" | "note" | "notify" | "resolved";
  message: string;
  by: string;
};

export type EscalationCase = {
  id: string;
  createdAt: string;
  updatedAt: string;
  workflowId: string;
  widgetId: WidgetId;
  exceptionKind: ExceptionKind;
  severity: EscalationSeverity;
  status: EscalationStatus;
  title: string;
  summary: string;
  /** Optional ops references */
  ref: string;
  primaryRole: EscalationRole;
  backupRole: EscalationRole;
  channel: NotifyChannel;
  stepIndex: number;
  stepStartedAt: string;
  requester: string;
  assignee: string;
  events: EscalationEvent[];
  /** Teams / notify simulated flag */
  notified: boolean;
};

export type OpenEscalationInput = {
  widgetId: WidgetId;
  kind: ExceptionKind;
  ref?: string;
  note?: string;
  rush?: boolean;
  requester?: string;
};

type EscalationState = {
  cases: EscalationCase[];
  composer: null | {
    widgetId: WidgetId;
    kind: ExceptionKind;
    ref: string;
    note: string;
    rush: boolean;
  };
  hydrate: () => void;
  openComposer: (input: { widgetId: WidgetId; kind: ExceptionKind; ref?: string }) => void;
  closeComposer: () => void;
  setComposerField: (patch: Partial<{ ref: string; note: string; rush: boolean }>) => void;
  submitComposer: (requester?: string) => EscalationCase | null;
  createCase: (input: OpenEscalationInput) => EscalationCase;
  advanceStep: (id: string, by?: string) => void;
  setStatus: (id: string, status: EscalationStatus, by?: string) => void;
  addNote: (id: string, message: string, by?: string) => void;
  notifyChannel: (id: string, by?: string) => void;
  resolve: (id: string, by?: string) => void;
  cancel: (id: string, by?: string) => void;
  grantOverride: (id: string, by?: string) => void;
  refreshSla: () => void;
  openCases: () => EscalationCase[];
  getWorkflow: (caseId: string) => EscalationWorkflowDef | null;
};

function nowIso() {
  return new Date().toISOString();
}

function eid() {
  return `esc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function event(kind: EscalationEvent["kind"], message: string, by: string): EscalationEvent {
  return {
    id: `ev-${Math.random().toString(36).slice(2, 9)}`,
    at: nowIso(),
    kind,
    message,
    by,
  };
}

function persist(cases: EscalationCase[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
  } catch {
    /* ignore */
  }
}

function loadCases(): EscalationCase[] {
  if (typeof window === "undefined") return seedCases();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedCases();
    const parsed = JSON.parse(raw) as EscalationCase[];
    if (!Array.isArray(parsed) || !parsed.length) return seedCases();
    return parsed;
  } catch {
    return seedCases();
  }
}

function seedCases(): EscalationCase[] {
  const t0 = Date.now() - 40 * 60_000;
  const mk = (
    partial: Omit<EscalationCase, "events"> & { events?: EscalationEvent[] },
  ): EscalationCase => ({
    ...partial,
    events: partial.events ?? [event("created", "Seeded demo escalation", "System")],
  });

  return [
    mk({
      id: "esc-demo-short",
      createdAt: new Date(t0).toISOString(),
      updatedAt: new Date(t0 + 10 * 60_000).toISOString(),
      workflowId: "inventory-truth",
      widgetId: "short-picks",
      exceptionKind: "missing-data",
      severity: "S1",
      status: "in-progress",
      title: "Short pick SO-10472 — bin qty unknown",
      summary: "Picker reports empty primary bin; system still shows 12 available.",
      ref: "SO-10472 · BRK-4401",
      primaryRole: "inventory-control",
      backupRole: "floor-lead",
      channel: "teams",
      stepIndex: 2,
      stepStartedAt: new Date(t0 + 10 * 60_000).toISOString(),
      requester: "Maya (picker)",
      assignee: ROLE_LABEL["inventory-control"],
      notified: true,
    }),
    mk({
      id: "esc-demo-credit",
      createdAt: new Date(t0 - 20 * 60_000).toISOString(),
      updatedAt: new Date(t0 - 5 * 60_000).toISOString(),
      workflowId: "credit-cs-approval",
      widgetId: "ready-to-ship",
      exceptionKind: "approval-needed",
      severity: "S1",
      status: "awaiting-approval",
      title: "Credit hold — packed SO-10488",
      summary: "Cartons staged; credit hold blocks ship. Customer cut-off 4pm.",
      ref: "SO-10488",
      primaryRole: "credit",
      backupRole: "customer-service",
      channel: "teams",
      stepIndex: 1,
      stepStartedAt: new Date(t0 - 5 * 60_000).toISOString(),
      requester: "Jordan (ship dock)",
      assignee: ROLE_LABEL.credit,
      notified: true,
    }),
  ];
}

function buildTitle(widgetId: WidgetId, kind: ExceptionKind, ref: string): string {
  const play = getWidgetExceptions(widgetId);
  const kindLabel = play?.paths.find((p) => p.kind === kind)?.label ?? kind;
  return ref.trim()
    ? `${kindLabel} · ${ref.trim()}`
    : `${kindLabel} · ${play?.widgetId ?? widgetId}`;
}

export const useEscalationStore = create<EscalationState>((set, get) => ({
  cases: [],
  composer: null,

  hydrate: () => {
    set({ cases: loadCases() });
  },

  openComposer: ({ widgetId, kind, ref }) => {
    set({
      composer: {
        widgetId,
        kind,
        ref: ref ?? "",
        note: "",
        rush: kind === "system-outage" || kind === "approval-needed",
      },
    });
  },

  closeComposer: () => set({ composer: null }),

  setComposerField: (patch) => {
    const c = get().composer;
    if (!c) return;
    set({ composer: { ...c, ...patch } });
  },

  submitComposer: (requester) => {
    const c = get().composer;
    if (!c) return null;
    const created = get().createCase({
      widgetId: c.widgetId,
      kind: c.kind,
      ref: c.ref,
      note: c.note,
      rush: c.rush,
      requester,
    });
    set({ composer: null });
    return created;
  },

  createCase: (input) => {
    const workflow = routeEscalation({
      widgetId: input.widgetId,
      kind: input.kind,
      rush: input.rush,
    });
    const severity = severityFor(workflow, {
      rush: input.rush,
      kind: input.kind,
    });
    const play = getWidgetExceptions(input.widgetId);
    const path = play?.paths.find((p) => p.kind === input.kind);
    const requester = input.requester?.trim() || "Operator";
    const createdAt = nowIso();
    const item: EscalationCase = {
      id: eid(),
      createdAt,
      updatedAt: createdAt,
      workflowId: workflow.id,
      widgetId: input.widgetId,
      exceptionKind: input.kind,
      severity,
      status: input.kind === "approval-needed" ? "awaiting-approval" : "open",
      title: buildTitle(input.widgetId, input.kind, input.ref ?? ""),
      summary: input.note?.trim() || path?.doNext || workflow.summary,
      ref: input.ref?.trim() || "",
      primaryRole: workflow.primaryRole,
      backupRole: workflow.backupRole,
      channel: workflow.channel,
      stepIndex: 0,
      stepStartedAt: createdAt,
      requester,
      assignee: ROLE_LABEL[workflow.primaryRole],
      notified: false,
      events: [
        event(
          "created",
          `Opened via ${workflow.name} · ${SEVERITY_META[severity].label}`,
          requester,
        ),
        event("status", `Stop rule: ${workflow.stopRule}`, "Workflow"),
      ],
    };
    const cases = [item, ...get().cases];
    persist(cases);
    set({ cases });
    return item;
  },

  advanceStep: (id, by = "Operator") => {
    const cases = get().cases.map((c) => {
      if (c.id !== id) return c;
      const wf = WORKFLOW_BY_ID[c.workflowId];
      if (!wf) return c;
      const next = Math.min(c.stepIndex + 1, wf.steps.length - 1);
      const step = wf.steps[next]!;
      const advancing = c.stepIndex < wf.steps.length - 1 ? next : c.stepIndex;
      const reachedLast = c.stepIndex >= wf.steps.length - 1;
      if (reachedLast) {
        return {
          ...c,
          status: "resolved" as const,
          updatedAt: nowIso(),
          events: [...c.events, event("resolved", "Final step completed — case resolved", by)],
        };
      }
      return {
        ...c,
        stepIndex: advancing,
        stepStartedAt: nowIso(),
        updatedAt: nowIso(),
        status:
          c.status === "open" || c.status === "sla-breached" ? ("in-progress" as const) : c.status,
        assignee: ROLE_LABEL[step.ownerRole],
        events: [
          ...c.events,
          event("advanced", `Advanced to “${step.title}” (${ROLE_LABEL[step.ownerRole]})`, by),
        ],
      };
    });
    persist(cases);
    set({ cases });
  },

  setStatus: (id, status, by = "Operator") => {
    const cases = get().cases.map((c) =>
      c.id === id
        ? {
            ...c,
            status,
            updatedAt: nowIso(),
            events: [...c.events, event("status", `Status → ${status}`, by)],
          }
        : c,
    );
    persist(cases);
    set({ cases });
  },

  addNote: (id, message, by = "Operator") => {
    const cases = get().cases.map((c) =>
      c.id === id
        ? {
            ...c,
            updatedAt: nowIso(),
            events: [...c.events, event("note", message, by)],
          }
        : c,
    );
    persist(cases);
    set({ cases });
  },

  notifyChannel: (id, by = "Operator") => {
    const cases = get().cases.map((c) => {
      if (c.id !== id) return c;
      const ch = channelLabel(c.channel);
      return {
        ...c,
        notified: true,
        updatedAt: nowIso(),
        events: [
          ...c.events,
          event(
            "notify",
            `Notified ${ROLE_LABEL[c.primaryRole]} via ${ch} (backup: ${ROLE_LABEL[c.backupRole]})`,
            by,
          ),
        ],
      };
    });
    persist(cases);
    set({ cases });
  },

  resolve: (id, by = "Operator") => {
    get().setStatus(id, "resolved", by);
    get().addNote(id, "Marked resolved — happy path may resume if safe.", by);
  },

  cancel: (id, by = "Operator") => {
    get().setStatus(id, "cancelled", by);
  },

  grantOverride: (id, by = "Operator") => {
    const cases = get().cases.map((c) => {
      if (c.id !== id) return c;
      const wf = WORKFLOW_BY_ID[c.workflowId];
      return {
        ...c,
        status: "overridden" as const,
        updatedAt: nowIso(),
        events: [
          ...c.events,
          event("status", `Override granted. Rule: ${wf?.overrideRule ?? "dual control"}`, by),
        ],
      };
    });
    persist(cases);
    set({ cases });
  },

  refreshSla: () => {
    const now = Date.now();
    let changed = false;
    const cases = get().cases.map((c) => {
      if (c.status === "resolved" || c.status === "cancelled" || c.status === "overridden") {
        return c;
      }
      const wf = WORKFLOW_BY_ID[c.workflowId];
      const step = wf?.steps[c.stepIndex];
      const stepSla = step?.slaMinutes ?? SEVERITY_META[c.severity].slaMinutes;
      const started = new Date(c.stepStartedAt).getTime();
      if (Number.isNaN(started)) return c;
      const due = started + stepSla * 60_000;
      if (now > due && c.status !== "sla-breached") {
        changed = true;
        return {
          ...c,
          status: "sla-breached" as const,
          updatedAt: nowIso(),
          events: [
            ...c.events,
            event(
              "status",
              `SLA breached on “${step?.title ?? "step"}” (${stepSla}m). Page backup ${ROLE_LABEL[c.backupRole]}.`,
              "SLA watch",
            ),
          ],
        };
      }
      return c;
    });
    if (changed) {
      persist(cases);
      set({ cases });
    }
  },

  openCases: () => get().cases.filter((c) => c.status !== "resolved" && c.status !== "cancelled"),

  getWorkflow: (caseId) => {
    const c = get().cases.find((x) => x.id === caseId);
    if (!c) return null;
    return WORKFLOW_BY_ID[c.workflowId] ?? null;
  },
}));

export function startEscalationFromPath(
  widgetId: import("@/lib/widgets/catalog").WidgetId,
  kind: import("@/lib/widgets/exceptions").ExceptionKind,
  ref?: string,
) {
  useEscalationStore.getState().openComposer({ widgetId, kind, ref });
}
