import { useEffect, useState, type DragEvent } from "react";
import {
  Cable,
  ChevronDown,
  ChevronRight,
  GripVertical,
  LayoutDashboard,
  Pencil,
  Pin,
  RotateCcw,
  Settings2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ACCENT_RING,
  WIDGET_BY_ID,
  type PlacedWidget,
  type WidgetSize,
} from "@/lib/widgets/catalog";
import { useWidgetLayoutStore } from "@/store/widget-layout-store";
import { useAppStore } from "@/store/app-store";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { DEMO_AS_OF_LABEL } from "@/data/mock";
import { cn } from "@/lib/utils";
import { WidgetBody } from "./widget-bodies";
import { WidgetCatalogPanel, WidgetMenuButton } from "./widget-menu";
import {
  BoardLayoutTools,
  WidgetConfigPanel,
} from "./widget-config-panel";

/** Keep class strings static so Tailwind v4 picks them up. */
const SIZE_SPAN: Record<WidgetSize, string> = {
  sm: "col-span-1",
  md: "col-span-1",
  lg: "col-span-1 md:col-span-2",
  full: "col-span-1 md:col-span-2 xl:col-span-3",
};

export function WidgetBoard() {
  const { user } = useCurrentUserState();
  const hydrateForUser = useWidgetLayoutStore((s) => s.hydrateForUser);
  const layout = useWidgetLayoutStore((s) => s.layout);
  const editMode = useWidgetLayoutStore((s) => s.editMode);
  const setEditMode = useWidgetLayoutStore((s) => s.setEditMode);
  const reorder = useWidgetLayoutStore((s) => s.reorder);
  const removeWidget = useWidgetLayoutStore((s) => s.removeWidget);
  const setSize = useWidgetLayoutStore((s) => s.setSize);
  const resetLayout = useWidgetLayoutStore((s) => s.resetLayout);
  const setMenuOpen = useWidgetLayoutStore((s) => s.setMenuOpen);
  const setConfigOpenId = useWidgetLayoutStore((s) => s.setConfigOpenId);

  const dataSource = useAppStore((s) => s.dataSource);
  const fishbowl = useAppStore((s) => s.fishbowl);
  const teamsAuth = useAppStore((s) => s.teamsAuth);
  const setModule = useAppStore((s) => s.setModule);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const userId = user?.id ?? "anonymous";
  const displayName =
    user?.displayName?.split(" ")[0] ??
    fishbowl.userFullName?.split(" ")[0] ??
    "Operator";

  useEffect(() => {
    hydrateForUser(userId);
  }, [userId, hydrateForUser]);

  const onDrop = (toIndex: number) => {
    if (dragIndex === null || dragIndex === toIndex) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }
    reorder(dragIndex, toIndex);
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-fg">
              {displayName}'s board
            </h2>
            {dataSource === "fishbowl" ? (
              <Badge variant="success">
                Fishbowl: {fishbowl.userFullName}
              </Badge>
            ) : (
              <Badge variant="muted">Demo · {DEMO_AS_OF_LABEL}</Badge>
            )}
            {teamsAuth.connected && (
              <Badge variant="teams">Teams: {teamsAuth.displayName}</Badge>
            )}
          </div>
          <p className="text-xs text-fg-muted">
            Customize widgets — size, filters, density, pin, export your layout
          </p>
        </div>

        <WidgetMenuButton />

        <Button
          size="sm"
          variant={editMode ? "default" : "outline"}
          onClick={() => setEditMode(!editMode)}
        >
          <Pencil className="h-4 w-4" />
          {editMode ? "Done" : "Arrange"}
        </Button>

        {editMode && (
          <>
            <BoardLayoutTools />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                resetLayout();
                toast.message("Board reset to default");
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </>
        )}

        <Button
          size="sm"
          variant="outline"
          onClick={() => setModule("connections")}
          className="hidden sm:inline-flex"
        >
          <Cable className="h-4 w-4" />
          Connections
        </Button>
      </div>

      {editMode && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary-muted/50 px-3 py-2 text-xs text-fg">
          <GripVertical className="h-4 w-4 shrink-0 text-primary" />
          <span>
            Drag to reorder · size chips ·{" "}
            <Settings2 className="inline h-3 w-3" /> settings for filters,
            density, pin · open{" "}
            <button
              type="button"
              className="font-semibold text-primary underline-offset-2 hover:underline"
              onClick={() => setMenuOpen(true)}
            >
              Widgets
            </button>{" "}
            to add Fishbowl functions
          </span>
        </div>
      )}

      {layout.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-bg-elevated px-6 py-16 text-center">
          <LayoutDashboard className="h-10 w-10 text-fg-subtle" />
          <div>
            <div className="text-sm font-semibold text-fg">Empty board</div>
            <p className="mt-1 max-w-sm text-xs text-fg-muted">
              Add Fishbowl functions from the Widgets menu — picks, receiving,
              inventory, manufacturing, reports, and more.
            </p>
          </div>
          <Button size="sm" onClick={() => setMenuOpen(true)}>
            Open widget catalog
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {layout.map((placed, index) => (
            <WidgetCard
              key={placed.instanceId}
              placed={placed}
              index={index}
              editMode={editMode}
              isDragging={dragIndex === index}
              isOver={overIndex === index && dragIndex !== index}
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => {
                e.preventDefault();
                setOverIndex(index);
              }}
              onDrop={() => onDrop(index)}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              onRemove={() => {
                removeWidget(placed.instanceId);
                toast.message("Widget removed");
              }}
              onSize={(size) => setSize(placed.instanceId, size)}
              onOpenConfig={() => setConfigOpenId(placed.instanceId)}
            />
          ))}
        </div>
      )}

      <WidgetCatalogPanel />
      <WidgetConfigPanel />
    </div>
  );
}

function WidgetCard({
  placed,
  index,
  editMode,
  isDragging,
  isOver,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onRemove,
  onSize,
  onOpenConfig,
}: {
  placed: PlacedWidget;
  index: number;
  editMode: boolean;
  isDragging: boolean;
  isOver: boolean;
  onDragStart: () => void;
  onDragOver: (e: DragEvent) => void;
  onDrop: () => void;
  onDragEnd: () => void;
  onRemove: () => void;
  onSize: (s: WidgetSize) => void;
  onOpenConfig: () => void;
}) {
  const def = WIDGET_BY_ID[placed.widgetId];
  const updateConfig = useWidgetLayoutStore((s) => s.updateConfig);
  if (!def) return null;
  const Icon = def.icon;
  const cfg = placed.config;
  const title = cfg.title.trim() || def.name;
  const collapsed = cfg.collapsed;

  return (
    <section
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-xl border bg-bg-elevated shadow-sm transition-shadow",
        SIZE_SPAN[placed.size],
        ACCENT_RING[cfg.accent],
        isDragging && "opacity-60 ring-2 ring-primary/40",
        isOver && "ring-2 ring-primary",
        editMode ? "border-primary/25" : "border-border",
      )}
      onDragOver={editMode ? onDragOver : undefined}
      onDrop={editMode ? onDrop : undefined}
      data-widget-index={index}
      data-widget-id={placed.widgetId}
    >
      <header className="flex items-center gap-2 border-b border-border bg-bg-subtle/50 px-3 py-2">
        {editMode && (
          <button
            type="button"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(index));
              onDragStart();
            }}
            onDragEnd={onDragEnd}
            className="flex h-8 w-8 shrink-0 cursor-grab items-center justify-center rounded-md text-fg-muted hover:bg-bg-elevated hover:text-fg active:cursor-grabbing"
            aria-label={`Drag ${title}`}
            title="Drag to reorder"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() =>
            updateConfig(placed.instanceId, { collapsed: !collapsed })
          }
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-bg-elevated hover:text-fg"
          aria-label={collapsed ? "Expand widget" : "Collapse widget"}
          title={collapsed ? "Expand" : "Collapse"}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-muted text-primary">
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 truncate text-sm font-semibold text-fg">
            {cfg.pinned && (
              <Pin
                className="h-3 w-3 shrink-0 text-primary"
                aria-label="Pinned"
              />
            )}
            <span className="truncate">{title}</span>
          </div>
          {cfg.showMeta && (
            <div className="truncate text-[10px] text-fg-subtle">
              {def.fishbowlFn}
              {cfg.statusFilter !== "all" ? ` · ${cfg.statusFilter}` : ""}
              {cfg.sortBy !== "default" ? ` · sort ${cfg.sortBy}` : ""}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {editMode &&
            def.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSize(s)}
                className={cn(
                  "rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                  placed.size === s
                    ? "bg-primary text-primary-fg"
                    : "text-fg-muted hover:bg-bg-elevated",
                )}
                title={`Size: ${s}`}
              >
                {s}
              </button>
            ))}
          <button
            type="button"
            onClick={onOpenConfig}
            className="flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-bg-elevated hover:text-fg"
            aria-label={`Configure ${title}`}
            title="Advanced settings"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>
          {editMode && (
            <button
              type="button"
              onClick={onRemove}
              className="flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-danger-bg hover:text-danger"
              aria-label={`Remove ${title}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>
      {!collapsed && (
        <div
          className={cn(
            "min-h-0 flex-1",
            cfg.density === "compact" ? "p-2" : "p-3",
          )}
        >
          <WidgetBody widgetId={placed.widgetId} config={cfg} />
        </div>
      )}
    </section>
  );
}
