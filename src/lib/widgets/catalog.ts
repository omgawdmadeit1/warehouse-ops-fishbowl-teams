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
  LayoutGrid,
  MapPin,
  MessageSquare,
  Package,
  PackageCheck,
  PackagePlus,
  PackageSearch,
  PackageX,
  PieChart,
  Play,
  Receipt,
  RotateCcw,
  ScanLine,
  ShoppingCart,
  Sparkles,
  Truck,
  Users,
  Warehouse,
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
  | "manufacturing-build";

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
};

export type PlacedWidget = {
  instanceId: string;
  widgetId: WidgetId;
  size: WidgetSize;
};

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
  },
  {
    id: "receiving-queue",
    name: "Receiving queue",
    description: "Dock POs due today or overdue",
    category: "Purchasing",
    fishbowlFn: "Receive",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: PackagePlus,
  },
  {
    id: "create-po",
    name: "Create / expedite PO",
    description: "Jump to purchasing for new or rush POs",
    category: "Purchasing",
    fishbowlFn: "Purchase Order · New",
    defaultSize: "sm",
    sizes: ["sm", "md"],
    icon: FileText,
  },
  {
    id: "vendors",
    name: "Vendors",
    description: "Vendor list tied to open POs",
    category: "Purchasing",
    fishbowlFn: "Vendor",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: Building2,
  },
  {
    id: "customers",
    name: "Customers",
    description: "Customers with open sales orders",
    category: "Sales",
    fishbowlFn: "Customer",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: Users,
  },
  {
    id: "critical-stock",
    name: "Critical stock",
    description: "SKUs below safety stock with restock",
    category: "Inventory",
    fishbowlFn: "Inventory · Reorder",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: Package,
  },
  {
    id: "inventory-browser",
    name: "Inventory browser",
    description: "Part number, qty, location snapshot",
    category: "Inventory",
    fishbowlFn: "Part · Inventory",
    defaultSize: "lg",
    sizes: ["md", "lg", "full"],
    icon: Boxes,
  },
  {
    id: "adjust-inventory",
    name: "Inventory adjustment",
    description: "Quick path to count / adjust on-hand",
    category: "Inventory",
    fishbowlFn: "Inventory · Adjust",
    defaultSize: "sm",
    sizes: ["sm", "md"],
    icon: Wrench,
  },
  {
    id: "part-search",
    name: "Part search",
    description: "Find a part and jump to inventory",
    category: "Inventory",
    fishbowlFn: "Part · Search",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: PackageSearch,
  },
  {
    id: "locations",
    name: "Locations",
    description: "Warehouse zones and bin summary",
    category: "Warehouse",
    fishbowlFn: "Location",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: MapPin,
  },
  {
    id: "transfers",
    name: "Transfers",
    description: "Move stock between locations",
    category: "Warehouse",
    fishbowlFn: "Transfer",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: ArrowLeftRight,
  },
  {
    id: "cycle-count",
    name: "Cycle count",
    description: "Count tasks and variance queue",
    category: "Warehouse",
    fishbowlFn: "Cycle Count",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: ClipboardCheck,
  },
  {
    id: "work-orders",
    name: "Work orders",
    description: "Open manufacturing work orders",
    category: "Manufacturing",
    fishbowlFn: "Work Order",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: Factory,
  },
  {
    id: "manufacturing-build",
    name: "Build / finish",
    description: "Start or finish a build order",
    category: "Manufacturing",
    fishbowlFn: "Manufacture",
    defaultSize: "sm",
    sizes: ["sm", "md"],
    icon: Hammer,
  },
  {
    id: "bom",
    name: "Bill of materials",
    description: "BOM lookup for assemblies",
    category: "Manufacturing",
    fishbowlFn: "BOM",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: LayoutGrid,
  },
  {
    id: "rma",
    name: "RMA / returns",
    description: "Return merchandise authorization queue",
    category: "Sales",
    fishbowlFn: "RMA",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: RotateCcw,
  },
  {
    id: "kpis",
    name: "Warehouse KPIs",
    description: "Inventory value, days on hand, fill rate",
    category: "Reports",
    fishbowlFn: "Reports · KPI",
    defaultSize: "md",
    sizes: ["sm", "md", "lg"],
    icon: BarChart3,
  },
  {
    id: "inv-value-chart",
    name: "Inventory value YTD",
    description: "Jan–Aug inventory value trend",
    category: "Reports",
    fishbowlFn: "Reports · Inventory",
    defaultSize: "lg",
    sizes: ["md", "lg", "full"],
    icon: BarChart3,
  },
  {
    id: "stock-loss-chart",
    name: "Stock loss",
    description: "MTD loss by reason",
    category: "Reports",
    fishbowlFn: "Reports · Loss",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: PieChart,
  },
  {
    id: "reports",
    name: "Reports hub",
    description: "Shortcuts to common Fishbowl reports",
    category: "Reports",
    fishbowlFn: "Reports",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: FileText,
  },
  {
    id: "connections",
    name: "Connections",
    description: "Fishbowl server and Teams status",
    category: "System",
    fishbowlFn: "Integrations",
    defaultSize: "md",
    sizes: ["sm", "md"],
    icon: Cable,
  },
  {
    id: "teams-link",
    name: "Teams panel",
    description: "Open warehouse Teams chat",
    category: "System",
    fishbowlFn: "Microsoft Teams",
    defaultSize: "sm",
    sizes: ["sm", "md"],
    icon: MessageSquare,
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

/** Default board — mirrors the original ops-first dashboard. */
export const DEFAULT_LAYOUT: PlacedWidget[] = [
  { instanceId: "def-pulse", widgetId: "pulse", size: "full" },
  { instanceId: "def-blockers", widgetId: "blockers", size: "full" },
  { instanceId: "def-quick-fix", widgetId: "quick-fix", size: "full" },
  { instanceId: "def-ops-ai", widgetId: "ops-ai", size: "full" },
  { instanceId: "def-open-sales", widgetId: "open-sales", size: "md" },
  { instanceId: "def-open-pos", widgetId: "open-pos", size: "md" },
  { instanceId: "def-active-picks", widgetId: "active-picks", size: "md" },
  { instanceId: "def-inv-value", widgetId: "inv-value-chart", size: "lg" },
  { instanceId: "def-stock-loss", widgetId: "stock-loss-chart", size: "md" },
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
      { instanceId: "fl-pulse", widgetId: "pulse", size: "full" },
      { instanceId: "fl-blockers", widgetId: "blockers", size: "full" },
      { instanceId: "fl-quick", widgetId: "quick-fix", size: "full" },
      { instanceId: "fl-picks", widgetId: "active-picks", size: "md" },
      { instanceId: "fl-short", widgetId: "short-picks", size: "md" },
      { instanceId: "fl-ship", widgetId: "ready-to-ship", size: "md" },
      { instanceId: "fl-teams", widgetId: "teams-link", size: "sm" },
      { instanceId: "fl-ai", widgetId: "ops-ai", size: "full" },
    ],
  },
  {
    id: "receiving",
    name: "Receiving",
    description: "Dock, POs, vendors, locations",
    layout: [
      { instanceId: "rc-recv", widgetId: "receiving-queue", size: "lg" },
      { instanceId: "rc-pos", widgetId: "open-pos", size: "md" },
      { instanceId: "rc-vendors", widgetId: "vendors", size: "md" },
      { instanceId: "rc-loc", widgetId: "locations", size: "md" },
      { instanceId: "rc-quick", widgetId: "quick-fix", size: "full" },
      { instanceId: "rc-crit", widgetId: "critical-stock", size: "md" },
    ],
  },
  {
    id: "inventory",
    name: "Inventory control",
    description: "Stock, counts, adjustments, transfers",
    layout: [
      { instanceId: "ic-crit", widgetId: "critical-stock", size: "md" },
      { instanceId: "ic-browser", widgetId: "inventory-browser", size: "lg" },
      { instanceId: "ic-count", widgetId: "cycle-count", size: "md" },
      { instanceId: "ic-xfer", widgetId: "transfers", size: "md" },
      { instanceId: "ic-adj", widgetId: "adjust-inventory", size: "sm" },
      { instanceId: "ic-part", widgetId: "part-search", size: "md" },
      { instanceId: "ic-kpi", widgetId: "kpis", size: "md" },
      { instanceId: "ic-chart", widgetId: "inv-value-chart", size: "lg" },
    ],
  },
  {
    id: "default",
    name: "Default ops board",
    description: "Balanced operations dashboard",
    layout: DEFAULT_LAYOUT,
  },
];
