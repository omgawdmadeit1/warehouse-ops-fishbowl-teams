import { Badge } from "@/components/ui/badge";
import type { OrderStatus, Priority, StockStatus } from "@/data/mock";

export function StockBadge({ status }: { status: StockStatus }) {
  const map = {
    ok: { variant: "success" as const, label: "In stock" },
    low: { variant: "warning" as const, label: "Low" },
    critical: { variant: "danger" as const, label: "Critical" },
    overstock: { variant: "muted" as const, label: "Overstock" },
  };
  const m = map[status];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const variant =
    status === "Shipped" || status === "Received"
      ? "success"
      : status === "Picking" || status === "Partial"
        ? "warning"
        : status === "Packed"
          ? "default"
          : "muted";
  return <Badge variant={variant}>{status}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === "Rush") return <Badge variant="danger">Rush</Badge>;
  if (priority === "High") return <Badge variant="warning">High</Badge>;
  if (priority === "Low") return <Badge variant="muted">Low</Badge>;
  return <Badge variant="muted">Normal</Badge>;
}

export function AvailabilityDot({
  state,
}: {
  state: "green" | "orange" | "red";
}) {
  const color =
    state === "green"
      ? "bg-success"
      : state === "orange"
        ? "bg-warning"
        : "bg-danger";
  return (
    <span
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${color}`}
      aria-hidden
    />
  );
}

export function FlowBar({
  steps,
  current,
}: {
  steps: string[];
  current: string;
}) {
  const idx = Math.max(0, steps.indexOf(current));
  return (
    <div className="flex flex-wrap items-center gap-1">
      {steps.map((s, i) => {
        const done = i <= idx;
        return (
          <div key={s} className="flex items-center gap-1">
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                done
                  ? "bg-primary-muted text-primary"
                  : "bg-bg-subtle text-fg-subtle"
              }`}
            >
              {s}
            </span>
            {i < steps.length - 1 && (
              <span className="text-fg-subtle text-xs">→</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
