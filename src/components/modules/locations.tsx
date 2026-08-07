import { useState } from "react";
import { ChevronDown, ChevronRight, MapPin, Warehouse } from "lucide-react";
import { locationTree, type LocationNode } from "@/data/mock";
import { formatNumber, cn } from "@/lib/utils";

export function LocationsModule() {
  const [open, setOpen] = useState<Record<string, boolean>>({
    "wh-main": true,
    "z-a": true,
  });
  const [selected, setSelected] = useState<LocationNode | null>(
    locationTree[0],
  );

  const toggle = (id: string) =>
    setOpen((o) => ({ ...o, [id]: !o[id] }));

  const renderNode = (node: LocationNode, depth = 0) => {
    const hasKids = !!node.children?.length;
    const isOpen = open[node.id];
    return (
      <div key={node.id}>
        <button
          type="button"
          onClick={() => {
            setSelected(node);
            if (hasKids) toggle(node.id);
          }}
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm transition-colors",
            selected?.id === node.id
              ? "bg-primary-muted text-fg"
              : "hover:bg-bg-subtle",
          )}
          style={{ paddingLeft: 8 + depth * 14 }}
        >
          {hasKids ? (
            isOpen ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-fg-muted" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-fg-muted" />
            )
          ) : (
            <MapPin className="h-4 w-4 shrink-0 text-fg-muted" />
          )}
          {node.type === "warehouse" && (
            <Warehouse className="h-4 w-4 shrink-0 text-primary" />
          )}
          <span className="min-w-0 flex-1 truncate font-medium">{node.name}</span>
          <span className="text-xs tabular text-fg-muted">
            {formatNumber(node.qty)}
          </span>
        </button>
        {hasKids && isOpen && (
          <div>{node.children!.map((c) => renderNode(c, depth + 1))}</div>
        )}
      </div>
    );
  };

  return (
    <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[320px_1fr]">
      <div className="overflow-auto rounded-xl border border-border bg-bg-elevated p-2 shadow-sm">
        <div className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
          Hierarchy
        </div>
        {locationTree.map((n) => renderNode(n))}
      </div>

      <div className="rounded-xl border border-border bg-bg-elevated p-5 shadow-sm">
        {selected ? (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-fg-muted">
                {selected.type}
              </div>
              <h2 className="text-xl font-semibold tracking-tight">
                {selected.name}
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label="On-hand units" value={formatNumber(selected.qty)} />
              <Stat label="Distinct SKUs" value={String(selected.skus)} />
              <Stat
                label="Child nodes"
                value={String(selected.children?.length ?? 0)}
              />
            </div>
            {selected.children && selected.children.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-semibold">Children</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {selected.children.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelected(c);
                        setOpen((o) => ({ ...o, [c.id]: true }));
                      }}
                      className="rounded-lg border border-border bg-bg p-3 text-left hover:border-primary/40"
                    >
                      <div className="text-sm font-medium">{c.name}</div>
                      <div className="mt-1 text-xs text-fg-muted">
                        {formatNumber(c.qty)} units · {c.skus} SKUs
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-fg-muted">Select a location</p>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-bg p-3">
      <div className="text-[11px] font-medium text-fg-muted">{label}</div>
      <div className="mt-1 text-lg font-semibold tabular">{value}</div>
    </div>
  );
}
