import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  Loader2,
  Printer,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StockBadge } from "@/components/status";
import { formatCurrency, cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import type { Part } from "@/data/mock";
import { getOrCreateConnectionId } from "@/lib/connections";
import { fbAdjustQty, fbSyncParts } from "@/lib/fishbowl/actions";

type Tab = "General" | "Locations" | "Tracking" | "Costing" | "History";

export function InventoryModule() {
  const parts = useAppStore((s) => s.parts);
  const setParts = useAppStore((s) => s.setParts);
  const selectedPartId = useAppStore((s) => s.selectedPartId);
  const setSelectedPartId = useAppStore((s) => s.setSelectedPartId);
  const updatePartQty = useAppStore((s) => s.updatePartQty);
  const filterLowStock = useAppStore((s) => s.filterLowStock);
  const setFilterLowStock = useAppStore((s) => s.setFilterLowStock);
  const highlightPartIds = useAppStore((s) => s.highlightPartIds);
  const dataSource = useAppStore((s) => s.dataSource);
  const fishbowl = useAppStore((s) => s.fishbowl);
  const [q, setQ] = useState("");
  const [sortKey, setSortKey] = useState<keyof Part>("partNumber");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [tab, setTab] = useState<Tab>("General");
  const [adjustQty, setAdjustQty] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const selected = parts.find((p) => p.id === selectedPartId) ?? null;

  const filtered = useMemo(() => {
    let list = parts;
    if (filterLowStock) {
      list = list.filter((p) => p.status === "low" || p.status === "critical");
    }
    if (q.trim()) {
      const qq = q.toLowerCase();
      list = list.filter(
        (p) =>
          p.partNumber.toLowerCase().includes(qq) ||
          p.description.toLowerCase().includes(qq) ||
          p.location.toLowerCase().includes(qq),
      );
    }
    list = [...list].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      return sortDir === "asc"
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return list;
  }, [parts, q, sortKey, sortDir, filterLowStock]);

  const toggleSort = (key: keyof Part) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const applyAdjust = async () => {
    if (!selected) return;
    const n = Number(adjustQty);
    if (!Number.isFinite(n) || n < 0) return;
    setSaveMsg(null);

    if (dataSource === "fishbowl" && fishbowl.connected) {
      setSaving(true);
      const res = await fbAdjustQty({
        data: {
          connectionId: getOrCreateConnectionId(),
          partId: selected.id,
          quantity: Math.floor(n),
          mode: "cycle",
        },
      });
      if (!res.ok) {
        setSaving(false);
        setSaveMsg(res.error);
        return;
      }
      updatePartQty(selected.id, Math.floor(n));
      const sync = await fbSyncParts({
        data: { connectionId: getOrCreateConnectionId() },
      });
      setSaving(false);
      if (sync.ok) setParts(sync.parts);
      setAdjustQty("");
      setSaveMsg("Written to Fishbowl and resynced.");
      return;
    }

    updatePartQty(selected.id, Math.floor(n));
    setAdjustQty("");
    setSaveMsg("Updated demo data (not connected to Fishbowl).");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col rounded-xl border border-border bg-bg-elevated shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search parts…"
              className="h-10 pl-9"
            />
          </div>
          <Button
            size="sm"
            variant={filterLowStock ? "default" : "outline"}
            onClick={() => setFilterLowStock(!filterLowStock)}
          >
            Low stock only
          </Button>
          {dataSource === "fishbowl" ? (
            <Badge variant="success">Live Fishbowl</Badge>
          ) : (
            <Badge variant="muted">Demo</Badge>
          )}
          <span className="text-xs text-fg-muted tabular">
            {filtered.length} parts
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 bg-bg-subtle text-xs text-fg-muted">
              <tr>
                {(
                  [
                    ["partNumber", "Part #"],
                    ["description", "Description"],
                    ["onHand", "On hand"],
                    ["available", "Available"],
                    ["allocated", "Allocated"],
                    ["location", "Location"],
                    ["reorderPoint", "ROP"],
                    ["status", "Status"],
                  ] as [keyof Part, string][]
                ).map(([key, label]) => (
                  <th key={key} className="px-3 py-2 font-medium">
                    <button
                      type="button"
                      className="hover:text-fg"
                      onClick={() => toggleSort(key)}
                    >
                      {label}
                      {sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const active = selectedPartId === p.id;
                const hi = highlightPartIds.includes(p.id);
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPartId(p.id)}
                    className={cn(
                      "cursor-pointer border-t border-border transition-colors",
                      active && "bg-primary-muted/60",
                      hi && !active && "bg-warning-bg/50",
                      !active && !hi && "hover:bg-bg-subtle/80",
                    )}
                  >
                    <td className="px-3 py-2.5 font-mono text-xs font-medium">
                      {p.partNumber}
                    </td>
                    <td className="max-w-[200px] truncate px-3 py-2.5">
                      {p.description}
                    </td>
                    <td className="px-3 py-2.5 tabular">{p.onHand}</td>
                    <td className="px-3 py-2.5 tabular">{p.available}</td>
                    <td className="px-3 py-2.5 tabular text-fg-muted">
                      {p.allocated}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      <div>{p.location}</div>
                      <div className="text-fg-subtle">{p.locationGroup}</div>
                    </td>
                    <td className="px-3 py-2.5 tabular">{p.reorderPoint}</td>
                    <td className="px-3 py-2.5">
                      <StockBadge status={p.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-10 text-center text-sm text-fg-muted">
              No parts match your filters.
              {dataSource === "fishbowl" &&
                " Try resyncing from Connections."}
            </div>
          )}
        </div>
      </div>

      {selected && (
        <aside className="flex w-full shrink-0 flex-col rounded-xl border border-border bg-bg-elevated shadow-sm lg:w-[360px]">
          <div className="flex items-start justify-between gap-2 border-b border-border p-4">
            <div className="min-w-0">
              <div className="font-mono text-xs text-fg-muted">
                {selected.partNumber}
              </div>
              <h2 className="text-base font-semibold leading-snug">
                {selected.description}
              </h2>
              <div className="mt-1">
                <StockBadge status={selected.status} />
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setSelectedPartId(null)}
              aria-label="Close detail"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex gap-1 overflow-x-auto border-b border-border px-2">
            {(
              ["General", "Locations", "Tracking", "Costing", "History"] as Tab[]
            ).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn(
                  "h-10 shrink-0 border-b-2 px-2.5 text-xs font-medium",
                  tab === t
                    ? "border-primary text-primary"
                    : "border-transparent text-fg-muted hover:text-fg",
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {tab === "General" && (
              <>
                <Row label="On hand" value={String(selected.onHand)} />
                <Row label="Available" value={String(selected.available)} />
                <Row label="Allocated" value={String(selected.allocated)} />
                <Row label="Reorder point" value={String(selected.reorderPoint)} />
                <Row label="UOM" value={selected.uom} />
                <Row label="ABC" value={selected.abc} />
                <div className="rounded-lg border border-border bg-bg p-3">
                  <div className="mb-2 text-xs font-medium text-fg-muted">
                    {dataSource === "fishbowl"
                      ? "Cycle count → write to Fishbowl"
                      : "Adjust quantity (demo)"}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min={0}
                      value={adjustQty}
                      onChange={(e) => setAdjustQty(e.target.value)}
                      placeholder={String(selected.onHand)}
                      className="h-9"
                    />
                    <Button size="sm" onClick={applyAdjust} disabled={saving}>
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Apply"
                      )}
                    </Button>
                  </div>
                  {saveMsg && (
                    <p className="mt-2 text-xs text-fg-muted">{saveMsg}</p>
                  )}
                </div>
              </>
            )}
            {tab === "Locations" && (
              <>
                <Row label="Location group" value={selected.locationGroup} />
                <Row label="Bin" value={selected.location} />
                <Row label="Quantity here" value={String(selected.onHand)} />
              </>
            )}
            {tab === "Tracking" && (
              <>
                <Row label="Lot" value={selected.lot ?? "—"} />
                <Row
                  label="Serial tracking"
                  value={selected.serial ? "Yes" : "No"}
                />
                <Row label="Expiration" value={selected.expiration ?? "—"} />
              </>
            )}
            {tab === "Costing" && (
              <>
                <Row
                  label="Unit cost"
                  value={formatCurrency(selected.unitCost)}
                />
                <Row
                  label="Total value"
                  value={formatCurrency(selected.unitCost * selected.onHand)}
                />
                <Row label="Method" value="Average" />
              </>
            )}
            {tab === "History" && (
              <ul className="space-y-2 text-xs text-fg-muted">
                <li>
                  {dataSource === "fishbowl"
                    ? "History comes from Fishbowl transaction modules when extended."
                    : "2026-08-06 · Cycle count +2 · Main WH"}
                </li>
                {dataSource !== "fishbowl" && (
                  <>
                    <li>2026-08-04 · SO pick −6 · SHIP-01</li>
                    <li>2026-08-01 · PO receive +50 · RCV-01</li>
                  </>
                )}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-border p-3">
            <Button size="sm" variant="outline">
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Move
            </Button>
            <Button size="sm" variant="outline">
              <Printer className="h-3.5 w-3.5" />
              Label
            </Button>
            <Button size="sm" variant="outline">
              Cycle count
            </Button>
            <Button size="sm" variant="outline" className="text-danger">
              <Trash2 className="h-3.5 w-3.5" />
              Scrap
            </Button>
          </div>
        </aside>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/70 py-2">
      <span className="text-fg-muted">{label}</span>
      <span className="font-medium tabular text-fg">{value}</span>
    </div>
  );
}
