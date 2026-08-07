import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  GitBranch,
  MessageSquare,
  OctagonX,
  Shield,
  Siren,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  ESCALATION_WORKFLOWS,
  ROLE_LABEL,
  SEVERITY_META,
  STATUS_LABEL,
  channelLabel,
  routeEscalation,
  type EscalationStatus,
} from "@/lib/escalation/workflows";
import { WIDGET_BY_ID } from "@/lib/widgets/catalog";
import { useEscalationStore, type EscalationCase } from "@/store/escalation-store";
import { useAppStore } from "@/store/app-store";

const STATUS_BADGE: Record<
  EscalationStatus,
  "danger" | "warning" | "success" | "muted" | "default" | "teams"
> = {
  open: "default",
  "awaiting-approval": "warning",
  "in-progress": "teams",
  overridden: "default",
  resolved: "success",
  cancelled: "muted",
  "sla-breached": "danger",
};

function minutesLeft(caseItem: EscalationCase): number | null {
  const wf = ESCALATION_WORKFLOWS.find((w) => w.id === caseItem.workflowId);
  const step = wf?.steps[caseItem.stepIndex];
  if (!step) return null;
  const due = new Date(caseItem.stepStartedAt).getTime() + step.slaMinutes * 60_000;
  return Math.round((due - Date.now()) / 60_000);
}

function CaseCard({
  item,
  selected,
  onSelect,
}: {
  item: EscalationCase;
  selected: boolean;
  onSelect: () => void;
}) {
  const mins = minutesLeft(item);
  const sev = SEVERITY_META[item.severity];
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full rounded-lg border px-3 py-2.5 text-left transition-colors",
        selected ? "border-primary bg-primary-muted/40" : "border-border bg-bg hover:bg-bg-subtle",
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={STATUS_BADGE[item.status]}>{STATUS_LABEL[item.status]}</Badge>
        <Badge variant={sev.tone}>{item.severity}</Badge>
        {mins !== null && item.status !== "resolved" && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 text-[10px] tabular",
              mins < 0 ? "text-danger" : "text-fg-muted",
            )}
          >
            <Clock className="h-3 w-3" />
            {mins < 0 ? `${Math.abs(mins)}m over` : `${mins}m left`}
          </span>
        )}
      </div>
      <div className="mt-1 text-sm font-semibold text-fg line-clamp-2">{item.title}</div>
      <div className="mt-0.5 text-[11px] text-fg-muted">
        {ROLE_LABEL[item.primaryRole]}
        {item.ref ? ` · ${item.ref}` : ""}
      </div>
    </button>
  );
}

function WorkflowTimeline({ item }: { item: EscalationCase }) {
  const wf = ESCALATION_WORKFLOWS.find((w) => w.id === item.workflowId);
  if (!wf) return null;
  return (
    <ol className="space-y-2">
      {wf.steps.map((step, i) => {
        const done = i < item.stepIndex;
        const current = i === item.stepIndex;
        return (
          <li
            key={step.id}
            className={cn(
              "relative rounded-lg border px-3 py-2",
              current
                ? "border-primary bg-primary-muted/30"
                : done
                  ? "border-border bg-bg-subtle/50 opacity-80"
                  : "border-border bg-bg",
            )}
          >
            <div className="flex items-start gap-2">
              <span
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                  done
                    ? "bg-success text-white"
                    : current
                      ? "bg-primary text-primary-fg"
                      : "bg-bg-subtle text-fg-muted",
                )}
              >
                {done ? "✓" : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-fg">{step.title}</div>
                <div className="text-[11px] text-fg-muted">
                  {ROLE_LABEL[step.ownerRole]} · SLA {step.slaMinutes}m
                </div>
                {(current || done) && (
                  <p className="mt-1 text-[11px] leading-snug text-fg">{step.instruction}</p>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Full escalation desk — cases, workflow steps, actions */
export function EscalationDesk({ compact }: { compact?: boolean }) {
  const hydrate = useEscalationStore((s) => s.hydrate);
  const cases = useEscalationStore((s) => s.cases);
  const refreshSla = useEscalationStore((s) => s.refreshSla);
  const advanceStep = useEscalationStore((s) => s.advanceStep);
  const notifyChannel = useEscalationStore((s) => s.notifyChannel);
  const resolve = useEscalationStore((s) => s.resolve);
  const cancel = useEscalationStore((s) => s.cancel);
  const grantOverride = useEscalationStore((s) => s.grantOverride);
  const addNote = useEscalationStore((s) => s.addNote);
  const openComposer = useEscalationStore((s) => s.openComposer);
  const setTeamsOpen = useAppStore((s) => s.setTeamsOpen);
  const teamsAuth = useAppStore((s) => s.teamsAuth);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<"open" | "all">("open");

  useEffect(() => {
    hydrate();
    refreshSla();
    const id = window.setInterval(() => refreshSla(), 30_000);
    return () => window.clearInterval(id);
  }, [hydrate, refreshSla]);

  const list = useMemo(() => {
    const sorted = [...cases].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
    if (filter === "open") {
      return sorted.filter((c) => c.status !== "resolved" && c.status !== "cancelled");
    }
    return sorted;
  }, [cases, filter]);

  const selected = list.find((c) => c.id === selectedId) ?? list[0] ?? null;

  useEffect(() => {
    if (selected && selected.id !== selectedId) {
      setSelectedId(selected.id);
    }
  }, [selected, selectedId]);

  const wf = selected ? ESCALATION_WORKFLOWS.find((w) => w.id === selected.workflowId) : null;

  return (
    <div className={cn("space-y-3", compact && "text-sm")}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-fg">
          <Siren className="h-4 w-4 text-warning" />
          Escalation desk
        </div>
        <Badge variant="warning">{list.length} active</Badge>
        <div className="ml-auto flex gap-1">
          <button
            type="button"
            onClick={() => setFilter("open")}
            className={cn(
              "rounded-md px-2 py-1 text-[11px] font-medium",
              filter === "open" ? "bg-primary text-primary-fg" : "text-fg-muted hover:bg-bg-subtle",
            )}
          >
            Open
          </button>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={cn(
              "rounded-md px-2 py-1 text-[11px] font-medium",
              filter === "all" ? "bg-primary text-primary-fg" : "text-fg-muted hover:bg-bg-subtle",
            )}
          >
            All
          </button>
        </div>
      </div>

      <p className="text-[11px] leading-snug text-fg-muted">
        Designed routes for stop → escalate → approve/override → resume. Not a free-text chat dump —
        each case follows a workflow with SLA and owners.
      </p>

      <div className="flex flex-wrap gap-1.5">
        {ESCALATION_WORKFLOWS.slice(0, 4).map((w) => (
          <Badge key={w.id} variant="muted" className="text-[10px]">
            {w.name}
          </Badge>
        ))}
        <Badge variant="muted" className="text-[10px]">
          +{Math.max(0, ESCALATION_WORKFLOWS.length - 4)} more routes
        </Badge>
      </div>

      <div className={cn("grid gap-3", compact ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-5")}>
        <div className={cn("space-y-2", !compact && "lg:col-span-2")}>
          {list.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-fg-muted">
              No open escalations. Start one from any widget’s exception paths.
            </div>
          ) : (
            list.map((c) => (
              <CaseCard
                key={c.id}
                item={c}
                selected={selected?.id === c.id}
                onSelect={() => setSelectedId(c.id)}
              />
            ))
          )}
          <Button
            size="sm"
            variant="outline"
            className="w-full"
            onClick={() =>
              openComposer({
                widgetId: "blockers",
                kind: "approval-needed",
                ref: "",
              })
            }
          >
            <GitBranch className="h-3.5 w-3.5" />
            New escalation
          </Button>
        </div>

        {selected && wf && (
          <div
            className={cn(
              "space-y-3 rounded-xl border border-border bg-bg p-3",
              !compact && "lg:col-span-3",
            )}
          >
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={STATUS_BADGE[selected.status]}>
                  {STATUS_LABEL[selected.status]}
                </Badge>
                <Badge variant={SEVERITY_META[selected.severity].tone}>
                  {SEVERITY_META[selected.severity].label}
                </Badge>
                <Badge variant="muted">
                  {WIDGET_BY_ID[selected.widgetId]?.name ?? selected.widgetId}
                </Badge>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-fg">{selected.title}</h3>
              <p className="mt-1 text-[11px] leading-snug text-fg-muted">{selected.summary}</p>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-danger/20 bg-danger-bg/40 px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-danger">
                  <OctagonX className="h-3 w-3" />
                  Stop rule
                </div>
                <p className="mt-1 text-[11px] leading-snug text-fg">{wf.stopRule}</p>
              </div>
              <div className="rounded-lg border border-primary/20 bg-primary-muted/40 px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
                  <Shield className="h-3 w-3" />
                  Override rule
                </div>
                <p className="mt-1 text-[11px] leading-snug text-fg">{wf.overrideRule}</p>
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-fg-subtle">
                Workflow · {wf.name}
              </div>
              <WorkflowTimeline item={selected} />
              <p className="mt-2 text-[11px] text-fg-muted">
                <span className="font-medium text-fg-subtle">Done when: </span>
                {wf.doneWhen}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                onClick={() => {
                  notifyChannel(selected.id);
                  if (selected.channel === "teams") {
                    setTeamsOpen(true);
                  }
                  toast.success(
                    `Notified ${ROLE_LABEL[selected.primaryRole]} via ${channelLabel(selected.channel)}`,
                    {
                      description: teamsAuth.connected
                        ? "Teams panel opened — paste case context into the ops channel."
                        : "Demo notify logged. Connect Teams for live chat.",
                    },
                  );
                }}
              >
                <Bell className="h-3.5 w-3.5" />
                Notify {channelLabel(selected.channel)}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  advanceStep(selected.id);
                  toast.message("Advanced to next workflow step");
                }}
                disabled={selected.status === "resolved" || selected.status === "cancelled"}
              >
                <ArrowRight className="h-3.5 w-3.5" />
                Advance step
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  grantOverride(selected.id);
                  toast.warning("Override granted — execute once, dual control");
                }}
              >
                <Shield className="h-3.5 w-3.5" />
                Grant override
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  resolve(selected.id);
                  toast.success("Escalation resolved");
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Resolve
              </Button>
              {selected.channel === "teams" && (
                <Button size="sm" variant="teams" onClick={() => setTeamsOpen(true)}>
                  <MessageSquare className="h-3.5 w-3.5" />
                  Teams
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  cancel(selected.id);
                  toast.message("Escalation cancelled");
                }}
              >
                Cancel
              </Button>
            </div>

            <div className="flex gap-2">
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add note / decision…"
                className="h-9"
                aria-label="Escalation note"
              />
              <Button
                size="sm"
                variant="secondary"
                disabled={!note.trim()}
                onClick={() => {
                  addNote(selected.id, note.trim());
                  setNote("");
                  toast.message("Note added");
                }}
              >
                Log
              </Button>
            </div>

            <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-bg-subtle/40 p-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-fg-subtle">
                Audit trail
              </div>
              {[...selected.events].reverse().map((ev) => (
                <div key={ev.id} className="text-[11px] leading-snug">
                  <span className="font-medium text-fg">{ev.by}</span>
                  <span className="text-fg-subtle"> · {new Date(ev.at).toLocaleTimeString()}</span>
                  <div className="text-fg-muted">{ev.message}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Modal composer launched from exception paths */
export function EscalationComposer() {
  const composer = useEscalationStore((s) => s.composer);
  const closeComposer = useEscalationStore((s) => s.closeComposer);
  const setComposerField = useEscalationStore((s) => s.setComposerField);
  const submitComposer = useEscalationStore((s) => s.submitComposer);
  const setTeamsOpen = useAppStore((s) => s.setTeamsOpen);

  if (!composer) return null;

  const preview = routeEscalation({
    widgetId: composer.widgetId,
    kind: composer.kind,
    rush: composer.rush,
  });
  const widgetName = WIDGET_BY_ID[composer.widgetId]?.name ?? composer.widgetId;

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-[70] bg-fg/20 backdrop-blur-[1px]"
        aria-label="Close escalation composer"
        onClick={closeComposer}
      />
      <div
        role="dialog"
        aria-label="Start exception escalation"
        className="fixed left-1/2 top-1/2 z-[80] w-[min(440px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-bg-elevated p-4 shadow-lg"
      >
        <div className="mb-3 flex items-start gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning-bg text-warning">
            <Siren className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-fg">Start escalation workflow</h2>
            <p className="text-xs text-fg-muted">
              {widgetName} · {composer.kind.replace("-", " ")}
            </p>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={closeComposer} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mb-3 rounded-lg border border-border bg-bg p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-fg-subtle">
            Routed workflow
          </div>
          <div className="mt-0.5 text-sm font-semibold text-fg">{preview.name}</div>
          <p className="mt-1 text-[11px] leading-snug text-fg-muted">{preview.summary}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            <Badge variant="warning">{ROLE_LABEL[preview.primaryRole]}</Badge>
            <Badge variant="muted">Backup {ROLE_LABEL[preview.backupRole]}</Badge>
            <Badge variant="muted">{channelLabel(preview.channel)}</Badge>
            <Badge variant={SEVERITY_META[preview.severityDefault].tone}>
              Default {preview.severityDefault}
            </Badge>
          </div>
          <p className="mt-2 text-[11px] text-danger">
            <span className="font-semibold">Stop: </span>
            {preview.stopRule}
          </p>
        </div>

        <label className="mb-2 block space-y-1">
          <span className="text-xs font-medium text-fg-muted">Reference (SO / PO / Part / WO)</span>
          <Input
            value={composer.ref}
            onChange={(e) => setComposerField({ ref: e.target.value })}
            placeholder="e.g. SO-10472 · BRK-4401"
          />
        </label>
        <label className="mb-2 block space-y-1">
          <span className="text-xs font-medium text-fg-muted">What happened / ask</span>
          <Input
            value={composer.note}
            onChange={(e) => setComposerField({ note: e.target.value })}
            placeholder="Symptom + what you need approved"
          />
        </label>
        <label className="mb-4 flex items-center gap-2 text-sm text-fg-muted">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-border"
            checked={composer.rush}
            onChange={(e) => setComposerField({ rush: e.target.checked })}
          />
          Ship-critical / rush (severity → S1)
        </label>

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              const created = submitComposer();
              if (!created) return;
              toast.success("Escalation opened", {
                description: `${created.title} · ${ROLE_LABEL[created.primaryRole]}`,
              });
              if (created.channel === "teams") {
                setTeamsOpen(true);
              }
            }}
          >
            Open workflow
          </Button>
          <Button variant="outline" onClick={closeComposer}>
            Cancel
          </Button>
        </div>
      </div>
    </>
  );
}

/** Compact board helper — design map of all workflows */
export function EscalationWorkflowMap() {
  return (
    <div className="space-y-2">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-fg-subtle">
        Designed routes
      </div>
      <ul className="space-y-1.5">
        {ESCALATION_WORKFLOWS.map((w) => (
          <li key={w.id} className="rounded-lg border border-border bg-bg px-2.5 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-fg">{w.name}</span>
              <Badge variant="muted" className="text-[10px]">
                {ROLE_LABEL[w.primaryRole]}
              </Badge>
              <Badge variant={SEVERITY_META[w.severityDefault].tone} className="text-[10px]">
                {w.severityDefault}
              </Badge>
            </div>
            <p className="mt-0.5 text-[11px] text-fg-muted line-clamp-2">{w.summary}</p>
            <div className="mt-1 text-[10px] text-fg-subtle">
              {w.steps.length} steps · {channelLabel(w.channel)} · {w.kinds.join(", ")}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
