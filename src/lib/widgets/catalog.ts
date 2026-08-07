import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Boxes,
  Building2,
  Cable,
  ClipboardCheck,
  ClipboardList,
  Factory,
  FileText,
  Gauge,
  Hammer,
  MapPin,
  MessageSquare,
  Package,
  PackageCheck,
  PackagePlus,
  PackageSearch,
  PackageX,
  PieChart,
  Receipt,
  RotateCcw,
  ScanLine,
  ShoppingCart,
  Siren,
  Sparkles,
  Truck,
  Users,
  Wrench,
  Zap,
} from "lucide-react";

/** Fishbowl-style function widgets available on the customizable board. */
export type WidgetId =
  | "pulse"
  | "blockers"
  | "quick-fix"
  | "ops-ai"
  | "open-sales"
  | "open-pos"
  | "active-picks"
  | "critical-stock"
  | "inventory-browser"
  | "inv-value-chart"
  | "stock-loss-chart"
  | "locations"
  | "receiving-queue"
  | "shipping-queue"
  | "cycle-count"
  | "transfers"
  | "work-orders"
  | "bom"
  | "vendors"
  | "customers"
  | "kpis"
  | "connections"
  | "teams-link"
  | "issue-orders"
  | "create-po"
  | "adjust-inventory"
  | "rma"
  | "part-search"
  | "reports"
  | "short-picks"
  | "ready-to-ship"
  | "manufacturing-build"
  | "escalation-queue";

export type WidgetSize = "sm" | "md" | "lg" | "full";

export type WidgetCategory =
  | "Operations"
  | "Sales"
  | "Purchasing"
  | "Inventory"
  | "Warehouse"
  | "Manufacturing"
  | "Reports"
  | "System";

export type WidgetDensity = "comfortable" | "compact";

export type WidgetSortBy = "default" | "priority" | "due" | "value" | "status" | "name";

export type WidgetStatusFilter =
  "all" | "blocked" | "rush" | "critical" | "open" | "packed" | "issued";

export type WidgetAccent = "none" | "primary" | "danger" | "warning" | "success" | "teams";

/** Advanced per-instance options (saved with layout). */
export type WidgetConfig = {
  /** Override catalog title for this instance */
  title: string;
  density: WidgetDensity;
  /** Max rows in list-style widgets (3–15) */
  rowLimit: number;
  sortBy: WidgetSortBy;
  sortDir: "asc" | "desc";
  statusFilter: WidgetStatusFilter;
  collapsed: boolean;
  pinned: boolean;
  /** Show Fishbowl function subtitle under title */
  showMeta: boolean;
  accent: WidgetAccent;
  /**
   * Show operator exception coach (missing data, wrong input,
   * approval, outage, what to do next) under the widget body.
   */
  showExceptions: boolean;
};

export const DEFAULT_WIDGET_CONFIG: WidgetConfig = {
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
};

export function resolveConfig(partial?: Partial<WidgetConfig> | null): WidgetConfig {
  const merged = { ...DEFAULT_WIDGET_CONFIG, ...(partial ?? {}) };
  const rowLimit = Math.min(15, Math.max(3, Number(merged.rowLimit) || 6));
  return {
    ...merged,
    rowLimit,
    showExceptions: merged.showExceptions !== false,
  };
}

export type WidgetDef = {
  id: WidgetId;
  name: string;
  description: string;
  category: WidgetCategory;
  /** Fishbowl module / function name operators recognize */
  fishbowlFn: string;
  defaultSize: WidgetSize;
  sizes: WidgetSize[];
  icon: LucideIcon;
  /** Which advanced options apply to this widget */
  configOptions: {
    rows: boolean;
    sort: boolean;
    filter: boolean;
  };
};

export type PlacedWidget = {
  instanceId: string;
  widgetId: WidgetId;
  size: WidgetSize;
  config: WidgetConfig;
};

const listOpts = { rows: true, sort: true, filter: true };
const chartOpts = { rows: false, sort: false, filter: false };
const actionOpts = { rows: false, sort: false, filter: false };

export const WIDGET_CATALOG: WidgetDef[] = [
  {
    id: "pulse",
    name: "Ops pulse",
    description: "Blocked, at-risk, short picks, ready-to-ship counts",
    category: "Operations",
    fishbowlFn: "Dashboard · KPIs",
    defaultSize: "full",
    sizes: ["md", "lg", "full"],
    icon: Gauge,
    configOptions: chartOpts,
  },
  {
    id: "blockers",
    name: "Today's blockers",
    description: "Blocked work with owner and one-click fix",
    category: "Operations",
    fishbowlFn: "Exceptions · Floor",
    defaultSize: "full",
    sizes: ["lg", "full"],
    icon: AlertTriangle,
    configOptions: { rows: true, sort: false, filter: true },
  },

  {
    id: "escalation-queue",
    name: "Escalation desk",
    description: "Exception workflows: stop, route, approve, override, SLA",
    category: "Operations",
    fishbowlFn: "Exceptions · Escalation",
    defaultSize: "full",
    sizes: ["md", "lg", "full"],
    icon: Siren,
    configOptions: { rows: false, sort: false, filter: true },
  },
  {
    id: "quick-fix",
    name: "Quick fix bar",
    description: "Bulk clear shorts, receive dock, restock, stage ship",
    category: "Operations",
    fishbowlFn: "Batch actions",
    defaultSize: "full",
    sizes: ["md", "full"],
    icon: Zap,
    configOptions: actionOpts,
  },
  {
    id: "ops-ai",
    name: "Ops Assistant",
    description: "Ask AI about blockers, stock, and orders",
    category: "Operations",
    fishbowlFn: "AI Assistant",
    defaultSize: "full",
    sizes: ["md", "full"],
    icon: Sparkles,
    configOptions: actionOpts,
  },
  {
    id: "short-picks",
    name: "Short picks",
    description: "Sales orders blocked on shortage",
    category: "Sales",
    fishbowlFn: "Sales Order · Short",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: PackageX,
    configOptions: listOpts,
  },
  {
    id: "open-sales",
    name: "Open sales orders",
    description: "Open SO list with status and value",
    category: "Sales",
    fishbowlFn: "Sales Order",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: ShoppingCart,
    configOptions: listOpts,
  },
  {
    id: "issue-orders",
    name: "Issue sales orders",
    description: "Enter → Issued for floor release",
    category: "Sales",
    fishbowlFn: "Sales Order · Issue",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: ClipboardList,
    configOptions: { rows: true, sort: true, filter: false },
  },
  {
    id: "active-picks",
    name: "Active picks",
    description: "Issued and picking work on the floor",
    category: "Warehouse",
    fishbowlFn: "Pick",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: ScanLine,
    configOptions: listOpts,
  },
  {
    id: "ready-to-ship",
    name: "Ready to ship",
    description: "Packed orders waiting at the dock",
    category: "Warehouse",
    fishbowlFn: "Ship",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: PackageCheck,
    configOptions: { rows: true, sort: true, filter: false },
  },
  {
    id: "shipping-queue",
    name: "Shipping queue",
    description: "Packed + ship actions",
    category: "Warehouse",
    fishbowlFn: "Shipping",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: Truck,
    configOptions: listOpts,
  },
  {
    id: "open-pos",
    name: "Open purchase orders",
    description: "Vendor POs and expected dates",
    category: "Purchasing",
    fishbowlFn: "Purchase Order",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: Receipt,
    configOptions: listOpts,
  },
  {
    id: "receiving-queue",
    name: "Receiving queue",
    description: "Dock POs due today / overdue",
    category: "Purchasing",
    fishbowlFn: "Receiving",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: PackagePlus,
    configOptions: listOpts,
  },
  {
    id: "create-po",
    name: "Create purchase order",
    description: "Start a vendor order from critical stock",
    category: "Purchasing",
    fishbowlFn: "Purchase Order · New",
    defaultSize: "sm",
    sizes: ["sm", "md"],
    icon: FileText,
    configOptions: actionOpts,
  },
  {
    id: "vendors",
    name: "Vendors",
    description: "Open PO counts by vendor",
    category: "Purchasing",
    fishbowlFn: "Vendor",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: Building2,
    configOptions: { rows: true, sort: true, filter: false },
  },
  {
    id: "customers",
    name: "Customers",
    description: "Open SO value by customer",
    category: "Sales",
    fishbowlFn: "Customer",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: Users,
    configOptions: { rows: true, sort: true, filter: false },
  },
  {
    id: "critical-stock",
    name: "Critical stock",
    description: "Parts below safety stock",
    category: "Inventory",
    fishbowlFn: "Inventory · Critical",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: AlertTriangle,
    configOptions: { rows: true, sort: true, filter: true },
  },
  {
    id: "inventory-browser",
    name: "Inventory browser",
    description: "Parts, qty, location, status",
    category: "Inventory",
    fishbowlFn: "Inventory",
    defaultSize: "lg",
    sizes: ["md", "lg", "full"],
    icon: Boxes,
    configOptions: { rows: true, sort: true, filter: true },
  },
  {
    id: "part-search",
    name: "Part search",
    description: "Find parts by number or description",
    category: "Inventory",
    fishbowlFn: "Part",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: PackageSearch,
    configOptions: { rows: true, sort: false, filter: false },
  },
  {
    id: "adjust-inventory",
    name: "Adjust inventory",
    description: "Qty adjustment / cycle variance",
    category: "Inventory",
    fishbowlFn: "Inventory · Adjust",
    defaultSize: "sm",
    sizes: ["sm", "md"],
    icon: Wrench,
    configOptions: actionOpts,
  },
  {
    id: "cycle-count",
    name: "Cycle count",
    description: "Suggested bins and ABC count work",
    category: "Warehouse",
    fishbowlFn: "Cycle Count",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: ClipboardCheck,
    configOptions: { rows: true, sort: false, filter: false },
  },
  {
    id: "transfers",
    name: "Transfers",
    description: "Move inventory between locations",
    category: "Warehouse",
    fishbowlFn: "Transfer",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: ArrowLeftRight,
    configOptions: actionOpts,
  },
  {
    id: "locations",
    name: "Locations",
    description: "Warehouse zones and bin capacity",
    category: "Warehouse",
    fishbowlFn: "Location",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: MapPin,
    configOptions: { rows: true, sort: false, filter: false },
  },
  {
    id: "work-orders",
    name: "Work orders",
    description: "Open manufacturing orders",
    category: "Manufacturing",
    fishbowlFn: "Work Order",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: Factory,
    configOptions: { rows: true, sort: true, filter: false },
  },
  {
    id: "manufacturing-build",
    name: "Build / manufacture",
    description: "Release and start builds",
    category: "Manufacturing",
    fishbowlFn: "Manufacture",
    defaultSize: "sm",
    sizes: ["sm", "md"],
    icon: Hammer,
    configOptions: actionOpts,
  },
  {
    id: "bom",
    name: "Bill of materials",
    description: "BOM lookup for assemblies",
    category: "Manufacturing",
    fishbowlFn: "BOM",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: Package,
    configOptions: actionOpts,
  },
  {
    id: "rma",
    name: "RMA / returns",
    description: "Customer returns processing",
    category: "Sales",
    fishbowlFn: "RMA",
    defaultSize: "sm",
    sizes: ["sm", "md"],
    icon: RotateCcw,
    configOptions: actionOpts,
  },
  {
    id: "kpis",
    name: "KPI strip",
    description: "Inventory value, fill rate, days on hand",
    category: "Reports",
    fishbowlFn: "Reports · KPI",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: BarChart3,
    configOptions: chartOpts,
  },
  {
    id: "inv-value-chart",
    name: "Inventory value YTD",
    description: "Monthly inventory valuation trend",
    category: "Reports",
    fishbowlFn: "Reports · Inventory",
    defaultSize: "lg",
    sizes: ["md", "lg", "full"],
    icon: BarChart3,
    configOptions: chartOpts,
  },
  {
    id: "stock-loss-chart",
    name: "Stock loss",
    description: "Cycle, scrap, damage, expiry loss",
    category: "Reports",
    fishbowlFn: "Reports · Loss",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: PieChart,
    configOptions: chartOpts,
  },
  {
    id: "reports",
    name: "Reports hub",
    description: "Jump into ops reporting questions",
    category: "Reports",
    fishbowlFn: "Reports",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: FileText,
    configOptions: actionOpts,
  },
  {
    id: "connections",
    name: "Connections",
    description: "Fishbowl server + Teams status",
    category: "System",
    fishbowlFn: "Integrations",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: Cable,
    configOptions: actionOpts,
  },
  {
    id: "teams-link",
    name: "Teams",
    description: "Open collaboration panel",
    category: "System",
    fishbowlFn: "Microsoft Teams",
    defaultSize: "sm",
    sizes: ["sm", "md"],
    icon: MessageSquare,
    configOptions: actionOpts,
  },
];

export const WIDGET_BY_ID: Record<WidgetId, WidgetDef> = Object.fromEntries(
  WIDGET_CATALOG.map((w) => [w.id, w]),
) as Record<WidgetId, WidgetDef>;

export const WIDGET_CATEGORIES: WidgetCategory[] = [
  "Operations",
  "Sales",
  "Purchasing",
  "Inventory",
  "Warehouse",
  "Manufacturing",
  "Reports",
  "System",
];

export function placeWidget(
  widgetId: WidgetId,
  size?: WidgetSize,
  config?: Partial<WidgetConfig>,
): PlacedWidget {
  const def = WIDGET_BY_ID[widgetId];
  return {
    instanceId: newInstanceId(),
    widgetId,
    size: size ?? def.defaultSize,
    config: resolveConfig(config),
  };
}

/** Default board for new users — mirrors the operator-first dashboard. */
export const DEFAULT_LAYOUT: PlacedWidget[] = [
  placeWidget("pulse", "full"),
  placeWidget("blockers", "full"),
  placeWidget("escalation-queue", "full"),
  placeWidget("quick-fix", "full"),
  placeWidget("ops-ai", "full"),
  placeWidget("open-sales", "md"),
  placeWidget("open-pos", "md"),
  placeWidget("active-picks", "md"),
  placeWidget("inv-value-chart", "lg"),
  placeWidget("stock-loss-chart", "md"),
];

export function sizeColSpan(size: WidgetSize): string {
  switch (size) {
    case "sm":
      return "col-span-1";
    case "md":
      return "col-span-1 md:col-span-1 lg:col-span-1";
    case "lg":
      return "col-span-1 md:col-span-2";
    case "full":
      return "col-span-1 md:col-span-2 xl:col-span-3";
    default:
      return "col-span-1";
  }
}

export function newInstanceId(): string {
  return `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizePlaced(raw: unknown): PlacedWidget | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Partial<PlacedWidget> & { widgetId?: string };
  if (!p.widgetId || !WIDGET_BY_ID[p.widgetId as WidgetId]) return null;
  const def = WIDGET_BY_ID[p.widgetId as WidgetId];
  const size = p.size && def.sizes.includes(p.size) ? p.size : def.defaultSize;
  return {
    instanceId: typeof p.instanceId === "string" && p.instanceId ? p.instanceId : newInstanceId(),
    widgetId: p.widgetId as WidgetId,
    size,
    config: resolveConfig(p.config),
  };
}

export function normalizeLayout(raw: unknown): PlacedWidget[] {
  if (!Array.isArray(raw)) return structuredClone(DEFAULT_LAYOUT);
  const out = raw.map(normalizePlaced).filter((p): p is PlacedWidget => p !== null);
  return out.length ? out : structuredClone(DEFAULT_LAYOUT);
}

/** Role-oriented starter boards */
export const LAYOUT_PRESETS: {
  id: string;
  name: string;
  description: string;
  layout: PlacedWidget[];
}[] = [
  {
    id: "floor-lead",
    name: "Floor lead",
    description: "Blockers, picks, ship, quick fix",
    layout: [
      placeWidget("pulse", "full"),
      placeWidget("blockers", "full"),
      placeWidget("escalation-queue", "full"),
      placeWidget("quick-fix", "full"),
      placeWidget("active-picks", "md"),
      placeWidget("short-picks", "md"),
      placeWidget("ready-to-ship", "md"),
      placeWidget("teams-link", "sm"),
      placeWidget("ops-ai", "full"),
    ],
  },
  {
    id: "receiving",
    name: "Receiving",
    description: "Dock, POs, vendors, locations",
    layout: [
      placeWidget("receiving-queue", "lg"),
      placeWidget("open-pos", "md"),
      placeWidget("vendors", "md"),
      placeWidget("locations", "md"),
      placeWidget("quick-fix", "full"),
      placeWidget("critical-stock", "md"),
    ],
  },
  {
    id: "inventory",
    name: "Inventory control",
    description: "Stock, counts, adjustments, transfers",
    layout: [
      placeWidget("critical-stock", "md"),
      placeWidget("inventory-browser", "lg"),
      placeWidget("cycle-count", "md"),
      placeWidget("transfers", "md"),
      placeWidget("adjust-inventory", "sm"),
      placeWidget("part-search", "md"),
      placeWidget("kpis", "md"),
      placeWidget("inv-value-chart", "lg"),
    ],
  },
  {
    id: "default",
    name: "Default ops board",
    description: "Balanced operations dashboard",
    layout: DEFAULT_LAYOUT,
  },
];

export const ACCENT_RING: Record<WidgetAccent, string> = {
  none: "",
  primary: "border-l-4 border-l-primary",
  danger: "border-l-4 border-l-danger",
  warning: "border-l-4 border-l-warning",
  success: "border-l-4 border-l-success",
  teams: "border-l-4 border-l-teams",
};

export const LAYOUT_EXPORT_VERSION = 2;
