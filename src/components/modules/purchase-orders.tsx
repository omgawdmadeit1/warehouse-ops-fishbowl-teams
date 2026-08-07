import { useState } from "react";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge } from "@/components/status";
import { formatCurrency, cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

export function PurchaseOrdersModule() {
  const purchaseOrders = useAppStore((s) => s.purchaseOrders);
  const receivePo = useAppStore((s) => s.receivePo);
  const [selectedId, setSelectedId] = useState(purchaseOrders[0]?.id ?? null);
  const selected = purchaseOrders.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
      <div className="min-w-0 flex-1 overflow-auto rounded-xl border border-border bg-bg-elevated shadow-sm">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="sticky top-0 bg-bg-subtle text-xs text-fg-muted">
            <tr>
              <th className="px-3 py-2 font-medium">PO #</th>
              <th className="px-3 py-2 font-medium">Vendor</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Expected</th>
              <th className="px-3 py-2 font-medium">Lines</th>
              <th className="px-3 py-2 font-medium">Value</th>
              <th className="px-3 py-2 font-medium">Received</th>
            </tr>
          </thead>
          <tbody>
            {purchaseOrders.map((p) => (
              <tr
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={cn(
                  "cursor-pointer border-t border-border",
                  selectedId === p.id
                    ? "bg-primary-muted/50"
                    : "hover:bg-bg-subtle/80",
                )}
              >
                <td className="px-3 py-2.5 font-mono text-xs font-semibold">
                  {p.number}
                </td>
                <td className="px-3 py-2.5">{p.vendor}</td>
                <td className="px-3 py-2.5">
                  <OrderStatusBadge status={p.status} />
                </td>
                <td className="px-3 py-2.5 text-xs tabular">{p.expectedDate}</td>
                <td className="px-3 py-2.5 tabular">{p.lines}</td>
                <td className="px-3 py-2.5 tabular">
                  {formatCurrency(p.value)}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-bg-subtle">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${p.receivedPct}%` }}
                      />
                    </div>
                    <span className="text-xs tabular text-fg-muted">
                      {p.receivedPct}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <aside className="w-full shrink-0 space-y-4 rounded-xl border border-border bg-bg-elevated p-4 shadow-sm lg:w-[320px]">
          <div>
            <div className="font-mono text-xs text-fg-muted">
              {selected.number}
            </div>
            <h2 className="text-lg font-semibold">{selected.vendor}</h2>
            <div className="mt-2">
              <OrderStatusBadge status={selected.status} />
            </div>
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-fg-muted">Expected</dt>
              <dd className="font-medium tabular">{selected.expectedDate}</dd>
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
              <dt className="text-fg-muted">Received</dt>
              <dd className="font-medium tabular">{selected.receivedPct}%</dd>
            </div>
          </dl>
          <div className="space-y-2">
            <Button
              className="w-full"
              disabled={selected.receivedPct >= 100}
              onClick={() =>
                receivePo(
                  selected.id,
                  selected.receivedPct >= 50 ? 100 : selected.receivedPct + 50,
                )
              }
            >
              {selected.receivedPct >= 100
                ? "Fully received"
                : selected.receivedPct > 0
                  ? "Receive remaining"
                  : "Receive into stock"}
            </Button>
            <p className="text-xs text-fg-muted">
              Receiving posts stock into the Receiving dock locations (RCV-01 /
              RCV-02) in this demo.
            </p>
          </div>
        </aside>
      )}
    </div>
  );
}
