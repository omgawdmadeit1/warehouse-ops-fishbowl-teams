import { create } from "zustand";
import {
  DEFAULT_LAYOUT,
  LAYOUT_EXPORT_VERSION,
  normalizeLayout,
  placeWidget,
  resolveConfig,
  type PlacedWidget,
  type WidgetConfig,
  type WidgetId,
  type WidgetSize,
  WIDGET_BY_ID,
  newInstanceId,
} from "@/lib/widgets/catalog";

const STORAGE_PREFIX = "warehouse-ops-widget-layout:v2:";

function storageKey(userId: string) {
  return `${STORAGE_PREFIX}${userId || "anonymous"}`;
}

function loadLayout(userId: string): PlacedWidget[] {
  if (typeof window === "undefined") return structuredClone(DEFAULT_LAYOUT);
  try {
    // v2 first, then migrate v1
    const raw =
      localStorage.getItem(storageKey(userId)) ??
      localStorage.getItem(
        `warehouse-ops-widget-layout:v1:${userId || "anonymous"}`,
      );
    if (!raw) return structuredClone(DEFAULT_LAYOUT);
    const parsed = JSON.parse(raw) as unknown;
    // Support { version, widgets } export shape stored accidentally
    if (
      parsed &&
      typeof parsed === "object" &&
      Array.isArray((parsed as { widgets?: unknown }).widgets)
    ) {
      return normalizeLayout((parsed as { widgets: unknown[] }).widgets);
    }
    return normalizeLayout(parsed);
  } catch {
    return structuredClone(DEFAULT_LAYOUT);
  }
}

function saveLayout(userId: string, layout: PlacedWidget[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(layout));
  } catch {
    /* ignore quota */
  }
}

interface WidgetLayoutState {
  userId: string;
  layout: PlacedWidget[];
  editMode: boolean;
  menuOpen: boolean;
  /** Instance currently showing advanced config panel */
  configOpenId: string | null;
  hydrateForUser: (userId: string) => void;
  setEditMode: (v: boolean) => void;
  setMenuOpen: (v: boolean) => void;
  toggleMenu: () => void;
  setConfigOpenId: (id: string | null) => void;
  addWidget: (widgetId: WidgetId, size?: WidgetSize) => void;
  removeWidget: (instanceId: string) => void;
  reorder: (fromIndex: number, toIndex: number) => void;
  setSize: (instanceId: string, size: WidgetSize) => void;
  updateConfig: (
    instanceId: string,
    patch: Partial<WidgetConfig>,
  ) => void;
  duplicateWidget: (instanceId: string) => void;
  setLayout: (layout: PlacedWidget[]) => void;
  resetLayout: () => void;
  applyPreset: (layout: PlacedWidget[]) => void;
  isOnBoard: (widgetId: WidgetId) => boolean;
  exportLayoutJson: () => string;
  importLayoutJson: (json: string) => { ok: boolean; message: string };
}

export const useWidgetLayoutStore = create<WidgetLayoutState>((set, get) => ({
  userId: "anonymous",
  layout: structuredClone(DEFAULT_LAYOUT),
  editMode: false,
  menuOpen: false,
  configOpenId: null,

  hydrateForUser: (userId) => {
    const layout = loadLayout(userId);
    set({ userId, layout, configOpenId: null });
  },

  setEditMode: (editMode) => set({ editMode }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  toggleMenu: () => set((s) => ({ menuOpen: !s.menuOpen })),
  setConfigOpenId: (configOpenId) => set({ configOpenId }),

  addWidget: (widgetId, size) => {
    const def = WIDGET_BY_ID[widgetId];
    if (!def) return;
    const placed = placeWidget(widgetId, size);
    const layout = [...get().layout, placed];
    saveLayout(get().userId, layout);
    set({ layout, editMode: true, configOpenId: placed.instanceId });
  },

  removeWidget: (instanceId) => {
    const layout = get().layout.filter((w) => w.instanceId !== instanceId);
    saveLayout(get().userId, layout);
    set({
      layout,
      configOpenId:
        get().configOpenId === instanceId ? null : get().configOpenId,
    });
  },

  reorder: (fromIndex, toIndex) => {
    const layout = [...get().layout];
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= layout.length ||
      toIndex >= layout.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const [item] = layout.splice(fromIndex, 1);
    layout.splice(toIndex, 0, item);
    saveLayout(get().userId, layout);
    set({ layout });
  },

  setSize: (instanceId, size) => {
    const layout = get().layout.map((w) =>
      w.instanceId === instanceId ? { ...w, size } : w,
    );
    saveLayout(get().userId, layout);
    set({ layout });
  },

  updateConfig: (instanceId, patch) => {
    let layout = get().layout.map((w) => {
      if (w.instanceId !== instanceId) return w;
      return {
        ...w,
        config: resolveConfig({ ...w.config, ...patch }),
      };
    });
    // Pin moves to front; keep relative order of other pins
    if (patch.pinned === true) {
      const pinned = layout.filter(
        (w) => w.instanceId === instanceId || w.config.pinned,
      );
      const rest = layout.filter(
        (w) => w.instanceId !== instanceId && !w.config.pinned,
      );
      // Ensure this instance is first among pins if newly pinned
      const thisOne = pinned.find((w) => w.instanceId === instanceId)!;
      const otherPins = pinned.filter((w) => w.instanceId !== instanceId);
      layout = [thisOne, ...otherPins, ...rest];
    }
    saveLayout(get().userId, layout);
    set({ layout });
  },

  duplicateWidget: (instanceId) => {
    const src = get().layout.find((w) => w.instanceId === instanceId);
    if (!src) return;
    const copy: PlacedWidget = {
      instanceId: newInstanceId(),
      widgetId: src.widgetId,
      size: src.size,
      config: resolveConfig({
        ...src.config,
        title: src.config.title
          ? `${src.config.title} (copy)`
          : "",
        pinned: false,
      }),
    };
    const idx = get().layout.findIndex((w) => w.instanceId === instanceId);
    const layout = [...get().layout];
    layout.splice(idx + 1, 0, copy);
    saveLayout(get().userId, layout);
    set({ layout, editMode: true, configOpenId: copy.instanceId });
  },

  setLayout: (layout) => {
    const normalized = normalizeLayout(layout);
    saveLayout(get().userId, normalized);
    set({ layout: normalized });
  },

  resetLayout: () => {
    const layout = structuredClone(DEFAULT_LAYOUT);
    saveLayout(get().userId, layout);
    set({ layout, configOpenId: null });
  },

  applyPreset: (preset) => {
    const layout = normalizeLayout(
      structuredClone(preset).map((w) => ({
        ...w,
        instanceId: newInstanceId(),
      })),
    );
    saveLayout(get().userId, layout);
    set({ layout, editMode: true, configOpenId: null });
  },

  isOnBoard: (widgetId) => get().layout.some((w) => w.widgetId === widgetId),

  exportLayoutJson: () => {
    const payload = {
      version: LAYOUT_EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      userId: get().userId,
      widgets: get().layout,
    };
    return JSON.stringify(payload, null, 2);
  },

  importLayoutJson: (json) => {
    try {
      const parsed = JSON.parse(json) as unknown;
      let widgets: unknown = parsed;
      if (
        parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as { widgets?: unknown }).widgets)
      ) {
        widgets = (parsed as { widgets: unknown[] }).widgets;
      }
      const layout = normalizeLayout(widgets);
      if (layout.length === 0) {
        return { ok: false, message: "No valid widgets in import" };
      }
      saveLayout(get().userId, layout);
      set({ layout, editMode: true, configOpenId: null });
      return {
        ok: true,
        message: `Imported ${layout.length} widgets`,
      };
    } catch {
      return { ok: false, message: "Invalid JSON layout file" };
    }
  },
}));
