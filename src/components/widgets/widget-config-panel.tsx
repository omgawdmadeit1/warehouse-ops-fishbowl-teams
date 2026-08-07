import { useMemo, useRef, type ReactNode } from "react";
import { Copy, Download, Pin, RotateCcw, Settings2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  WIDGET_BY_ID,
  type WidgetAccent,
  type WidgetConfig,
  type WidgetDensity,
  type WidgetSortBy,
  type WidgetStatusFilter,
} from "@/lib/widgets/catalog";
import { useWidgetLayoutStore } from "@/store/widget-layout-store";
import { getWidgetExceptions } from "@/lib/widgets/exceptions";
import { WidgetExceptionPaths } from "./widget-exceptions";

const DENSITIES: { id: WidgetDensity; label: string; hint: string }[] = [
  { id: "comfortable", label: "Comfortable", hint: "Larger rows" },
  { id: "compact", label: "Compact", hint: "More density" },
];

const SORTS: { id: WidgetSortBy; label: string }[] = [
  { id: "default", label: "Default" },
  { id: "priority", label: "Priority" },
  { id: "due", label: "Due date" },
  { id: "value", label: "Value" },
  { id: "status", label: "Status" },
  { id: "name", label: "Name" },
];

const FILTERS: { id: WidgetStatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "blocked", label: "Blocked / short" },
  { id: "rush", label: "Rush / high" },
  { id: "critical", label: "Critical stock" },
  { id: "open", label: "Open work" },
  { id: "issued", label: "Issued" },
  { id: "packed", label: "Packed" },
];

const ACCENTS: { id: WidgetAccent; label: string; swatch: string }[] = [
  { id: "none", label: "None", swatch: "bg-bg-subtle" },
  { id: "primary", label: "Teal", swatch: "bg-primary" },
  { id: "danger", label: "Red", swatch: "bg-danger" },
  { id: "warning", label: "Amber", swatch: "bg-warning" },
  { id: "success", label: "Green", swatch: "bg-success" },
  { id: "teams", label: "Teams", swatch: "bg-teams" },
];

export function WidgetConfigPanel() {
  const configOpenId = useWidgetLayoutStore((s) => s.configOpenId);
  const setConfigOpenId = useWidgetLayoutStore((s) => s.setConfigOpenId);
  const layout = useWidgetLayoutStore((s) => s.layout);
  const updateConfig = useWidgetLayoutStore((s) => s.updateConfig);
  const setSize = useWidgetLayoutStore((s) => s.setSize);
  const duplicateWidget = useWidgetLayoutStore((s) => s.duplicateWidget);
  const removeWidget = useWidgetLayoutStore((s) => s.removeWidget);

  const placed = useMemo(
    () => layout.find((w) => w.instanceId === configOpenId) ?? null,
    [layout, configOpenId],
  );

  if (!configOpenId || !placed) return null;

  const def = WIDGET_BY_ID[placed.widgetId];
  if (!def) return null;
  const cfg = placed.config;
  const opts = def.configOptions;
  const Icon = def.icon;

  const patch = (p: Partial<WidgetConfig>) => updateConfig(placed.instanceId, p);

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-[55] bg-fg/15 backdrop-blur-[1px]"
        aria-label="Close widget settings"
        onClick={() => setConfigOpenId(null)}
      />
      <aside
        className="fixed inset-y-0 right-0 z-[60] flex w-full max-w-md flex-col border-l border-border bg-bg-elevated shadow-lg"
        role="dialog"
        aria-label={`Configure ${def.name}`}
      >
        <div className="flex items-start gap-3 border-b border-border px-4 py-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-muted text-primary">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Settings2 className="h-3.5 w-3.5 text-fg-subtle" />
              <h2 className="truncate text-sm font-semibold text-fg">Widget settings</h2>
            </div>
            <p className="truncate text-xs text-fg-muted">
              {def.name} · {def.fishbowlFn}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setConfigOpenId(null)}
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
          <Field label="Custom title" hint="Leave blank for default name">
            <Input
              value={cfg.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder={def.name}
              className="h-9"
              aria-label="Custom widget title"
            />
          </Field>

          <Field label="Size">
            <div className="flex flex-wrap gap-1.5">
              {def.sizes.map((s) => (
                <Chip
                  key={s}
                  active={placed.size === s}
                  onClick={() => setSize(placed.instanceId, s)}
                  label={s.toUpperCase()}
                />
              ))}
            </div>
          </Field>

          <Field label="Density">
            <div className="grid grid-cols-2 gap-2">
              {DENSITIES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => patch({ density: d.id })}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-left transition-colors",
                    cfg.density === d.id
                      ? "border-primary bg-primary-muted text-fg"
                      : "border-border bg-bg hover:border-border-strong",
                  )}
                >
                  <div className="text-xs font-semibold">{d.label}</div>
                  <div className="text-[10px] text-fg-muted">{d.hint}</div>
                </button>
              ))}
            </div>
          </Field>

          {opts.rows && (
            <Field label="Row limit" hint={`Show up to ${cfg.rowLimit} rows in lists`}>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={3}
                  max={15}
                  step={1}
                  value={cfg.rowLimit}
                  onChange={(e) => patch({ rowLimit: Number(e.target.value) })}
                  className="h-2 w-full accent-[var(--color-primary)]"
                  aria-label="Row limit"
                />
                <span className="w-8 text-center text-sm font-semibold tabular text-fg">
                  {cfg.rowLimit}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {[3, 5, 6, 8, 10, 15].map((n) => (
                  <Chip
                    key={n}
                    active={cfg.rowLimit === n}
                    onClick={() => patch({ rowLimit: n })}
                    label={String(n)}
                  />
                ))}
              </div>
            </Field>
          )}

          {opts.sort && (
            <Field label="Sort">
              <div className="flex flex-wrap gap-1.5">
                {SORTS.map((s) => (
                  <Chip
                    key={s.id}
                    active={cfg.sortBy === s.id}
                    onClick={() => patch({ sortBy: s.id })}
                    label={s.label}
                  />
                ))}
              </div>
              <div className="mt-2 flex gap-1.5">
                <Chip
                  active={cfg.sortDir === "asc"}
                  onClick={() => patch({ sortDir: "asc" })}
                  label="Ascending"
                />
                <Chip
                  active={cfg.sortDir === "desc"}
                  onClick={() => patch({ sortDir: "desc" })}
                  label="Descending"
                />
              </div>
            </Field>
          )}

          {opts.filter && (
            <Field label="Status filter" hint="Narrow list content">
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <Chip
                    key={f.id}
                    active={cfg.statusFilter === f.id}
                    onClick={() => patch({ statusFilter: f.id })}
                    label={f.label}
                  />
                ))}
              </div>
            </Field>
          )}

          <Field label="Accent" hint="Left border highlight">
            <div className="flex flex-wrap gap-2">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => patch({ accent: a.id })}
                  title={a.label}
                  className={cn(
                    "flex h-9 items-center gap-2 rounded-lg border px-2.5 text-xs font-medium transition-colors",
                    cfg.accent === a.id
                      ? "border-primary bg-primary-muted"
                      : "border-border hover:bg-bg-subtle",
                  )}
                >
                  <span className={cn("h-3 w-3 rounded-full", a.swatch)} aria-hidden />
                  {a.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Behavior">
            <div className="space-y-2">
              <ToggleRow
                label="Pin to top"
                description="Keeps this widget at the start of your board"
                checked={cfg.pinned}
                onChange={(v) => patch({ pinned: v })}
                icon={<Pin className="h-3.5 w-3.5" />}
              />
              <ToggleRow
                label="Collapsed"
                description="Show header only until expanded"
                checked={cfg.collapsed}
                onChange={(v) => patch({ collapsed: v })}
              />
              <ToggleRow
                label="Show Fishbowl subtitle"
                description="Module name under the title"
                checked={cfg.showMeta}
                onChange={(v) => patch({ showMeta: v })}
              />
              <ToggleRow
                label="Exception paths coach"
                description="Missing data, wrong input, approval, outage, and what to do next"
                checked={cfg.showExceptions !== false}
                onChange={(v) => patch({ showExceptions: v })}
              />
            </div>
          </Field>

          <div className="rounded-lg border border-warning/25 bg-warning-bg/30 p-3">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-warning">
              Exception coach
            </div>
            <p className="mb-2 text-xs leading-snug text-fg-muted">
              {getWidgetExceptions(placed.widgetId).coaching}
            </p>
            <WidgetExceptionPaths widgetId={placed.widgetId} density="compact" defaultOpen />
          </div>

          <div className="rounded-lg border border-border bg-bg-subtle/50 p-3">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
              Instance
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] text-fg-muted">
              <Badge variant="muted">{placed.widgetId}</Badge>
              <Badge variant="muted">{placed.size}</Badge>
              {cfg.pinned && <Badge variant="default">Pinned</Badge>}
              {cfg.collapsed && <Badge variant="muted">Collapsed</Badge>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border p-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              duplicateWidget(placed.instanceId);
              toast.success("Widget duplicated — tweak filters independently");
            }}
          >
            <Copy className="h-3.5 w-3.5" />
            Duplicate
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              patch({
                title: "",
                density: "comfortable",
                rowLimit: 6,
                sortBy: "default",
                sortDir: "desc",
                statusFilter: "all",
                collapsed: false,
                pinned: false,
                showMeta: true,
                accent: "none",
                showExceptions: true,
              });
              toast.message("Settings reset for this widget");
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <Button
            size="sm"
            variant="danger"
            className="ml-auto"
            onClick={() => {
              removeWidget(placed.instanceId);
              toast.message("Widget removed");
            }}
          >
            Remove
          </Button>
        </div>
      </aside>
    </>
  );
}

/** Board-level layout import / export controls */
export function BoardLayoutTools() {
  const exportLayoutJson = useWidgetLayoutStore((s) => s.exportLayoutJson);
  const importLayoutJson = useWidgetLayoutStore((s) => s.importLayoutJson);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          const json = exportLayoutJson();
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `warehouse-ops-board-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          toast.success("Board layout exported");
        }}
        title="Export layout JSON"
      >
        <Download className="h-3.5 w-3.5" />
        Export
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => fileRef.current?.click()}
        title="Import layout JSON"
      >
        <Upload className="h-3.5 w-3.5" />
        Import
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            const text = await file.text();
            const result = importLayoutJson(text);
            if (result.ok) toast.success(result.message);
            else toast.error(result.message);
          } catch {
            toast.error("Could not read file");
          }
        }}
      />
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-xs font-semibold text-fg">{label}</div>
      {hint && <p className="mb-1.5 text-[11px] text-fg-muted">{hint}</p>}
      {children}
    </div>
  );
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
        active
          ? "bg-primary text-primary-fg"
          : "bg-bg-subtle text-fg-muted hover:bg-border/60 hover:text-fg",
      )}
    >
      {label}
    </button>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  icon,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
        checked
          ? "border-primary/40 bg-primary-muted/50"
          : "border-border bg-bg hover:bg-bg-subtle",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-fg">
          {icon}
          {label}
        </div>
        <div className="text-[11px] text-fg-muted">{description}</div>
      </div>
      <span
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-border-strong",
        )}
        aria-hidden
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-bg-elevated shadow transition-transform",
            checked ? "left-4" : "left-0.5",
          )}
        />
      </span>
    </button>
  );
}
