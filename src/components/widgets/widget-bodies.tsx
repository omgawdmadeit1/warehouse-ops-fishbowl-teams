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
import type { WidgetId } from "@/lib/widgets/catalog";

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

function notifyFix(result: QuickFixResult) {
  if (result.ok) toast.success(result.message);
  else toast.error(result.message);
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
        if (packed) notifyFix(stageReadyToShip(so.id));
        else if (issued) {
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
  const updatePartQty = useAppStore((s) => s.updatePartQty);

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
    updatePartQty,
    blockers,
  };
}

function PulseCard({
  label,
  value,
  tone,
  hint,
}: {
  label: string;
  value: string;
  tone: "danger" | "warning" | "success" | "muted";
  hint: string;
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
    <div className="rounded-lg border border-border bg-bg p-3">
      <div className="text-[11px] font-medium text-fg-muted">{label}</div>
      <div
        className={cn(
          "mt-1 text-2xl font-semibold tabular tracking-tight",
          valueTone,
        )}
      >
        {value}
      </div>
      <div className="mt-0.5 text-[10px] text-fg-subtle">{hint}</div>
    </div>
  );
}

function ListTile({
  children,
  empty,
}: {
  children: ReactNode;
  empty?: string;
}) {
  if (!children || (Array.isArray(children) && children.length === 0)) {
    return (
      <p className="py-4 text-center text-xs text-fg-muted">
        {empty ?? "Nothing here"}
      </p>
    );
  }
  return <ul className="divide-y divide-border">{children}</ul>;
}

function ActionChip({
  label,
  onClick,
  variant = "outline",
}: {
  label: string;
  onClick: () => void;
  variant?: "outline" | "default";
}) {
  return (
    <Button size="sm" variant={variant} className="w-full" onClick={onClick}>
      {label}
      <ArrowRight className="h-3.5 w-3.5" />
    </Button>
  );
}

export function WidgetBody({ widgetId }: { widgetId: WidgetId }) {
  const d = useOpsData();
  const [partQuery, setPartQuery] = useState("");

  const blockedCount = d.blockers.filter((b) => b.severity === "blocked").length;
  const atRiskCount = d.blockers.filter((b) => b.severity === "at-risk").length;
  const shortPicks = d.salesOrders.filter(
    (s) => s.shortPick && s.status !== "Shipped",
  );
  const dockWaiting = d.purchaseOrders.filter(
    (p) => p.status !== "Received" && p.expectedDate <= DEMO_AS_OF,
  );
  const readyToShip = d.salesOrders.filter((s) => s.status === "Packed");
  const criticalParts = d.parts.filter((p) => p.status === "critical");
  const issuedClear = d.salesOrders.filter(
    (s) => s.status === "Issued" && !s.shortPick,
  );
  const openSOs = d.salesOrders.filter((s) => s.status !== "Shipped");
  const openPOs = d.purchaseOrders.filter((p) => p.status !== "Received");
  const picks = d.salesOrders.filter(
    (s) => s.status === "Issued" || s.status === "Picking",
  );
  const entered = d.salesOrders.filter((s) => s.status === "Entered");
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
    if (!q) return d.parts.slice(0, 6);
    return d.parts
      .filter(
        (p) =>
          p.partNumber.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [d.parts, partQuery]);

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
    return [...map.values()].sort((a, b) => b.open - a.open).slice(0, 6);
  }, [openPOs]);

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
    return [...map.values()].sort((a, b) => b.open - a.open).slice(0, 6);
  }, [openSOs]);

  const workOrders = useMemo(
    () =>
      d.parts
        .filter((p) => p.abc === "A")
        .slice(0, 5)
        .map((p, i) => ({
          id: `wo-${p.id}`,
          number: `WO-${2200 + i}`,
          part: p.partNumber,
          status: i % 3 === 0 ? "Released" : i % 3 === 1 ? "Started" : "Entered",
          qty: 10 + i * 4,
        })),
    [d.parts],
  );

  const bomRows = useMemo(
    () =>
      d.parts
        .filter((p) => p.abc === "A")
        .slice(0, 4)
        .map((p, i) => ({
          assembly: p.partNumber,
          desc: p.description,
          components: 4 + (i % 5),
        })),
    [d.parts],
  );

  switch (widgetId) {
    case "pulse":
      return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <PulseCard
            label="Blocked now"
            value={String(blockedCount)}
            tone="danger"
            hint="Cannot ship / pick / receive"
          />
          <PulseCard
            label="At risk"
            value={String(atRiskCount)}
            tone="warning"
            hint="Due soon or partial"
          />
          <PulseCard
            label="Short picks"
            value={String(shortPicks.length)}
            tone="danger"
            hint="Shortage on open SOs"
          />
          <PulseCard
            label="Ready to ship"
            value={String(readyToShip.length)}
            tone="success"
            hint="Packed · stage dock"
          />
        </div>
      );

    case "blockers":
      return (
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-fg-muted">
              {blockedCount} blocked · {atRiskCount} at risk ·{" "}
              {dockWaiting.length} dock · {criticalParts.length} critical SKUs
            </p>
            {firstBlocked && (
              <Button size="sm" onClick={firstBlocked.run}>
                Fix top item
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {d.blockers.length === 0 && (
              <li className="flex flex-col items-start gap-3 px-3 py-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2 text-sm text-fg-muted">
                  <CheckCircle2 className="h-5 w-5 text-success" />
                  Nothing blocked for {DEMO_AS_OF_LABEL}. Floor is clear.
                </div>
                {d.dataSource === "demo" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      d.restoreDemoData();
                      toast.message("Demo data restored — blockers reloaded");
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset demo
                  </Button>
                )}
              </li>
            )}
            {d.blockers.map((b) => {
              const meta = severityMeta[b.severity];
              return (
                <li
                  key={b.id}
                  className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:gap-3"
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
              <span className="ml-0.5 rounded-full bg-danger/15 px-1.5 text-[10px] font-semibold tabular text-danger">
                {shortPicks.length}
              </span>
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
              <span className="ml-0.5 rounded-full bg-warning/20 px-1.5 text-[10px] font-semibold tabular text-warning">
                {dockWaiting.length}
              </span>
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
              <span className="ml-0.5 rounded-full bg-danger/15 px-1.5 text-[10px] font-semibold tabular text-danger">
                {criticalParts.length}
              </span>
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
              <span className="ml-0.5 rounded-full bg-success/15 px-1.5 text-[10px] font-semibold tabular text-success">
                {readyToShip.length}
              </span>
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
              <span className="ml-0.5 rounded-full bg-primary/15 px-1.5 text-[10px] font-semibold tabular text-primary">
                {issuedClear.length}
              </span>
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
            {openSOs.slice(0, 6).map((s) => (
              <li key={s.id} className="flex items-center gap-2 py-2 text-sm">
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
            {openPOs.slice(0, 6).map((p) => (
              <li key={p.id} className="flex items-center gap-2 py-2 text-sm">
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
          {picks.slice(0, 6).map((s) => (
            <li key={s.id} className="flex items-center gap-2 py-2 text-sm">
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
            {shortPicks.slice(0, 6).map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-2 py-2 text-sm"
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
                Clear all shorts ({shortPicks.length})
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
            {readyToShip.slice(0, 6).map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-2 py-2 text-sm"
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
                Stage all ({readyToShip.length})
              </Button>
            </div>
          )}
        </div>
      );

    case "receiving-queue":
      return (
        <div>
          <ListTile empty="Dock is clear">
            {dockWaiting.slice(0, 6).map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 py-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{p.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {p.vendor} · expected {p.expectedDate}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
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
                Receive all dock ({dockWaiting.length})
              </Button>
            </div>
          )}
        </div>
      );

    case "critical-stock":
      return (
        <div>
          <ListTile empty="No critical SKUs">
            {criticalParts.slice(0, 6).map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 py-2 text-sm"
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
          <ListTile>
            {d.parts.slice(0, 8).map((p) => (
              <li key={p.id} className="flex items-center gap-2 py-1.5 text-sm">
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
                  {p.available}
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
            aria-label="Search parts"
          />
          <ListTile empty="No matches">
            {matchedParts.map((p) => (
              <li key={p.id} className="flex items-center gap-2 py-1.5 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.partNumber}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {p.location} · {p.available} avail
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    d.setModule("inventory");
                    toast.message(`Opened inventory for ${p.partNumber}`);
                  }}
                >
                  Open
                </Button>
              </li>
            ))}
          </ListTile>
        </div>
      );

    case "locations": {
      const roots = locationTree ?? [];
      return (
        <div>
          <ListTile empty="No locations">
            {roots.slice(0, 5).map((loc) => (
              <li key={loc.id} className="py-2 text-sm">
                <div className="font-medium">{loc.name}</div>
                <div className="text-xs text-fg-muted">
                  {loc.type} · {loc.skus} SKUs · {loc.qty} units
                </div>
              </li>
            ))}
          </ListTile>
          <div className="mt-2">
            <ActionChip
              label="Location tree"
              onClick={() => d.setModule("locations")}
            />
          </div>
        </div>
      );
    }

    case "transfers":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Move stock between bins (Fishbowl Transfer Order).
          </p>
          <div className="rounded-lg border border-border bg-bg p-3 text-xs">
            <div className="font-medium text-fg">Suggested moves</div>
            <ul className="mt-2 space-y-1.5 text-fg-muted">
              {criticalParts.slice(0, 3).map((p) => (
                <li key={p.id}>
                  {p.partNumber}: Overflow → {p.locationGroup}
                </li>
              ))}
              {criticalParts.length === 0 && (
                <li>No urgent transfers needed</li>
              )}
            </ul>
          </div>
          <ActionChip
            label="Open locations"
            onClick={() => d.setModule("locations")}
          />
        </div>
      );

    case "cycle-count":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Count queue for A-items and critical SKUs.
          </p>
          <ListTile empty="No count tasks">
            {[...criticalParts, ...d.parts.filter((p) => p.abc === "A")]
              .slice(0, 5)
              .map((p) => (
                <li
                  key={`cc-${p.id}`}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{p.partNumber}</div>
                    <div className="truncate text-xs text-fg-muted">
                      {p.location} · on hand {p.onHand}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      d.updatePartQty(p.id, p.onHand);
                      toast.success(`Counted ${p.partNumber} — matched on hand`);
                    }}
                  >
                    Count OK
                  </Button>
                </li>
              ))}
          </ListTile>
        </div>
      );

    case "work-orders":
      return (
        <ListTile empty="No work orders">
          {workOrders.map((wo) => (
            <li key={wo.id} className="flex items-center gap-2 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{wo.number}</div>
                <div className="truncate text-xs text-fg-muted">
                  {wo.part} · qty {wo.qty} · {wo.status}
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
            Start or finish builds against open work orders.
          </p>
          {workOrders.slice(0, 3).map((wo) => (
            <div
              key={wo.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
            >
              <div className="min-w-0 text-sm">
                <div className="font-medium">{wo.number}</div>
                <div className="text-xs text-fg-muted">{wo.part}</div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  toast.success(
                    wo.status === "Started"
                      ? `Finished ${wo.number}`
                      : `Started ${wo.number}`,
                  )
                }
              >
                {wo.status === "Started" ? "Finish" : "Start"}
              </Button>
            </div>
          ))}
        </div>
      );

    case "bom":
      return (
        <ListTile empty="No BOMs">
          {bomRows.map((b) => (
            <li key={b.assembly} className="py-2 text-sm">
              <div className="font-medium">{b.assembly}</div>
              <div className="text-xs text-fg-muted">
                {b.desc} · {b.components} components
              </div>
            </li>
          ))}
        </ListTile>
      );

    case "vendors":
      return (
        <ListTile empty="No open vendor activity">
          {vendorRows.map((v) => (
            <li
              key={v.name}
              className="flex items-center justify-between py-2 text-sm"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{v.name}</div>
                <div className="text-xs text-fg-muted">{v.open} open POs</div>
              </div>
              <span className="tabular text-xs">
                {formatCurrency(v.value)}
              </span>
            </li>
          ))}
        </ListTile>
      );

    case "customers":
      return (
        <ListTile empty="No open customer activity">
          {customerRows.map((c) => (
            <li
              key={c.name}
              className="flex items-center justify-between py-2 text-sm"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{c.name}</div>
                <div className="text-xs text-fg-muted">{c.open} open SOs</div>
              </div>
              <span className="tabular text-xs">
                {formatCurrency(c.value)}
              </span>
            </li>
          ))}
        </ListTile>
      );

    case "issue-orders":
      return (
        <div>
          <ListTile empty="Nothing to issue">
            {entered.slice(0, 5).map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-2 py-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{s.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {s.customer}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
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
            Create or expedite purchase orders for critical stock.
          </p>
          <ActionChip
            label="Go to Purchasing"
            onClick={() => {
              d.setModule("purchasing");
              toast.message("Open Purchase Orders to create a PO");
            }}
          />
          {criticalParts[0] && (
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => {
                d.setModule("purchasing");
                toast.message(
                  `Suggested PO for ${criticalParts[0].partNumber}`,
                );
              }}
            >
              Expedite for {criticalParts[0].partNumber}
            </Button>
          )}
        </div>
      );

    case "adjust-inventory":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Adjust on-hand for a low or critical SKU.
          </p>
          {criticalParts.slice(0, 3).map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <div className="font-medium">{p.partNumber}</div>
                <div className="text-xs text-fg-muted">
                  On hand {p.onHand}
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  d.updatePartQty(p.id, p.reorderPoint * 2);
                  toast.success(`Adjusted ${p.partNumber} to 2× ROP`);
                }}
              >
                Adjust
              </Button>
            </div>
          ))}
          {criticalParts.length === 0 && (
            <p className="text-xs text-fg-muted">No critical adjustments needed</p>
          )}
        </div>
      );

    case "rma":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Return merchandise — demo queue for open customers.
          </p>
          <ListTile empty="No open RMAs">
            {customerRows.slice(0, 3).map((c, i) => (
              <li key={c.name} className="py-2 text-sm">
                <div className="font-medium">RMA-{4100 + i}</div>
                <div className="text-xs text-fg-muted">
                  {c.name} · awaiting inspection
                </div>
              </li>
            ))}
          </ListTile>
        </div>
      );

    case "kpis":
      return (
        <div className="grid grid-cols-2 gap-2">
          <PulseCard
            label="Inv value"
            value={`$${(kpis.inventoryValue / 1_000_000).toFixed(2)}M`}
            tone="muted"
            hint="Total inventory"
          />
          <PulseCard
            label="Days on hand"
            value={String(kpis.avgDaysInInventory)}
            tone="muted"
            hint="Average"
          />
          <PulseCard
            label="Fill rate"
            value={`${kpis.fillRate}%`}
            tone="success"
            hint="Order fill"
          />
          <PulseCard
            label="Open SOs"
            value={String(openSOs.length)}
            tone="warning"
            hint="Not shipped"
          />
        </div>
      );

    case "inv-value-chart":
      return (
        <div>
          <p className="mb-2 text-xs text-fg-muted">
            Jan–Aug 2026 · as of {DEMO_AS_OF_LABEL}
          </p>
          <div className="h-44 w-full min-w-0">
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
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockLossData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={36}
                  outerRadius={56}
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
                    style={{ background: pieColors[i] }}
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
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            "Inventory valuation",
            "Open SO aging",
            "PO receiving",
            "Stock status",
            "Pick performance",
            "Vendor scorecard",
          ].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => toast.message(`${r} — open in Reports (demo)`)}
              className="rounded-lg border border-border bg-bg px-3 py-2 text-left text-xs font-medium text-fg transition-colors hover:border-primary hover:bg-primary-muted"
            >
              {r}
            </button>
          ))}
        </div>
      );

    case "connections":
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
            <div>
              <div className="text-sm font-medium">Fishbowl</div>
              <div className="text-xs text-fg-muted">
                {d.fishbowl.connected
                  ? d.fishbowl.userFullName ?? "Connected"
                  : "Demo data"}
              </div>
            </div>
            <Badge variant={d.fishbowl.connected ? "success" : "muted"}>
              {d.fishbowl.connected ? "Live" : "Demo"}
            </Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
            <div>
              <div className="text-sm font-medium">Teams</div>
              <div className="text-xs text-fg-muted">
                {d.teamsAuth.connected
                  ? d.teamsAuth.displayName
                  : "Not signed in"}
              </div>
            </div>
            <Badge variant={d.teamsAuth.connected ? "teams" : "muted"}>
              {d.teamsAuth.connected ? "Live" : "Off"}
            </Badge>
          </div>
          <ActionChip
            label="Manage connections"
            onClick={() => d.setModule("connections")}
          />
        </div>
      );

    case "teams-link":
      return (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">
            Coordinate shorts and dock delays in #warehouse-ops.
          </p>
          <Button
            size="sm"
            variant="teams"
            className="w-full"
            onClick={() => {
              d.setTeamsOpen(true);
              toast.message("Teams panel open");
            }}
          >
            Open Teams
          </Button>
        </div>
      );

    default:
      return (
        <div className="flex items-center gap-2 py-4 text-sm text-fg-muted">
          <AlertTriangle className="h-4 w-4" />
          Widget not implemented
        </div>
      );
  }
}
