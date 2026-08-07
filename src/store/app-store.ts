import { create } from "zustand";
import type { Part, PurchaseOrder, SalesOrder } from "@/data/mock";
import {
  DEMO_AS_OF,
  parts as seedParts,
  purchaseOrders as seedPOs,
  salesOrders as seedSOs,
} from "@/data/mock";

export type ModuleId =
  | "dashboard"
  | "inventory"
  | "sales"
  | "purchasing"
  | "locations"
  | "connections";

export type ThemeMode = "light" | "dark";

export type DataSource = "demo" | "fishbowl";

export type FishbowlUiSession = {
  connected: boolean;
  baseUrl?: string;
  userFullName?: string;
  serverVersion?: string;
  connectedAt?: string;
  username?: string;
  error?: string;
};

export type TeamsUiSession = {
  connected: boolean;
  displayName?: string;
  email?: string;
  error?: string;
};

export type QuickFixResult = {
  ok: boolean;
  message: string;
  count: number;
};

function restockPart(p: Part): Part {
  const target = Math.max(p.reorderPoint * 2, p.onHand + 20);
  const onHand = target;
  const available = Math.max(0, onHand - p.allocated);
  let status: Part["status"] = "ok";
  if (available <= p.reorderPoint * 0.35) status = "critical";
  else if (available <= p.reorderPoint) status = "low";
  else if (onHand > p.reorderPoint * 6) status = "overstock";
  return { ...p, onHand, available, status };
}

interface AppState {
  module: ModuleId;
  setModule: (m: ModuleId) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  teamsOpen: boolean;
  setTeamsOpen: (v: boolean) => void;
  toggleTeams: () => void;
  teamsExpanded: boolean;
  setTeamsExpanded: (v: boolean) => void;
  llmOpen: boolean;
  setLlmOpen: (v: boolean) => void;
  toggleLlm: () => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  selectedPartId: string | null;
  setSelectedPartId: (id: string | null) => void;
  parts: Part[];
  setParts: (parts: Part[]) => void;
  salesOrders: SalesOrder[];
  purchaseOrders: PurchaseOrder[];
  updatePartQty: (id: string, onHand: number) => void;
  markSoStatus: (id: string, status: SalesOrder["status"]) => void;
  receivePo: (id: string, pct: number) => void;
  /** Clear short-pick flags; optional SO id for single order. */
  clearShortPicks: (soId?: string) => QuickFixResult;
  /** Fully receive dock POs expected on/before demo as-of (or one PO). */
  receiveDueDock: (poId?: string) => QuickFixResult;
  /** Restock critical SKUs to 2× ROP (or one part by id). */
  restockCritical: (partId?: string) => QuickFixResult;
  /** Ship all Packed orders (or one SO). */
  stageReadyToShip: (soId?: string) => QuickFixResult;
  /** Advance open non-short Issued picks into Picking. */
  startOpenPicks: () => QuickFixResult;
  llmUnread: number;
  clearLlmUnread: () => void;
  highlightPartIds: string[];
  setHighlightPartIds: (ids: string[]) => void;
  filterLowStock: boolean;
  setFilterLowStock: (v: boolean) => void;
  dataSource: DataSource;
  setDataSource: (s: DataSource) => void;
  fishbowl: FishbowlUiSession;
  setFishbowl: (s: FishbowlUiSession) => void;
  teamsAuth: TeamsUiSession;
  setTeamsAuth: (s: TeamsUiSession) => void;
  restoreDemoData: () => void;
  syncing: boolean;
  setSyncing: (v: boolean) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  module: "dashboard",
  setModule: (module) => set({ module, selectedPartId: null }),
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  teamsOpen: false,
  setTeamsOpen: (teamsOpen) => set({ teamsOpen }),
  toggleTeams: () => set((s) => ({ teamsOpen: !s.teamsOpen })),
  teamsExpanded: false,
  setTeamsExpanded: (teamsExpanded) => set({ teamsExpanded }),
  llmOpen: false,
  setLlmOpen: (llmOpen) => set({ llmOpen }),
  toggleLlm: () =>
    set((s) => ({
      llmOpen: !s.llmOpen,
      llmUnread: !s.llmOpen ? 0 : s.llmUnread,
    })),
  theme: "light",
  toggleTheme: () =>
    set((s) => {
      const theme = s.theme === "light" ? "dark" : "light";
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", theme === "dark");
      }
      return { theme };
    }),
  selectedPartId: null,
  setSelectedPartId: (selectedPartId) => set({ selectedPartId }),
  parts: seedParts,
  setParts: (parts) => set({ parts }),
  salesOrders: seedSOs,
  purchaseOrders: seedPOs,
  updatePartQty: (id, onHand) =>
    set((s) => ({
      parts: s.parts.map((p) => {
        if (p.id !== id) return p;
        const available = Math.max(0, onHand - p.allocated);
        let status = p.status;
        if (available <= p.reorderPoint * 0.35) status = "critical";
        else if (available <= p.reorderPoint) status = "low";
        else if (onHand > p.reorderPoint * 6) status = "overstock";
        else status = "ok";
        return { ...p, onHand, available, status };
      }),
    })),
  markSoStatus: (id, status) =>
    set((s) => ({
      salesOrders: s.salesOrders.map((o) => {
        if (o.id !== id) return o;
        const progress =
          status === "Entered"
            ? 10
            : status === "Issued"
              ? 30
              : status === "Picking"
                ? 55
                : status === "Packed"
                  ? 80
                  : 100;
        return {
          ...o,
          status,
          progress,
          shortPick: status === "Shipped" ? false : o.shortPick,
        };
      }),
    })),
  receivePo: (id, pct) =>
    set((s) => ({
      purchaseOrders: s.purchaseOrders.map((o) => {
        if (o.id !== id) return o;
        const receivedPct = Math.min(100, pct);
        const status =
          receivedPct >= 100
            ? "Received"
            : receivedPct > 0
              ? "Partial"
              : o.status;
        return { ...o, receivedPct, status };
      }),
    })),
  clearShortPicks: (soId) => {
    const before = get().salesOrders;
    const targets = before.filter(
      (o) =>
        o.shortPick &&
        o.status !== "Shipped" &&
        (!soId || o.id === soId),
    );
    if (targets.length === 0) {
      return { ok: false, message: "No short picks to clear", count: 0 };
    }
    set({
      salesOrders: before.map((o) => {
        if (!targets.some((t) => t.id === o.id)) return o;
        const status =
          o.status === "Entered"
            ? "Issued"
            : o.status === "Issued"
              ? "Picking"
              : o.status;
        const progress =
          status === "Issued" ? 30 : status === "Picking" ? 55 : o.progress;
        return { ...o, shortPick: false, status, progress };
      }),
    });
    return {
      ok: true,
      message:
        targets.length === 1
          ? `Cleared short on ${targets[0].number} — pick can resume`
          : `Cleared ${targets.length} short picks — floor can resume`,
      count: targets.length,
    };
  },
  receiveDueDock: (poId) => {
    const before = get().purchaseOrders;
    const targets = before.filter((p) =>
      poId
        ? p.id === poId && p.status !== "Received"
        : p.status !== "Received" && p.expectedDate <= DEMO_AS_OF,
    );
    if (targets.length === 0) {
      return { ok: false, message: "No dock receipts waiting", count: 0 };
    }
    set({
      purchaseOrders: before.map((p) => {
        if (!targets.some((t) => t.id === p.id)) return p;
        return { ...p, receivedPct: 100, status: "Received" as const };
      }),
    });
    return {
      ok: true,
      message:
        targets.length === 1
          ? `Received ${targets[0].number} into stock`
          : `Received ${targets.length} dock POs into stock`,
      count: targets.length,
    };
  },
  restockCritical: (partId) => {
    const before = get().parts;
    const list = partId
      ? before.filter((p) => p.id === partId)
      : before.filter((p) => p.status === "critical");
    if (list.length === 0) {
      return {
        ok: false,
        message: partId ? "Part not found" : "No critical SKUs to restock",
        count: 0,
      };
    }
    set({
      parts: before.map((p) =>
        list.some((t) => t.id === p.id) ? restockPart(p) : p,
      ),
    });
    return {
      ok: true,
      message:
        list.length === 1
          ? `Restocked ${list[0].partNumber} to 2× ROP`
          : `Restocked ${list.length} critical SKUs to 2× ROP`,
      count: list.length,
    };
  },
  stageReadyToShip: (soId) => {
    const before = get().salesOrders;
    const targets = before.filter(
      (o) =>
        o.status === "Packed" &&
        !o.shortPick &&
        (!soId || o.id === soId),
    );
    if (targets.length === 0) {
      return { ok: false, message: "Nothing packed and ready to ship", count: 0 };
    }
    set({
      salesOrders: before.map((o) => {
        if (!targets.some((t) => t.id === o.id)) return o;
        return {
          ...o,
          status: "Shipped" as const,
          progress: 100,
          shortPick: false,
        };
      }),
    });
    return {
      ok: true,
      message:
        targets.length === 1
          ? `Shipped ${targets[0].number}`
          : `Staged/shipped ${targets.length} packed orders`,
      count: targets.length,
    };
  },
  startOpenPicks: () => {
    const before = get().salesOrders;
    const targets = before.filter(
      (o) => o.status === "Issued" && !o.shortPick,
    );
    if (targets.length === 0) {
      return { ok: false, message: "No clear Issued picks to start", count: 0 };
    }
    set({
      salesOrders: before.map((o) => {
        if (!targets.some((t) => t.id === o.id)) return o;
        return { ...o, status: "Picking" as const, progress: 55 };
      }),
    });
    return {
      ok: true,
      message: `Started ${targets.length} picks on the floor`,
      count: targets.length,
    };
  },
  llmUnread: 1,
  clearLlmUnread: () => set({ llmUnread: 0 }),
  highlightPartIds: [],
  setHighlightPartIds: (highlightPartIds) => set({ highlightPartIds }),
  filterLowStock: false,
  setFilterLowStock: (filterLowStock) => set({ filterLowStock }),
  dataSource: "demo",
  setDataSource: (dataSource) => set({ dataSource }),
  fishbowl: { connected: false },
  setFishbowl: (fishbowl) => set({ fishbowl }),
  teamsAuth: { connected: false },
  setTeamsAuth: (teamsAuth) => set({ teamsAuth }),
  restoreDemoData: () =>
    set({
      parts: seedParts,
      salesOrders: seedSOs,
      purchaseOrders: seedPOs,
      dataSource: "demo",
      selectedPartId: null,
      highlightPartIds: [],
      filterLowStock: false,
    }),
  syncing: false,
  setSyncing: (syncing) => set({ syncing }),
}));
