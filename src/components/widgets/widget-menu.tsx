import { useMemo, useState } from "react";
import {
  Check,
  LayoutTemplate,
  Plus,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  LAYOUT_PRESETS,
  WIDGET_CATALOG,
  WIDGET_CATEGORIES,
  type WidgetCategory,
  type WidgetId,
} from "@/lib/widgets/catalog";
import { useWidgetLayoutStore } from "@/store/widget-layout-store";
import { toast } from "sonner";

export function WidgetMenuButton() {
  const menuOpen = useWidgetLayoutStore((s) => s.menuOpen);
  const toggleMenu = useWidgetLayoutStore((s) => s.toggleMenu);

  return (
    <Button
      size="sm"
      onClick={toggleMenu}
      aria-expanded={menuOpen}
      aria-controls="widget-catalog-panel"
    >
      <Plus className="h-4 w-4" />
      Widgets
    </Button>
  );
}

export function WidgetCatalogPanel() {
  const menuOpen = useWidgetLayoutStore((s) => s.menuOpen);
  const setMenuOpen = useWidgetLayoutStore((s) => s.setMenuOpen);
  const addWidget = useWidgetLayoutStore((s) => s.addWidget);
  const isOnBoard = useWidgetLayoutStore((s) => s.isOnBoard);
  const applyPreset = useWidgetLayoutStore((s) => s.applyPreset);
  const layout = useWidgetLayoutStore((s) => s.layout);
  const resetLayout = useWidgetLayoutStore((s) => s.resetLayout);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<WidgetCategory | "All">("All");
  const [tab, setTab] = useState<"catalog" | "presets">("catalog");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WIDGET_CATALOG.filter((w) => {
      if (category !== "All" && w.category !== category) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        w.fishbowlFn.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const w of layout) {
      m.set(w.widgetId, (m.get(w.widgetId) ?? 0) + 1);
    }
    return m;
  }, [layout]);

  if (!menuOpen) return null;

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-fg/20 backdrop-blur-[1px]"
        aria-label="Close widget menu"
        onClick={() => setMenuOpen(false)}
      />
      <aside
        id="widget-catalog-panel"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-border bg-bg-elevated shadow-lg sm:max-w-xl"
        role="dialog"
        aria-label="Fishbowl function widgets"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-fg">
              Fishbowl widgets
            </h2>
            <p className="text-xs text-fg-muted">
              Every function as a widget — add to your board and arrange
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setMenuOpen(false)}
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex gap-1 border-b border-border px-3 pt-2">
          <button
            type="button"
            onClick={() => setTab("catalog")}
            className={cn(
              "rounded-t-md px-3 py-2 text-xs font-semibold transition-colors",
              tab === "catalog"
                ? "border-b-2 border-primary text-primary"
                : "text-fg-muted hover:text-fg",
            )}
          >
            Function catalog
          </button>
          <button
            type="button"
            onClick={() => setTab("presets")}
            className={cn(
              "rounded-t-md px-3 py-2 text-xs font-semibold transition-colors",
              tab === "presets"
                ? "border-b-2 border-primary text-primary"
                : "text-fg-muted hover:text-fg",
            )}
          >
            Role presets
          </button>
        </div>

        {tab === "catalog" ? (
          <>
            <div className="space-y-2 border-b border-border px-4 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search functions (pick, receive, BOM…)"
                  className="h-9 pl-9"
                  aria-label="Search widgets"
                />
              </div>
              <div className="flex gap-1 overflow-x-auto pb-0.5">
                <FilterChip
                  active={category === "All"}
                  onClick={() => setCategory("All")}
                  label="All"
                />
                {WIDGET_CATEGORIES.map((c) => (
                  <FilterChip
                    key={c}
                    active={category === c}
                    onClick={() => setCategory(c)}
                    label={c}
                  />
                ))}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-bg-subtle/95 backdrop-blur-sm">
                  <tr className="border-b border-border text-[10px] font-semibold uppercase tracking-wide text-fg-muted">
                    <th className="px-3 py-2 font-semibold">Function</th>
                    <th className="hidden px-2 py-2 font-semibold sm:table-cell">
                      Fishbowl
                    </th>
                    <th className="px-2 py-2 font-semibold">On board</th>
                    <th className="px-3 py-2 text-right font-semibold">Add</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-xs text-fg-muted"
                      >
                        No widgets match “{query}”
                      </td>
                    </tr>
                  )}
                  {filtered.map((w) => {
                    const Icon = w.icon;
                    const onBoard = isOnBoard(w.id);
                    const n = counts.get(w.id) ?? 0;
                    return (
                      <tr
                        key={w.id}
                        className="hover:bg-bg-subtle/60"
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex items-start gap-2.5">
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-muted text-primary">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium text-fg">{w.name}</div>
                              <div className="text-[11px] text-fg-muted line-clamp-2">
                                {w.description}
                              </div>
                              <div className="mt-0.5 text-[10px] font-medium text-fg-subtle sm:hidden">
                                {w.fishbowlFn}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="hidden px-2 py-2.5 align-middle sm:table-cell">
                          <div className="text-[11px] text-fg-muted">
                            {w.fishbowlFn}
                          </div>
                          <Badge variant="muted" className="mt-1">
                            {w.category}
                          </Badge>
                        </td>
                        <td className="px-2 py-2.5 align-middle">
                          {onBoard ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                              <Check className="h-3.5 w-3.5" />
                              {n > 1 ? `${n}×` : "Yes"}
                            </span>
                          ) : (
                            <span className="text-xs text-fg-subtle">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right align-middle">
                          <Button
                            size="sm"
                            variant={onBoard ? "outline" : "default"}
                            onClick={() => {
                              addWidget(w.id as WidgetId);
                              toast.success(`Added “${w.name}” to your board`);
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {onBoard ? "Add again" : "Add"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border px-4 py-2 text-[11px] text-fg-muted">
              {filtered.length} of {WIDGET_CATALOG.length} functions ·{" "}
              {layout.length} widgets on your board
            </div>
          </>
        ) : (
          <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
            <p className="text-xs text-fg-muted">
              Apply a role layout — replaces your current board arrangement
              (you can still add/remove widgets after).
            </p>
            {LAYOUT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  applyPreset(p.layout);
                  toast.success(`Applied “${p.name}” layout`);
                  setMenuOpen(false);
                }}
                className="flex w-full items-start gap-3 rounded-xl border border-border bg-bg p-3 text-left transition-colors hover:border-primary hover:bg-primary-muted/40"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-muted text-primary">
                  <LayoutTemplate className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-fg">{p.name}</div>
                  <div className="text-xs text-fg-muted">{p.description}</div>
                  <div className="mt-1 text-[11px] text-fg-subtle">
                    {p.layout.length} widgets
                  </div>
                </div>
              </button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => {
                resetLayout();
                toast.message("Board reset to default ops layout");
              }}
            >
              Reset to default ops board
            </Button>
          </div>
        )}
      </aside>
    </>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
        active
          ? "bg-primary text-primary-fg"
          : "bg-bg-subtle text-fg-muted hover:bg-border/60 hover:text-fg",
      )}
    >
      {label}
    </button>
  );
}
