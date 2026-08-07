import { useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  Play,
  RotateCcw,
  ScanLine,
  Sparkles,
  Truck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { AvailabilityDot } from "@/components/status";
import {
  DEMO_AS_OF,
  DEMO_AS_OF_LABEL,
  aiSampleQuestions,
  inventoryValueYtd,
  kpis,
  locationTree,
  stockLossData,
  type Part,
  type PurchaseOrder,
  type SalesOrder,
} from "@/data/mock";
import { formatCurrency, cn } from "@/lib/utils";
import {
  useAppStore,
  type QuickFixResult,
} from "@/store/app-store";
import {
  resolveConfig,
  type WidgetConfig,
  type WidgetId,
  type WidgetSortBy,
  type WidgetStatusFilter,
} from "@/lib/widgets/catalog";

const pieColors = [
  "var(--color-primary)",
  "var(--color-warning)",
  "var(--color-danger)",
  "var(--color-fg-subtle)",
];

type Severity = "blocked" | "at-risk" | "watch";

type Blocker = {
  id: string;
  severity: Severity;
  kind: string;
  title: string;
  detail: string;
  owner: string;
  ownerInitials: string;
  ownerRole: string;
  actionLabel: string;
  run: () => void;
};

const severityMeta: Record<
  Severity,
  { label: string; badge: "danger" | "warning" | "muted"; bar: string }
> = {
  blocked: { label: "Blocked", badge: "danger", bar: "bg-danger" },
  "at-risk": { label: "At risk", badge: "warning", bar: "bg-warning" },
  watch: { label: "Watch", badge: "muted", bar: "bg-fg-subtle" },
};

const PRIORITY_RANK: Record<string, number> = {
  Rush: 0,
  High: 1,
  Normal: 2,
  Low: 3,
};

function notifyFix(result: QuickFixResult) {
  if (result.ok) toast.success(result.message);
  else toast.error(result.message);
}

function filterSalesOrders(
  list: SalesOrder[],
  filter: WidgetStatusFilter,
): SalesOrder[] {
  switch (filter) {
    case "blocked":
      return list.filter((s) => s.shortPick);
    case "rush":
      return list.filter(
        (s) => s.priority === "Rush" || s.priority === "High",
      );
    case "open":
      return list.filter((s) => s.status !== "Shipped");
    case "issued":
      return list.filter((s) => s.status === "Issued");
    case "packed":
      return list.filter((s) => s.status === "Packed");
    case "critical":
      return list.filter((s) => s.shortPick || s.priority === "Rush");
    default:
      return list;
  }
}

function sortSalesOrders(
  list: SalesOrder[],
  sortBy: WidgetSortBy,
  dir: "asc" | "desc",
): SalesOrder[] {
  if (sortBy === "default") return list;
  const mul = dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case "priority":
        cmp =
          (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
        // priority rank is already low=first; invert mul so desc = Rush first
        return dir === "desc" ? cmp : -cmp;
      case "due":
        cmp = a.dueDate.localeCompare(b.dueDate);
        break;
      case "value":
        cmp = a.value - b.value;
        break;
      case "status":
        cmp = a.status.localeCompare(b.status);
        break;
      case "name":
        cmp = a.number.localeCompare(b.number);
        break;
      default:
        return 0;
    }
    return cmp * mul;
  });
}

function filterParts(list: Part[], filter: WidgetStatusFilter): Part[] {
  switch (filter) {
    case "critical":
      return list.filter((p) => p.status === "critical");
    case "blocked":
      return list.filter(
        (p) => p.status === "critical" || p.status === "low",
      );
    case "open":
      return list.filter((p) => p.status !== "ok");
    default:
      return list;
  }
}

function sortParts(
  list: Part[],
  sortBy: WidgetSortBy,
  dir: "asc" | "desc",
): Part[] {
  if (sortBy === "default") return list;
  const mul = dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case "value":
        cmp = a.unitCost * a.onHand - b.unitCost * b.onHand;
        break;
      case "name":
        cmp = a.partNumber.localeCompare(b.partNumber);
        break;
      case "status":
        cmp = a.status.localeCompare(b.status);
        break;
      case "priority":
        cmp = a.available - b.available;
        break;
      default:
        return 0;
    }
    return cmp * mul;
  });
}

function filterPurchaseOrders(
  list: PurchaseOrder[],
  filter: WidgetStatusFilter,
): PurchaseOrder[] {
  switch (filter) {
    case "blocked":
    case "critical":
      return list.filter(
        (p) => p.status !== "Received" && p.expectedDate <= DEMO_AS_OF,
      );
    case "open":
      return list.filter((p) => p.status !== "Received");
    default:
      return list;
  }
}

function sortPurchaseOrders(
  list: PurchaseOrder[],
  sortBy: WidgetSortBy,
  dir: "asc" | "desc",
): PurchaseOrder[] {
  if (sortBy === "default") return list;
  const mul = dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case "due":
        cmp = a.expectedDate.localeCompare(b.expectedDate);
        break;
      case "value":
        cmp = a.value - b.value;
        break;
      case "name":
        cmp = a.number.localeCompare(b.number);
        break;
      case "status":
        cmp = a.status.localeCompare(b.status);
        break;
      default:
        return 0;
    }
    return cmp * mul;
  });
}

function useOpsData() {
  const salesOrders = useAppStore((s) => s.salesOrders);
  const purchaseOrders = useAppStore((s) => s.purchaseOrders);
  const parts = useAppStore((s) => s.parts);
  const setModule = useAppStore((s) => s.setModule);
  const setLlmOpen = useAppStore((s) => s.setLlmOpen);
  const setTeamsOpen = useAppStore((s) => s.setTeamsOpen);
  const clearShortPicks = useAppStore((s) => s.clearShortPicks);
  const receiveDueDock = useAppStore((s) => s.receiveDueDock);
  const restockCritical = useAppStore((s) => s.restockCritical);
  const stageReadyToShip = useAppStore((s) => s.stageReadyToShip);
  const startOpenPicks = useAppStore((s) => s.startOpenPicks);
  const markSoStatus = useAppStore((s) => s.markSoStatus);
  const restoreDemoData = useAppStore((s) => s.restoreDemoData);
  const dataSource = useAppStore((s) => s.dataSource);
  const fishbowl = useAppStore((s) => s.fishbowl);
  const teamsAuth = useAppStore((s) => s.teamsAuth);

  const blockers = useMemo(
    () =>
      buildBlockers({
        salesOrders,
        purchaseOrders,
        parts,
        clearShortPicks,
        receiveDueDock,
        restockCritical,
        stageReadyToShip,
        markSoStatus,
        setModule,
        setTeamsOpen,
      }),
    [
      salesOrders,
      purchaseOrders,
      parts,
      clearShortPicks,
      receiveDueDock,
      restockCritical,
      stageReadyToShip,
      markSoStatus,
      setModule,
      setTeamsOpen,
    ],
  );

  return {
    salesOrders,
    purchaseOrders,
    parts,
    blockers,
    setModule,
    setLlmOpen,
    setTeamsOpen,
    clearShortPicks,
    receiveDueDock,
    restockCritical,
    stageReadyToShip,
    startOpenPicks,
    markSoStatus,
    restoreDemoData,
    dataSource,
    fishbowl,
    teamsAuth,
  };
}

function buildBlockers(args: {
  salesOrders: SalesOrder[];
  purchaseOrders: PurchaseOrder[];
  parts: Part[];
  clearShortPicks: (soId?: string) => QuickFixResult;
  receiveDueDock: (poId?: string) => QuickFixResult;
  restockCritical: (partId?: string) => QuickFixResult;
  stageReadyToShip: (soId?: string) => QuickFixResult;
  markSoStatus: (id: string, status: SalesOrder["status"]) => void;
  setModule: (m: "sales" | "purchasing" | "inventory") => void;
  setTeamsOpen: (v: boolean) => void;
}): Blocker[] {
  const {
    salesOrders,
    purchaseOrders,
    parts,
    clearShortPicks,
    receiveDueDock,
    restockCritical,
    stageReadyToShip,
    markSoStatus,
    setModule,
    setTeamsOpen,
  } = args;

  const list: Blocker[] = [];

  for (const so of salesOrders.filter(
    (s) =>
      s.shortPick &&
      (s.status === "Issued" ||
        s.status === "Picking" ||
        s.status === "Entered"),
  )) {
    const isRush = so.priority === "Rush" || so.priority === "High";
    list.push({
      id: `short-${so.id}`,
      severity: isRush || so.dueDate <= DEMO_AS_OF ? "blocked" : "at-risk",
      kind: "Short pick",
      title: `${so.number} cannot finish pick`,
      detail: `${so.customer} · due ${so.dueDate} · ${so.priority} · ${so.status}`,
      owner: "Jordan Lee",
      ownerInitials: "JL",
      ownerRole: "Picker",
      actionLabel: "Clear short",
      run: () => notifyFix(clearShortPicks(so.id)),
    });
  }

  for (const p of parts.filter((x) => x.status === "critical").slice(0, 4)) {
    list.push({
      id: `crit-${p.id}`,
      severity: "blocked",
      kind: "Critical stock",
      title: `${p.partNumber} below safety stock`,
      detail: `${p.description} · ${p.available} avail / ROP ${p.reorderPoint} · ${p.location}`,
      owner: "Sam Ortiz",
      ownerInitials: "SO",
      ownerRole: "Inventory",
      actionLabel: "Restock now",
      run: () => notifyFix(restockCritical(p.id)),
    });
  }

  for (const po of purchaseOrders.filter(
    (p) => p.status !== "Received" && p.expectedDate <= DEMO_AS_OF,
  )) {
    list.push({
      id: `dock-${po.id}`,
      severity: po.expectedDate < DEMO_AS_OF ? "blocked" : "at-risk",
      kind: "Dock waiting",
      title: `${po.number} needs receive`,
      detail: `${po.vendor} · expected ${po.expectedDate} · ${po.receivedPct}% in`,
      owner: "Priya Nair",
      ownerInitials: "PN",
      ownerRole: "Receiving",
      actionLabel: "Receive all",
      run: () => notifyFix(receiveDueDock(po.id)),
    });
  }

  for (const so of salesOrders.filter(
    (s) =>
      s.priority === "Rush" &&
      s.status !== "Shipped" &&
      s.dueDate <= DEMO_AS_OF &&
      !s.shortPick,
  )) {
    const packed = so.status === "Packed";
    const issued = so.status === "Issued";
    list.push({
      id: `rush-${so.id}`,
      severity: "at-risk",
      kind: "Rush due",
      title: `${so.number} rush still open`,
      detail: `${so.customer} · due ${so.dueDate} · ${so.status} · not short`,
      owner: "Maya Chen",
      ownerInitials: "MC",
      ownerRole: "Floor lead",
      actionLabel: packed ? "Ship now" : issued ? "Start pick" : "Advance pack",
      run: () => {
        if (packed) {
          notifyFix(stageReadyToShip(so.id));
        } else if (issued) {
          markSoStatus(so.id, "Picking");
          toast.success(`Started pick on ${so.number}`);
        } else if (so.status === "Picking") {
          markSoStatus(so.id, "Packed");
          toast.success(`Packed ${so.number} — ready to stage`);
        } else if (so.status === "Entered") {
          markSoStatus(so.id, "Issued");
          toast.success(`Issued ${so.number} to the floor`);
        } else {
          setModule("sales");
          toast.message(`Open ${so.number} in Sales`);
        }
      },
    });
  }

  for (const p of parts.filter((x) => x.status === "low").slice(0, 2)) {
    list.push({
      id: `low-${p.id}`,
      severity: "watch",
      kind: "Low stock",
      title: `${p.partNumber} near reorder`,
      detail: `${p.description} · ${p.available} avail / ROP ${p.reorderPoint}`,
      owner: "Sam Ortiz",
      ownerInitials: "SO",
      ownerRole: "Inventory",
      actionLabel: "Restock",
      run: () => notifyFix(restockCritical(p.id)),
    });
  }

  if (list.some((b) => b.severity === "blocked")) {
    list.push({
      id: "coord-teams",
      severity: "watch",
      kind: "Coordinate",
      title: "Ping #warehouse-ops on blocked picks",
      detail: "Share short-pick list with receiving + inventory before cutoff",
      owner: "Maya Chen",
      ownerInitials: "MC",
      ownerRole: "Floor lead",
      actionLabel: "Open Teams",
      run: () => {
        setTeamsOpen(true);
        toast.message("Teams panel open — share the blocked list");
      },
    });
  }

  const order: Record<Severity, number> = {
    blocked: 0,
    "at-risk": 1,
    watch: 2,
  };
  return list.sort((a, b) => order[a.severity] - order[b.severity]);
}

function rowClass(density: WidgetConfig["density"]) {
  return density === "compact" ? "py-1.5 text-xs" : "py-2 text-sm";
}

export function WidgetBody({
  widgetId,
  config: configProp,
}: {
  widgetId: WidgetId;
  config?: Partial<WidgetConfig> | null;
}) {
  const cfg = resolveConfig(configProp);
  const limit = cfg.rowLimit;
  const density = cfg.density;
  const rc = rowClass(density);
  const d = useOpsData();
  const [partQuery, setPartQuery] = useState("");

  const blockedCount = d.blockers.filter((b) => b.severity === "blocked").length;
  const atRiskCount = d.blockers.filter((b) => b.severity === "at-risk").length;

  const shortPicks = useMemo(
    () =>
      sortSalesOrders(
        filterSalesOrders(
          d.salesOrders.filter((s) => s.shortPick && s.status !== "Shipped"),
          cfg.statusFilter === "all" ? "all" : cfg.statusFilter,
        ),
        cfg.sortBy,
        cfg.sortDir,
      ),
    [d.salesOrders, cfg.statusFilter, cfg.sortBy, cfg.sortDir],
  );

  const dockWaiting = useMemo(
    () =>
      sortPurchaseOrders(
        filterPurchaseOrders(
          d.purchaseOrders.filter(
            (p) => p.status !== "Received" && p.expectedDate <= DEMO_AS_OF,
          ),
          cfg.statusFilter,
        ),
        cfg.sortBy,
        cfg.sortDir,
      ),
    [d.purchaseOrders, cfg.statusFilter, cfg.sortBy, cfg.sortDir],
  );

  const readyToShip = useMemo(
    () =>
      sortSalesOrders(
        filterSalesOrders(
          d.salesOrders.filter((s) => s.status === "Packed"),
          cfg.statusFilter === "all" ? "packed" : cfg.statusFilter,
        ),
        cfg.sortBy,
        cfg.sortDir,
      ),
    [d.salesOrders, cfg.statusFilter, cfg.sortBy, cfg.sortDir],
  );

  const criticalParts = useMemo(
    () =>
      sortParts(
        filterParts(
          d.parts.filter((p) => p.status === "critical" || p.status === "low"),
          cfg.statusFilter === "all" ? "critical" : cfg.statusFilter,
        ).filter((p) =>
          cfg.statusFilter === "all" ? p.status === "critical" : true,
        ),
        cfg.sortBy,
        cfg.sortDir,
      ),
    [d.parts, cfg.statusFilter, cfg.sortBy, cfg.sortDir],
  );

  const issuedClear = d.salesOrders.filter(
    (s) => s.status === "Issued" && !s.shortPick,
  );

  const openSOs = useMemo(
    () =>
      sortSalesOrders(
        filterSalesOrders(
          d.salesOrders.filter((s) => s.status !== "Shipped"),
          cfg.statusFilter,
        ),
        cfg.sortBy,
        cfg.sortDir,
      ),
    [d.salesOrders, cfg.statusFilter, cfg.sortBy, cfg.sortDir],
  );

  const openPOs = useMemo(
    () =>
      sortPurchaseOrders(
        filterPurchaseOrders(
          d.purchaseOrders.filter((p) => p.status !== "Received"),
          cfg.statusFilter,
        ),
        cfg.sortBy,
        cfg.sortDir,
      ),
    [d.purchaseOrders, cfg.statusFilter, cfg.sortBy, cfg.sortDir],
  );

  const picks = useMemo(
    () =>
      sortSalesOrders(
        filterSalesOrders(
          d.salesOrders.filter(
            (s) => s.status === "Issued" || s.status === "Picking",
          ),
          cfg.statusFilter,
        ),
        cfg.sortBy,
        cfg.sortDir,
      ),
    [d.salesOrders, cfg.statusFilter, cfg.sortBy, cfg.sortDir],
  );

  const entered = useMemo(
    () =>
      sortSalesOrders(
        d.salesOrders.filter((s) => s.status === "Entered"),
        cfg.sortBy,
        cfg.sortDir,
      ),
    [d.salesOrders, cfg.sortBy, cfg.sortDir],
  );

  const inventoryRows = useMemo(
    () =>
      sortParts(
        filterParts(d.parts, cfg.statusFilter),
        cfg.sortBy,
        cfg.sortDir,
      ),
    [d.parts, cfg.statusFilter, cfg.sortBy, cfg.sortDir],
  );

  const blockersShown = useMemo(() => {
    let list = d.blockers;
    if (cfg.statusFilter === "blocked") {
      list = list.filter((b) => b.severity === "blocked");
    } else if (cfg.statusFilter === "rush" || cfg.statusFilter === "critical") {
      list = list.filter(
        (b) => b.severity === "blocked" || b.severity === "at-risk",
      );
    }
    return list.slice(0, limit);
  }, [d.blockers, cfg.statusFilter, limit]);

  const firstBlocked = d.blockers.find((b) => b.severity === "blocked");

  const openAssistant = (prompt?: string) => {
    d.setLlmOpen(true);
    if (prompt) {
      window.dispatchEvent(
        new CustomEvent("ops-ai-ask", { detail: { prompt } }),
      );
    }
  };

  const runBulk = (fn: () => QuickFixResult) => notifyFix(fn());

  const matchedParts = useMemo(() => {
    const q = partQuery.trim().toLowerCase();
    if (!q) return d.parts.slice(0, limit);
    return d.parts
      .filter(
        (p) =>
          p.partNumber.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      )
      .slice(0, limit);
  }, [d.parts, partQuery, limit]);

  const vendorRows = useMemo(() => {
    const map = new Map<string, { name: string; open: number; value: number }>();
    for (const po of openPOs) {
      const cur = map.get(po.vendor) ?? {
        name: po.vendor,
        open: 0,
        value: 0,
      };
      cur.open += 1;
      cur.value += po.value;
      map.set(po.vendor, cur);
    }
    let rows = [...map.values()];
    if (cfg.sortBy === "value") {
      rows.sort((a, b) =>
        cfg.sortDir === "asc" ? a.value - b.value : b.value - a.value,
      );
    } else if (cfg.sortBy === "name") {
      rows.sort((a, b) =>
        cfg.sortDir === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name),
      );
    } else {
      rows.sort((a, b) => b.open - a.open);
    }
    return rows.slice(0, limit);
  }, [openPOs, cfg.sortBy, cfg.sortDir, limit]);

  const customerRows = useMemo(() => {
    const map = new Map<
      string,
      { name: string; open: number; value: number }
    >();
    for (const so of openSOs) {
      const cur = map.get(so.customer) ?? {
        name: so.customer,
        open: 0,
        value: 0,
      };
      cur.open += 1;
      cur.value += so.value;
      map.set(so.customer, cur);
    }
    let rows = [...map.values()];
    if (cfg.sortBy === "value") {
      rows.sort((a, b) =>
        cfg.sortDir === "asc" ? a.value - b.value : b.value - a.value,
      );
    } else {
      rows.sort((a, b) => b.open - a.open);
    }
    return rows.slice(0, limit);
  }, [openSOs, cfg.sortBy, cfg.sortDir, limit]);

  const workOrders = useMemo(
    () =>
      d.parts
        .filter((p) => p.abc === "A")
        .slice(0, Math.max(limit, 5))
        .map((p, i) => ({
          id: `wo-${p.id}`,
          number: `WO-${2200 + i}`,
          part: p.partNumber,
          status: i % 3 === 0 ? "Released" : i % 3 === 1 ? "Started" : "Entered",
          qty: 10 + i * 4,
        }))
        .slice(0, limit),
    [d.parts, limit],
  );

  switch (widgetId) {
    case "pulse":
      return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <PulseMini
            label="Blocked now"
            value={String(blockedCount)}
            tone="danger"
            hint="Cannot ship / pick / receive"
            compact={density === "compact"}
          />
          <PulseMini
            label="At risk"
            value={String(atRiskCount)}
            tone="warning"
            hint="Due soon or partial"
            compact={density === "compact"}
          />
          <PulseMini
            label="Short picks"
            value={String(shortPicks.length)}
            tone="danger"
            hint="Shortage on open SOs"
            compact={density === "compact"}
          />
          <PulseMini
            label="Ready to ship"
            value={String(readyToShip.length)}
            tone="success"
            hint="Packed · stage dock"
            compact={density === "compact"}
          />
        </div>
      );

    case "blockers":
      return (
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-fg-muted">
              {blockedCount} blocked · {atRiskCount} at risk ·{" "}
              {dockWaiting.length} dock ·{" "}
              {d.parts.filter((p) => p.status === "critical").length} critical
              SKUs
              {cfg.statusFilter !== "all" ? ` · filter: ${cfg.statusFilter}` : ""}
            </p>
            {firstBlocked && (
              <Button size="sm" onClick={firstBlocked.run}>
                Fix top item
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {blockersShown.length === 0 && (
              <li className="flex flex-col items-start gap-2 px-3 py-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2 text-sm text-fg-muted">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Nothing blocked for {DEMO_AS_OF_LABEL}
                </div>
                {d.dataSource === "demo" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      d.restoreDemoData();
                      toast.message("Demo data restored");
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset demo
                  </Button>
                )}
              </li>
            )}
            {blockersShown.map((b) => {
              const meta = severityMeta[b.severity];
              return (
                <li
                  key={b.id}
                  className={cn(
                    "flex flex-col gap-2 px-3 sm:flex-row sm:items-center sm:gap-3",
                    density === "compact" ? "py-2" : "py-3",
                  )}
                >
                  <div
                    className={cn(
                      "hidden h-10 w-1 shrink-0 rounded-full sm:block",
                      meta.bar,
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                      <Badge variant={meta.badge}>{meta.label}</Badge>
                      <span className="text-[10px] font-medium uppercase tracking-wide text-fg-subtle">
                        {b.kind}
                      </span>
                    </div>
                    <div className="truncate text-sm font-semibold text-fg">
                      {b.title}
                    </div>
                    <div className="truncate text-xs text-fg-muted">
                      {b.detail}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:w-[140px]">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-muted text-[10px] font-semibold text-primary">
                      {b.ownerInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 truncate text-xs font-semibold text-fg">
                        <UserRound className="h-3 w-3 text-fg-subtle" />
                        {b.owner}
                      </div>
                      <div className="truncate text-[10px] text-fg-muted">
                        {b.ownerRole}
                      </div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={b.severity === "blocked" ? "default" : "outline"}
                    className="w-full shrink-0 sm:w-auto"
                    onClick={b.run}
                  >
                    {b.actionLabel}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      );

    case "quick-fix":
      return (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={shortPicks.length === 0}
            onClick={() => runBulk(() => d.clearShortPicks())}
          >
            <ClipboardList className="h-4 w-4" />
            Clear short picks
            {shortPicks.length > 0 && (
              <CountPill tone="danger">{shortPicks.length}</CountPill>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={dockWaiting.length === 0}
            onClick={() => runBulk(() => d.receiveDueDock())}
          >
            <Truck className="h-4 w-4" />
            Receive dock
            {dockWaiting.length > 0 && (
              <CountPill tone="warning">{dockWaiting.length}</CountPill>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={criticalParts.length === 0}
            onClick={() => runBulk(() => d.restockCritical())}
          >
            <ScanLine className="h-4 w-4" />
            Restock critical
            {criticalParts.length > 0 && (
              <CountPill tone="danger">{criticalParts.length}</CountPill>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={readyToShip.length === 0}
            onClick={() => runBulk(() => d.stageReadyToShip())}
          >
            <PackageCheck className="h-4 w-4" />
            Stage ready-to-ship
            {readyToShip.length > 0 && (
              <CountPill tone="success">{readyToShip.length}</CountPill>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={issuedClear.length === 0}
            onClick={() => runBulk(() => d.startOpenPicks())}
          >
            <Play className="h-4 w-4" />
            Start open picks
            {issuedClear.length > 0 && (
              <CountPill tone="primary">{issuedClear.length}</CountPill>
            )}
          </Button>
          {d.dataSource === "demo" && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                d.restoreDemoData();
                toast.message("Demo data restored");
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Reset demo
            </Button>
          )}
        </div>
      );

    case "ops-ai":
      return (
        <div className="rounded-lg border border-primary/25 bg-primary-muted/40 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-fg">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-fg">Ops Assistant</div>
                <p className="text-xs text-fg-muted">
                  Ask who owns a blocker or how to clear it
                </p>
              </div>
            </div>
            <Button size="sm" onClick={() => openAssistant()}>
              Open chat
            </Button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {["What is blocked today?", ...aiSampleQuestions.slice(0, 4)].map(
              (q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => openAssistant(q)}
                  className="shrink-0 rounded-full border border-border bg-bg-elevated px-3 py-1.5 text-left text-[11px] font-medium text-fg transition-colors hover:border-primary hover:bg-primary-muted hover:text-primary"
                >
                  {q}
                </button>
              ),
            )}
          </div>
        </div>
      );

    case "open-sales":
      return (
        <div>
          <ListTile empty="No open sales orders">
            {openSOs.slice(0, limit).map((s) => (
              <li key={s.id} className={cn("flex items-center gap-2", rc)}>
                <AvailabilityDot state={s.shortPick ? "red" : "green"} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{s.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {s.customer} · {s.status}
                    {s.shortPick ? " · short" : ""}
                  </div>
                </div>
                <span className="tabular text-xs font-medium">
                  {formatCurrency(s.value)}
                </span>
              </li>
            ))}
          </ListTile>
          <div className="mt-2">
            <ActionChip
              label="Open Sales Orders"
              onClick={() => d.setModule("sales")}
            />
          </div>
        </div>
      );

    case "open-pos":
      return (
        <div>
          <ListTile empty="No open POs">
            {openPOs.slice(0, limit).map((p) => (
              <li key={p.id} className={cn("flex items-center gap-2", rc)}>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {p.vendor} · exp {p.expectedDate}
                    {p.expectedDate <= DEMO_AS_OF ? " · due" : ""}
                  </div>
                </div>
                <span className="text-xs text-fg-muted">{p.receivedPct}%</span>
              </li>
            ))}
          </ListTile>
          <div className="mt-2">
            <ActionChip
              label="Open Purchase Orders"
              onClick={() => d.setModule("purchasing")}
            />
          </div>
        </div>
      );

    case "active-picks":
      return (
        <ListTile empty="No active picks">
          {picks.slice(0, limit).map((s) => (
            <li key={s.id} className={cn("flex items-center gap-2", rc)}>
              <AvailabilityDot
                state={
                  s.shortPick
                    ? "red"
                    : s.priority === "Rush"
                      ? "orange"
                      : "green"
                }
              />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{s.number}</div>
                <div className="truncate text-xs text-fg-muted">
                  Due {s.dueDate} · {s.priority}
                  {s.shortPick ? " · BLOCKED" : ""}
                </div>
              </div>
            </li>
          ))}
        </ListTile>
      );

    case "short-picks":
      return (
        <div>
          <ListTile empty="No short picks">
            {shortPicks.slice(0, limit).map((s) => (
              <li
                key={s.id}
                className={cn("flex items-center justify-between gap-2", rc)}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{s.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {s.customer} · {s.status}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => notifyFix(d.clearShortPicks(s.id))}
                >
                  Clear
                </Button>
              </li>
            ))}
          </ListTile>
          {shortPicks.length > 0 && (
            <div className="mt-2">
              <Button
                size="sm"
                className="w-full"
                onClick={() => runBulk(() => d.clearShortPicks())}
              >
                Clear all short picks
              </Button>
            </div>
          )}
        </div>
      );

    case "ready-to-ship":
    case "shipping-queue":
      return (
        <div>
          <ListTile empty="Nothing packed">
            {readyToShip.slice(0, limit).map((s) => (
              <li
                key={s.id}
                className={cn("flex items-center justify-between gap-2", rc)}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{s.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {s.customer} · {formatCurrency(s.value)}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => notifyFix(d.stageReadyToShip(s.id))}
                >
                  Ship
                </Button>
              </li>
            ))}
          </ListTile>
          {readyToShip.length > 0 && (
            <div className="mt-2">
              <Button
                size="sm"
                className="w-full"
                onClick={() => runBulk(() => d.stageReadyToShip())}
              >
                Stage all ready-to-ship
              </Button>
            </div>
          )}
        </div>
      );

    case "receiving-queue":
      return (
        <div>
          <ListTile empty="Dock is clear">
            {dockWaiting.slice(0, limit).map((p) => (
              <li
                key={p.id}
                className={cn("flex items-center justify-between gap-2", rc)}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{p.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {p.vendor} · exp {p.expectedDate}
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => notifyFix(d.receiveDueDock(p.id))}
                >
                  Receive
                </Button>
              </li>
            ))}
          </ListTile>
          {dockWaiting.length > 0 && (
            <div className="mt-2">
              <Button
                size="sm"
                className="w-full"
                onClick={() => runBulk(() => d.receiveDueDock())}
              >
                Receive all due dock
              </Button>
            </div>
          )}
        </div>
      );

    case "critical-stock":
      return (
        <div>
          <ListTile empty="No critical SKUs">
            {criticalParts.slice(0, limit).map((p) => (
              <li
                key={p.id}
                className={cn("flex items-center justify-between gap-2", rc)}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{p.partNumber}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {p.available} avail · ROP {p.reorderPoint} · {p.location}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => notifyFix(d.restockCritical(p.id))}
                >
                  Restock
                </Button>
              </li>
            ))}
          </ListTile>
        </div>
      );

    case "inventory-browser":
      return (
        <div>
          <ListTile empty="No parts">
            {inventoryRows.slice(0, limit).map((p) => (
              <li key={p.id} className={cn("flex items-center gap-2", rc)}>
                <AvailabilityDot
                  state={
                    p.status === "critical"
                      ? "red"
                      : p.status === "low"
                        ? "orange"
                        : "green"
                  }
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.partNumber}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {p.description}
                  </div>
                </div>
                <span className="tabular text-xs text-fg-muted">
                  {p.onHand} {p.uom}
                </span>
              </li>
            ))}
          </ListTile>
          <div className="mt-2">
            <ActionChip
              label="Full inventory"
              onClick={() => d.setModule("inventory")}
            />
          </div>
        </div>
      );

    case "part-search":
      return (
        <div className="space-y-2">
          <Input
            value={partQuery}
            onChange={(e) => setPartQuery(e.target.value)}
            placeholder="Part # or description…"
            className="h-9"
            aria-label="Search parts"
          />
          <ListTile empty="No matches">
            {matchedParts.map((p) => (
              <li key={p.id} className={cn("flex items-center gap-2", rc)}>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.partNumber}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {p.location} · {p.available} avail
                  </div>
                </div>
              </li>
            ))}
          </ListTile>
        </div>
      );

    case "locations": {
      const roots = locationTree ?? [];
      return (
        <ListTile empty="No locations">
          {roots.slice(0, limit).map((loc) => (
            <li key={loc.id} className={cn("flex items-center gap-2", rc)}>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{loc.name}</div>
                <div className="truncate text-xs text-fg-muted">
                  {loc.type} · {loc.skus} SKUs · {loc.qty} qty
                </div>
              </div>
            </li>
          ))}
        </ListTile>
      );
    }

    case "cycle-count":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Suggested A-class bins for today's count
          </p>
          <ListTile empty="Nothing queued">
            {criticalParts.slice(0, Math.min(3, limit)).map((p) => (
              <li key={p.id} className={cn("flex items-center gap-2", rc)}>
                <ClipboardList className="h-3.5 w-3.5 text-fg-subtle" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.location}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {p.partNumber} · on hand {p.onHand}
                  </div>
                </div>
                <Badge variant="muted">ABC {p.abc}</Badge>
              </li>
            ))}
            {d.parts
              .filter((p) => p.abc === "A" && p.status === "ok")
              .slice(0, Math.max(0, limit - Math.min(3, criticalParts.length)))
              .map((p) => (
                <li key={p.id} className={cn("flex items-center gap-2", rc)}>
                  <ClipboardList className="h-3.5 w-3.5 text-fg-subtle" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{p.location}</div>
                    <div className="truncate text-xs text-fg-muted">
                      {p.partNumber}
                    </div>
                  </div>
                  <Badge variant="muted">A</Badge>
                </li>
              ))}
          </ListTile>
        </div>
      );

    case "transfers":
      return (
        <div className="space-y-2 text-sm">
          <p className="text-xs text-fg-muted">
            Move stock between Main WH and Overflow to clear shorts
          </p>
          <Button
            size="sm"
            className="w-full"
            onClick={() => {
              d.setModule("locations");
              toast.message("Open locations to transfer bins");
            }}
          >
            Plan transfer
          </Button>
        </div>
      );

    case "work-orders":
      return (
        <ListTile empty="No open work orders">
          {workOrders.map((wo) => (
            <li key={wo.id} className={cn("flex items-center gap-2", rc)}>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{wo.number}</div>
                <div className="truncate text-xs text-fg-muted">
                  {wo.part} · qty {wo.qty}
                </div>
              </div>
              <Badge variant="muted">{wo.status}</Badge>
            </li>
          ))}
        </ListTile>
      );

    case "manufacturing-build":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Release next A-class builds for the floor
          </p>
          <Button
            size="sm"
            className="w-full"
            onClick={() => toast.success("Build WO-2200 released (demo)")}
          >
            Release next build
          </Button>
        </div>
      );

    case "bom":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Lookup assembly components (demo BOM)
          </p>
          <ul className="divide-y divide-border rounded-lg border border-border text-sm">
            {["Frame kit", "Drivetrain", "Brakes", "Wheels"].map((line) => (
              <li key={line} className={cn("px-3", rc)}>
                {line}
              </li>
            ))}
          </ul>
        </div>
      );

    case "issue-orders":
      return (
        <div>
          <ListTile empty="No entered orders">
            {entered.slice(0, limit).map((s) => (
              <li
                key={s.id}
                className={cn("flex items-center justify-between gap-2", rc)}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{s.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {s.customer}
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    d.markSoStatus(s.id, "Issued");
                    toast.success(`Issued ${s.number}`);
                  }}
                >
                  Issue
                </Button>
              </li>
            ))}
          </ListTile>
        </div>
      );

    case "create-po":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Draft PO from critical / low stock
          </p>
          <Button
            size="sm"
            className="w-full"
            onClick={() => {
              d.setModule("purchasing");
              toast.message("Open purchasing to create PO");
            }}
          >
            Create PO
          </Button>
        </div>
      );

    case "adjust-inventory":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Post cycle variance or qty correction
          </p>
          <Button
            size="sm"
            className="w-full"
            onClick={() => {
              d.setModule("inventory");
              toast.message("Open inventory to adjust qty");
            }}
          >
            Adjust qty
          </Button>
        </div>
      );

    case "rma":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Customer returns — inspect and restock
          </p>
          <Button
            size="sm"
            variant="outline"
            className="w-full"
            onClick={() => toast.message("RMA intake (demo)")}
          >
            New RMA
          </Button>
        </div>
      );

    case "vendors":
      return (
        <ListTile empty="No vendor activity">
          {vendorRows.map((v) => (
            <li
              key={v.name}
              className={cn("flex items-center justify-between gap-2", rc)}
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{v.name}</div>
                <div className="text-xs text-fg-muted">{v.open} open POs</div>
              </div>
              <span className="tabular text-xs font-medium">
                {formatCurrency(v.value)}
              </span>
            </li>
          ))}
        </ListTile>
      );

    case "customers":
      return (
        <ListTile empty="No open customers">
          {customerRows.map((c) => (
            <li
              key={c.name}
              className={cn("flex items-center justify-between gap-2", rc)}
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{c.name}</div>
                <div className="text-xs text-fg-muted">{c.open} open SOs</div>
              </div>
              <span className="tabular text-xs font-medium">
                {formatCurrency(c.value)}
              </span>
            </li>
          ))}
        </ListTile>
      );

    case "kpis":
      return (
        <div className="grid grid-cols-2 gap-2">
          <PulseMini
            label="Inv value"
            value={`$${(kpis.inventoryValue / 1_000_000).toFixed(2)}M`}
            tone="muted"
            hint="On hand"
            compact={density === "compact"}
          />
          <PulseMini
            label="Days on hand"
            value={String(kpis.avgDaysInInventory)}
            tone="muted"
            hint="Average"
            compact={density === "compact"}
          />
          <PulseMini
            label="Fill rate"
            value={`${kpis.fillRate}%`}
            tone="success"
            hint="YTD"
            compact={density === "compact"}
          />
          <PulseMini
            label="Open WOs"
            value={String(kpis.openWorkOrders)}
            tone="warning"
            hint="Manufacturing"
            compact={density === "compact"}
          />
        </div>
      );

    case "inv-value-chart":
      return (
        <div>
          <p className="mb-2 text-xs text-fg-muted">
            Jan–Aug 2026 · as of {DEMO_AS_OF_LABEL}
          </p>
          <div className={cn("w-full min-w-0", density === "compact" ? "h-36" : "h-44")}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={inventoryValueYtd}
                margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="invFillW" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--color-primary)"
                      stopOpacity={0.25}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--color-primary)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--color-border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="month"
                  interval={0}
                  tick={{ fontSize: 11, fill: "var(--color-fg-muted)" }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--color-fg-muted)" }}
                  width={36}
                  domain={[1, 1.55]}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  formatter={(value) => [
                    `$${Number(value).toFixed(2)}M`,
                    "Inv value",
                  ]}
                  labelFormatter={(label) => `${label} 2026`}
                  contentStyle={{
                    background: "var(--color-bg-elevated)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="var(--color-primary)"
                  fill="url(#invFillW)"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      );

    case "stock-loss-chart":
      return (
        <div>
          <p className="mb-2 text-xs text-fg-muted">August 2026 MTD ($k)</p>
          <div className={density === "compact" ? "h-28" : "h-36"}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockLossData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={density === "compact" ? 28 : 36}
                  outerRadius={density === "compact" ? 48 : 58}
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {stockLossData.map((_, i) => (
                    <Cell key={i} fill={pieColors[i % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--color-bg-elevated)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-1 space-y-1">
            {stockLossData.map((row, i) => (
              <li
                key={row.name}
                className="flex items-center justify-between text-xs text-fg-muted"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: pieColors[i % pieColors.length] }}
                  />
                  {row.name}
                </span>
                <span className="tabular font-medium text-fg">
                  ${row.value}k
                </span>
              </li>
            ))}
          </ul>
        </div>
      );

    case "reports":
      return (
        <div className="flex flex-wrap gap-1.5">
          {[
            "What is blocked today?",
            "Show items below reorder point",
            "Which picks can complete now?",
          ].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => openAssistant(q)}
              className="rounded-full border border-border bg-bg px-2.5 py-1 text-[11px] font-medium text-fg-muted hover:border-primary hover:text-primary"
            >
              {q}
            </button>
          ))}
        </div>
      );

    case "connections":
      return (
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-fg-muted">Fishbowl</span>
            <Badge variant={d.fishbowl.connected ? "success" : "muted"}>
              {d.fishbowl.connected ? "Live" : "Demo"}
            </Badge>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-fg-muted">Teams</span>
            <Badge variant={d.teamsAuth.connected ? "teams" : "muted"}>
              {d.teamsAuth.connected ? "Signed in" : "Demo"}
            </Badge>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="w-full"
            onClick={() => d.setModule("connections")}
          >
            Manage connections
          </Button>
        </div>
      );

    case "teams-link":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Coordinate shorts and dock with the floor
          </p>
          <Button
            size="sm"
            variant="teams"
            className="w-full"
            onClick={() => d.setTeamsOpen(true)}
          >
            Open Teams
          </Button>
        </div>
      );

    default:
      return (
        <div className="flex items-center gap-2 text-xs text-fg-muted">
          <AlertTriangle className="h-4 w-4" />
          Widget not available
        </div>
      );
  }
}

function PulseMini({
  label,
  value,
  tone,
  hint,
  compact,
}: {
  label: string;
  value: string;
  tone: "danger" | "warning" | "success" | "muted";
  hint: string;
  compact?: boolean;
}) {
  const valueTone =
    tone === "danger"
      ? "text-danger"
      : tone === "warning"
        ? "text-warning"
        : tone === "success"
          ? "text-success"
          : "text-fg";
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-bg",
        compact ? "p-2" : "p-3",
      )}
    >
      <div className="text-[11px] font-medium text-fg-muted">{label}</div>
      <div
        className={cn(
          "mt-0.5 font-semibold tabular tracking-tight",
          compact ? "text-xl" : "text-2xl",
          valueTone,
        )}
      >
        {value}
      </div>
      <div className="mt-0.5 text-[10px] text-fg-subtle">{hint}</div>
    </div>
  );
}

function CountPill({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "danger" | "warning" | "success" | "primary";
}) {
  const cls =
    tone === "danger"
      ? "bg-danger/15 text-danger"
      : tone === "warning"
        ? "bg-warning/20 text-warning"
        : tone === "success"
          ? "bg-success/15 text-success"
          : "bg-primary/15 text-primary";
  return (
    <span
      className={cn(
        "ml-0.5 rounded-full px-1.5 text-[10px] font-semibold tabular",
        cls,
      )}
    >
      {children}
    </span>
  );
}

function ListTile({
  children,
  empty,
}: {
  children: ReactNode;
  empty: string;
}) {
  const arr = Array.isArray(children) ? children : [children];
  const has = arr.some(Boolean) && arr.flat().filter(Boolean).length > 0;
  // children may be array of elements — count React nodes that are truthy
  const count = (Array.isArray(children) ? children : [children]).filter(
    Boolean,
  ).length;
  if (count === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-fg-muted">
        {empty}
      </div>
    );
  }
  // When map returns empty array, children is empty array
  if (Array.isArray(children) && children.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-fg-muted">
        {empty}
      </div>
    );
  }
  void has;
  return <ul className="divide-y divide-border">{children}</ul>;
}

function ActionChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button size="sm" variant="outline" className="w-full" onClick={onClick}>
      {label}
      <ArrowRight className="h-3.5 w-3.5" />
    </Button>
  );
}
