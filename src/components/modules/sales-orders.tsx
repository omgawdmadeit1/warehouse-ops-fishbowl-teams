import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  FlowBar,
  OrderStatusBadge,
  PriorityBadge,
  AvailabilityDot,
} from "@/components/status";
import { formatCurrency, cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import type { OrderStatus } from "@/data/mock";

const flow: OrderStatus[] = [
  "Entered",
  "Issued",
  "Picking",
  "Packed",
  "Shipped",
];

const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  Entered: "Issued",
  Issued: "Picking",
  Picking: "Packed",
  Packed: "Shipped",
};

export function SalesOrdersModule() {
  const salesOrders = useAppStore((s) => s.salesOrders);
  const markSoStatus = useAppStore((s) => s.markSoStatus);
  const [selectedId, setSelectedId] = useState<string | null>(
    salesOrders[0]?.id ?? null,
  );
  const selected = salesOrders.find((s) => s.id === selectedId) ?? null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
      <div className="min-w-0 flex-1 overflow-auto rounded-xl border border-border bg-bg-elevated shadow-sm">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="sticky top-0 bg-bg-subtle text-xs text-fg-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Order</th>
              <th className="px-3 py-2 font-medium">Customer</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Priority</th>
              <th className="px-3 py-2 font-medium">Due</th>
              <th className="px-3 py-2 font-medium">Lines</th>
              <th className="px-3 py-2 font-medium">Value</th>
              <th className="px-3 py-2 font-medium">Avail</th>
            </tr>
          </thead>
          <tbody>
            {salesOrders.map((s) => (
              <tr
                key={s.id}
                onClick={() => setSelectedId(s.id)}
                className={cn(
                  "cursor-pointer border-t border-border",
                  selectedId === s.id
                    ? "bg-primary-muted/50"
                    : "hover:bg-bg-subtle/80",
                )}
              >
                <td className="px-3 py-2.5 font-mono text-xs font-semibold">
                  {s.number}
                </td>
                <td className="px-3 py-2.5">{s.customer}</td>
                <td className="px-3 py-2.5">
                  <OrderStatusBadge status={s.status} />
                </td>
                <td className="px-3 py-2.5">
                  <PriorityBadge priority={s.priority} />
                </td>
                <td className="px-3 py-2.5 text-xs tabular">{s.dueDate}</td>
                <td className="px-3 py-2.5 tabular">{s.lines}</td>
                <td className="px-3 py-2.5 tabular">
                  {formatCurrency(s.value)}
                </td>
                <td className="px-3 py-2.5">
                  <AvailabilityDot
                    state={s.shortPick ? "red" : "green"}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <aside className="w-full shrink-0 space-y-4 rounded-xl border border-border bg-bg-elevated p-4 shadow-sm lg:w-[340px]">
          <div>
            <div className="font-mono text-xs text-fg-muted">
              {selected.number}
            </div>
            <h2 className="text-lg font-semibold">{selected.customer}</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <OrderStatusBadge status={selected.status} />
              <PriorityBadge priority={selected.priority} />
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-medium text-fg-muted">
              Fulfillment flow
            </div>
            <FlowBar steps={flow} current={selected.status} />
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-bg-subtle">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${selected.progress}%` }}
              />
            </div>
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-fg-muted">Due date</dt>
              <dd className="font-medium tabular">{selected.dueDate}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-fg-muted">Lines</dt>
              <dd className="font-medium tabular">{selected.lines}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-fg-muted">Value</dt>
              <dd className="font-medium tabular">
                {formatCurrency(selected.value)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-fg-muted">Short pick</dt>
              <dd className="font-medium">
                {selected.shortPick ? "Yes" : "No"}
              </dd>
            </div>
          </dl>

          <div className="space-y-2">
            <Button
              className="w-full"
              disabled={!nextStatus[selected.status]}
              onClick={() => {
                const n = nextStatus[selected.status];
                if (n) markSoStatus(selected.id, n);
              }}
            >
              {selected.status === "Shipped"
                ? "Shipped"
                : `Advance to ${nextStatus[selected.status] ?? "—"}`}
            </Button>
            <Button variant="outline" className="w-full">
              View pick list
            </Button>
          </div>
        </aside>
      )}
    </div>
  );
}
