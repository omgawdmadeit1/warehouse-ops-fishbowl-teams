import { create } from "zustand";
import type { Part, PurchaseOrder, SalesOrder } from "@/data/mock";
import {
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

export const useAppStore = create<AppState>((set) => ({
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
    }),
  syncing: false,
  setSyncing: (syncing) => set({ syncing }),
}));
