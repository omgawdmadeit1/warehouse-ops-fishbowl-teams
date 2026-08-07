import { useId, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  LifeBuoy,
  OctagonX,
  ServerCrash,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { WidgetId } from "@/lib/widgets/catalog";
import {
  EXCEPTION_ACTION_META,
  getWidgetExceptions,
  type ExceptionAction,
  type ExceptionKind,
  type ExceptionPath,
} from "@/lib/widgets/exceptions";
import { startEscalationFromPath } from "@/store/escalation-store";
import { routeEscalation, ROLE_LABEL } from "@/lib/escalation/workflows";

const KIND_ICON: Record<ExceptionKind, typeof AlertTriangle> = {
  "missing-data": ClipboardList,
  "wrong-input": CircleAlert,
  "approval-needed": ShieldAlert,
  "system-outage": ServerCrash,
  next: LifeBuoy,
};

const ACTION_BADGE: Record<
  ExceptionAction,
  "danger" | "warning" | "default" | "success" | "muted"
> = {
  stop: "danger",
  escalate: "warning",
  override: "default",
  retry: "muted",
  continue: "success",
};

function PathRow({
  path,
  compact,
  widgetId,
}: {
  path: ExceptionPath;
  compact?: boolean;
  widgetId: WidgetId;
}) {
  const Icon = KIND_ICON[path.kind];
  const meta = EXCEPTION_ACTION_META[path.action];
  const canEscalate =
    path.kind !== "next" &&
    (path.action === "escalate" ||
      path.action === "stop" ||
      path.action === "override" ||
      path.kind === "system-outage" ||
      path.kind === "approval-needed");
  const route = canEscalate ? routeEscalation({ widgetId, kind: path.kind }) : null;

  return (
    <li className={cn("rounded-lg border border-border bg-bg px-2.5", compact ? "py-2" : "py-2.5")}>
      <div className="flex flex-wrap items-start gap-2">
        <div
          className={cn(
            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
            path.kind === "next"
              ? "bg-success-bg text-success"
              : path.action === "stop"
                ? "bg-danger-bg text-danger"
                : path.action === "escalate"
                  ? "bg-warning-bg text-warning"
                  : "bg-bg-subtle text-fg-muted",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-fg">{path.label}</span>
            <Badge variant={ACTION_BADGE[path.action]} className="text-[10px]">
              {meta.label}
            </Badge>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-fg-muted">
            <span className="font-medium text-fg-subtle">When: </span>
            {path.when}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-fg">
            <span className="font-medium text-fg-subtle">Do next: </span>
            {path.doNext}
          </p>
          {route && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-warning px-2.5 text-[11px] font-semibold text-white hover:opacity-90"
                onClick={(e) => {
                  e.stopPropagation();
                  startEscalationFromPath(widgetId, path.kind);
                }}
              >
                Start escalation
              </button>
              <span className="text-[10px] text-fg-subtle">
                → {route.name} · {ROLE_LABEL[route.primaryRole]}
              </span>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * Collapsible exception coach for each Fishbowl widget.
 * Teaches stop / escalate / override / retry — not only happy-path buttons.
 */
export function WidgetExceptionPaths({
  widgetId,
  density = "comfortable",
  defaultOpen = false,
  className,
}: {
  widgetId: WidgetId;
  density?: "comfortable" | "compact";
  defaultOpen?: boolean;
  className?: string;
}) {
  const book = getWidgetExceptions(widgetId);
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  if (!book) return null;

  const compact = density === "compact";

  return (
    <div
      className={cn("mt-3 border-t border-dashed border-border pt-2", className)}
      data-exception-widget={widgetId}
    >
      <button
        type="button"
        className={cn(
          "flex w-full items-start gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-bg-subtle",
          open && "bg-bg-subtle/60",
        )}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-warning-bg text-warning">
          <OctagonX className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-fg">Exception paths</span>
            <Badge variant="muted" className="text-[10px]">
              Stop · Escalate · Override
            </Badge>
          </span>
          <span className="mt-0.5 block text-[11px] leading-snug text-fg-muted">
            {book.coaching}
          </span>
        </span>
        {open ? (
          <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-fg-muted" />
        ) : (
          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-fg-muted" />
        )}
      </button>

      {open && (
        <div id={panelId} className="mt-2 space-y-2 px-0.5">
          <p className="text-[10px] font-medium uppercase tracking-wide text-fg-subtle">
            When things go wrong — what to do next
          </p>
          <ul className="space-y-1.5">
            {book.paths.map((path) => (
              <PathRow key={path.kind} path={path} compact={compact} widgetId={widgetId} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
