import { create } from "zustand";
import {
  DEFAULT_LAYOUT,
  type PlacedWidget,
  type WidgetId,
  type WidgetSize,
  WIDGET_BY_ID,
  newInstanceId,
} from "@/lib/widgets/catalog";

const STORAGE_PREFIX = "warehouse-ops-widget-layout:v1:";

function storageKey(userId: string) {
  return `${STORAGE_PREFIX}${userId || "anonymous"}`;
}

function loadLayout(userId: string): PlacedWidget[] {
  if (typeof window === "undefined") return DEFAULT_LAYOUT;
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return structuredClone(DEFAULT_LAYOUT);
    const parsed = JSON.parse(raw) as PlacedWidget[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return structuredClone(DEFAULT_LAYOUT);
    }
    return parsed.filter((p) => p.widgetId && WIDGET_BY_ID[p.widgetId]);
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
  /** Load or switch to a user's saved board */
  hydrateForUser: (userId: string) => void;
  setEditMode: (v: boolean) => void;
  setMenuOpen: (v: boolean) => void;
  toggleMenu: () => void;
  addWidget: (widgetId: WidgetId, size?: WidgetSize) => void;
  removeWidget: (instanceId: string) => void;
  reorder: (fromIndex: number, toIndex: number) => void;
  setSize: (instanceId: string, size: WidgetSize) => void;
  setLayout: (layout: PlacedWidget[]) => void;
  resetLayout: () => void;
  applyPreset: (layout: PlacedWidget[]) => void;
  isOnBoard: (widgetId: WidgetId) => boolean;
}

export const useWidgetLayoutStore = create<WidgetLayoutState>((set, get) => ({
  userId: "anonymous",
  layout: structuredClone(DEFAULT_LAYOUT),
  editMode: false,
  menuOpen: false,

  hydrateForUser: (userId) => {
    const layout = loadLayout(userId);
    set({ userId, layout });
  },

  setEditMode: (editMode) => set({ editMode }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  toggleMenu: () => set((s) => ({ menuOpen: !s.menuOpen })),

  addWidget: (widgetId, size) => {
    const def = WIDGET_BY_ID[widgetId];
    if (!def) return;
    const placed: PlacedWidget = {
      instanceId: newInstanceId(),
      widgetId,
      size: size ?? def.defaultSize,
    };
    const layout = [...get().layout, placed];
    saveLayout(get().userId, layout);
    set({ layout, editMode: true });
  },

  removeWidget: (instanceId) => {
    const layout = get().layout.filter((w) => w.instanceId !== instanceId);
    saveLayout(get().userId, layout);
    set({ layout });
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

  setLayout: (layout) => {
    saveLayout(get().userId, layout);
    set({ layout });
  },

  resetLayout: () => {
    const layout = structuredClone(DEFAULT_LAYOUT);
    saveLayout(get().userId, layout);
    set({ layout });
  },

  applyPreset: (preset) => {
    const layout = structuredClone(preset).map((w) => ({
      ...w,
      instanceId: newInstanceId(),
    }));
    saveLayout(get().userId, layout);
    set({ layout, editMode: true });
  },

  isOnBoard: (widgetId) => get().layout.some((w) => w.widgetId === widgetId),
}));
