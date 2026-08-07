import { useMemo, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Cable,
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  Play,
  ScanLine,
  Sparkles,
  Truck,
  UserRound,
  RotateCcw,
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
import { AvailabilityDot } from "@/components/status";
import {
  DEMO_AS_OF,
  DEMO_AS_OF_LABEL,
  aiSampleQuestions,
  inventoryValueYtd,
  kpis,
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
  blocked: {
    label: "Blocked",
    badge: "danger",
    bar: "bg-danger",
  },
  "at-risk": {
    label: "At risk",
    badge: "warning",
    bar: "bg-warning",
  },
  watch: {
    label: "Watch",
    badge: "muted",
    bar: "bg-fg-subtle",
  },
};

function notifyFix(result: QuickFixResult) {
  if (result.ok) {
    toast.success(result.message);
  } else {
    toast.error(result.message);
  }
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
      (s.status === "Issued" || s.status === "Picking" || s.status === "Entered"),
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

export function DashboardModule() {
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

  const blockedCount = blockers.filter((b) => b.severity === "blocked").length;
  const atRiskCount = blockers.filter((b) => b.severity === "at-risk").length;
  const shortPicks = salesOrders.filter(
    (s) => s.shortPick && s.status !== "Shipped",
  ).length;
  const dockWaiting = purchaseOrders.filter(
    (p) => p.status !== "Received" && p.expectedDate <= DEMO_AS_OF,
  ).length;
  const readyToShip = salesOrders.filter((s) => s.status === "Packed").length;
  const criticalParts = parts.filter((p) => p.status === "critical").length;
  const issuedClear = salesOrders.filter(
    (s) => s.status === "Issued" && !s.shortPick,
  ).length;

  const openSOs = salesOrders.filter((s) => s.status !== "Shipped").slice(0, 5);
  const openPOs = purchaseOrders
    .filter((p) => p.status !== "Received")
    .slice(0, 5);
  const picks = salesOrders
    .filter((s) => s.status === "Issued" || s.status === "Picking")
    .slice(0, 6);

  const openAssistant = (prompt?: string) => {
    setLlmOpen(true);
    if (prompt) {
      window.dispatchEvent(
        new CustomEvent("ops-ai-ask", { detail: { prompt } }),
      );
    }
  };

  const runBulk = (fn: () => QuickFixResult) => {
    notifyFix(fn());
  };

  const firstBlocked = blockers.find((b) => b.severity === "blocked");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-fg">
              What needs action today
            </h2>
            {dataSource === "fishbowl" ? (
              <Badge variant="success">Fishbowl: {fishbowl.userFullName}</Badge>
            ) : (
              <Badge variant="muted">Demo · {DEMO_AS_OF_LABEL}</Badge>
            )}
            {teamsAuth.connected && (
              <Badge variant="teams">Teams: {teamsAuth.displayName}</Badge>
            )}
          </div>
          <p className="text-xs text-fg-muted">
            Blocked work first — owner + one-click fix, not inventory vanity metrics
          </p>
        </div>
        <Button size="sm" onClick={() => openAssistant("What is blocked today?")}>
          <Sparkles className="h-4 w-4" />
          Ask AI
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setModule("connections")}
        >
          <Cable className="h-4 w-4" />
          Connections
        </Button>
      </div>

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
          value={String(shortPicks)}
          tone="danger"
          hint="Shortage on open SOs"
        />
        <PulseCard
          label="Ready to ship"
          value={String(readyToShip)}
          tone="success"
          hint="Packed · stage dock"
        />
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-bg-elevated shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-subtle/60 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-danger" />
            <div>
              <h3 className="text-sm font-semibold text-fg">
                Today's blockers
              </h3>
              <p className="text-[11px] text-fg-muted">
                {blockedCount} blocked · {atRiskCount} at risk · {dockWaiting}{" "}
                dock · {criticalParts} critical SKUs
              </p>
            </div>
          </div>
          {firstBlocked && (
            <Button size="sm" onClick={firstBlocked.run}>
              Fix top item
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        <ul className="divide-y divide-border">
          {blockers.length === 0 && (
            <li className="flex flex-col items-start gap-3 px-4 py-8 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3 text-sm text-fg-muted">
                <CheckCircle2 className="h-5 w-5 text-success" />
                Nothing blocked for {DEMO_AS_OF_LABEL}. Floor is clear.
              </div>
              {dataSource === "demo" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    restoreDemoData();
                    toast.message("Demo data restored — blockers reloaded");
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset demo
                </Button>
              )}
            </li>
          )}
          {blockers.map((b) => {
            const meta = severityMeta[b.severity];
            return (
              <li
                key={b.id}
                className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-4"
              >
                <div
                  className={cn(
                    "hidden h-12 w-1 shrink-0 rounded-full sm:block",
                    meta.bar,
                  )}
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <Badge variant={meta.badge}>{meta.label}</Badge>
                    <span className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle">
                      {b.kind}
                    </span>
                  </div>
                  <div className="truncate text-sm font-semibold text-fg">
                    {b.title}
                  </div>
                  <div className="truncate text-xs text-fg-muted">{b.detail}</div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:w-[160px]">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-muted text-[11px] font-semibold text-primary">
                    {b.ownerInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 truncate text-xs font-semibold text-fg">
                      <UserRound className="h-3 w-3 text-fg-subtle" />
                      {b.owner}
                    </div>
                    <div className="truncate text-[11px] text-fg-muted">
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
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
          Quick fix
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={shortPicks === 0}
          onClick={() => runBulk(() => clearShortPicks())}
        >
          <ClipboardList className="h-4 w-4" />
          Clear short picks
          {shortPicks > 0 && (
            <span className="ml-0.5 rounded-full bg-danger/15 px-1.5 text-[10px] font-semibold tabular text-danger">
              {shortPicks}
            </span>
          )}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={dockWaiting === 0}
          onClick={() => runBulk(() => receiveDueDock())}
        >
          <Truck className="h-4 w-4" />
          Receive dock
          {dockWaiting > 0 && (
            <span className="ml-0.5 rounded-full bg-warning/20 px-1.5 text-[10px] font-semibold tabular text-warning">
              {dockWaiting}
            </span>
          )}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={criticalParts === 0}
          onClick={() => runBulk(() => restockCritical())}
        >
          <ScanLine className="h-4 w-4" />
          Restock critical
          {criticalParts > 0 && (
            <span className="ml-0.5 rounded-full bg-danger/15 px-1.5 text-[10px] font-semibold tabular text-danger">
              {criticalParts}
            </span>
          )}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={readyToShip === 0}
          onClick={() => runBulk(() => stageReadyToShip())}
        >
          <PackageCheck className="h-4 w-4" />
          Stage ready-to-ship
          {readyToShip > 0 && (
            <span className="ml-0.5 rounded-full bg-success/15 px-1.5 text-[10px] font-semibold tabular text-success">
              {readyToShip}
            </span>
          )}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={issuedClear === 0}
          onClick={() => runBulk(() => startOpenPicks())}
        >
          <Play className="h-4 w-4" />
          Start open picks
          {issuedClear > 0 && (
            <span className="ml-0.5 rounded-full bg-primary/15 px-1.5 text-[10px] font-semibold tabular text-primary">
              {issuedClear}
            </span>
          )}
        </Button>
        {dataSource === "demo" && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              restoreDemoData();
              toast.message("Demo data restored");
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Reset demo
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-primary/25 bg-primary-muted/40 p-3 shadow-sm sm:p-4">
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
          {[
            "What is blocked today?",
            ...aiSampleQuestions.slice(0, 4),
          ].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => openAssistant(q)}
              className="shrink-0 rounded-full border border-border bg-bg-elevated px-3 py-1.5 text-left text-[11px] font-medium text-fg transition-colors hover:border-primary hover:bg-primary-muted hover:text-primary"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Tile
          title="Open sales orders"
          action={() => setModule("sales")}
          actionLabel="View all"
        >
          <ul className="divide-y divide-border">
            {openSOs.map((s) => (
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
          </ul>
        </Tile>

        <Tile
          title="Dock / open POs"
          action={() => setModule("purchasing")}
          actionLabel="Receive"
        >
          <ul className="divide-y divide-border">
            {openPOs.map((p) => (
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
          </ul>
        </Tile>

        <Tile
          title="Active picks"
          action={() => setModule("sales")}
          actionLabel="Picks"
        >
          <ul className="divide-y divide-border">
            {picks.map((s) => (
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
          </ul>
        </Tile>
      </div>

      <details className="group rounded-xl border border-border bg-bg-elevated shadow-sm">
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-fg marker:content-none [&::-webkit-details-marker]:hidden">
          <span className="flex items-center justify-between gap-2">
            Health & value (secondary)
            <span className="text-xs font-normal text-fg-muted group-open:hidden">
              Inv ${ (kpis.inventoryValue / 1_000_000).toFixed(2) }M · avg days{" "}
              {kpis.avgDaysInInventory}
            </span>
            <span className="hidden text-xs font-normal text-fg-muted group-open:inline">
              Hide charts
            </span>
          </span>
        </summary>
        <div className="grid gap-4 border-t border-border p-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="mb-2">
              <h2 className="text-sm font-semibold">Inventory value YTD</h2>
              <p className="text-xs text-fg-muted">
                Jan–Aug 2026 · as of {DEMO_AS_OF_LABEL}
              </p>
            </div>
            <div className="h-48 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={inventoryValueYtd}
                  margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="invFill" x1="0" y1="0" x2="0" y2="1">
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
                    fill="url(#invFill)"
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold">Stock loss</h2>
            <p className="mb-2 text-xs text-fg-muted">August 2026 MTD ($k)</p>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockLossData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={40}
                    outerRadius={62}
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
              {stockLossData.map((d, i) => (
                <li
                  key={d.name}
                  className="flex items-center justify-between text-xs text-fg-muted"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: pieColors[i] }}
                    />
                    {d.name}
                  </span>
                  <span className="tabular font-medium text-fg">${d.value}k</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </div>
  );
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
    <div className="rounded-xl border border-border bg-bg-elevated p-3 shadow-sm">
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

function Tile({
  title,
  children,
  action,
  actionLabel,
}: {
  title: string;
  children: ReactNode;
  action: () => void;
  actionLabel: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-bg-elevated p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <button
          type="button"
          onClick={action}
          className="text-xs font-medium text-primary hover:underline"
        >
          {actionLabel}
        </button>
      </div>
      {children}
    </div>
  );
}
