import type { ReactNode } from "react";
import {
  AlertTriangle,
  Boxes,
  Cable,
  ClipboardList,
  DollarSign,
  PackageCheck,
  Plus,
  ScanLine,
  Sparkles,
  Truck,
  Wrench,
} from "lucide-react";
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
  DEMO_AS_OF_LABEL,
  aiSampleQuestions,
  inventoryValueYtd,
  kpis,
  stockLossData,
} from "@/data/mock";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

const pieColors = [
  "var(--color-primary)",
  "var(--color-warning)",
  "var(--color-danger)",
  "var(--color-fg-subtle)",
];

export function DashboardModule() {
  const salesOrders = useAppStore((s) => s.salesOrders);
  const purchaseOrders = useAppStore((s) => s.purchaseOrders);
  const parts = useAppStore((s) => s.parts);
  const setModule = useAppStore((s) => s.setModule);
  const setLlmOpen = useAppStore((s) => s.setLlmOpen);
  const dataSource = useAppStore((s) => s.dataSource);
  const fishbowl = useAppStore((s) => s.fishbowl);
  const teamsAuth = useAppStore((s) => s.teamsAuth);

  const openSOs = salesOrders.filter((s) => s.status !== "Shipped").slice(0, 5);
  const openPOs = purchaseOrders
    .filter((p) => p.status !== "Received")
    .slice(0, 5);
  const picks = salesOrders
    .filter((s) => s.status === "Issued" || s.status === "Picking")
    .slice(0, 6);

  const lowStock = parts.filter(
    (p) => p.status === "low" || p.status === "critical",
  ).length;
  const invValue =
    dataSource === "fishbowl"
      ? parts.reduce((s, p) => s + p.onHand * (p.unitCost || 0), 0)
      : kpis.inventoryValue;

  const cards = [
    {
      label: "Inventory value",
      value:
        dataSource === "fishbowl" && invValue === 0
          ? formatNumber(parts.reduce((s, p) => s + p.onHand, 0)) + " units"
          : formatCurrency(invValue || kpis.inventoryValue),
      icon: DollarSign,
      tone: "text-primary",
    },
    {
      label: "Parts in stock",
      value: formatNumber(
        dataSource === "fishbowl" ? parts.length : kpis.partsInStock,
      ),
      icon: Boxes,
      tone: "text-primary",
    },
    {
      label: "Low stock alerts",
      value: String(dataSource === "fishbowl" ? lowStock : kpis.lowStockAlerts),
      icon: AlertTriangle,
      tone: "text-warning",
    },
    {
      label: "Short / at-risk picks",
      value: String(kpis.shortPicks),
      icon: ClipboardList,
      tone: "text-danger",
    },
    {
      label: "Ready to ship",
      value: String(kpis.readyToShip),
      icon: PackageCheck,
      tone: "text-success",
    },
    {
      label: "Open work orders",
      value: String(kpis.openWorkOrders),
      icon: Wrench,
      tone: "text-fg-muted",
    },
  ];

  const openAssistant = (prompt?: string) => {
    setLlmOpen(true);
    if (prompt) {
      window.dispatchEvent(
        new CustomEvent("ops-ai-ask", { detail: { prompt } }),
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => setModule("sales")}>
          <Plus className="h-4 w-4" />
          New sales order
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setModule("purchasing")}
        >
          <Plus className="h-4 w-4" />
          New purchase order
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setModule("inventory")}
        >
          <ScanLine className="h-4 w-4" />
          Cycle count
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setModule("purchasing")}
        >
          <Truck className="h-4 w-4" />
          Receive stock
        </Button>
        <Button size="sm" onClick={() => openAssistant()}>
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
        {dataSource === "fishbowl" ? (
          <Badge variant="success">Fishbowl: {fishbowl.userFullName}</Badge>
        ) : (
          <Badge variant="muted">Demo · {DEMO_AS_OF_LABEL}</Badge>
        )}
        {teamsAuth.connected && (
          <Badge variant="teams">Teams: {teamsAuth.displayName}</Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-xl border border-border bg-bg-elevated p-3 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-fg-muted">
                  {c.label}
                </span>
                <Icon className={`h-4 w-4 ${c.tone}`} />
              </div>
              <div className="mt-2 text-xl font-semibold tracking-tight tabular text-fg">
                {c.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* AI prompt strip — always visible on dashboard */}
      <div className="rounded-xl border border-primary/25 bg-primary-muted/40 p-3 shadow-sm sm:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-fg">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-fg">Ops Assistant</div>
              <p className="text-xs text-fg-muted">
                Ask about stock, orders, or today's floor plan
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => openAssistant()}>
            Open chat
          </Button>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {aiSampleQuestions.map((q) => (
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
        <div className="rounded-xl border border-border bg-bg-elevated p-4 shadow-sm lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Inventory value YTD</h2>
              <p className="text-xs text-fg-muted">
                Jan–Aug 2026 · millions USD · as of {DEMO_AS_OF_LABEL}
              </p>
            </div>
            <span className="text-xs font-medium text-fg-muted">
              Avg days: {kpis.avgDaysInInventory}
            </span>
          </div>
          <div className="h-52 w-full min-w-0">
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
          <div className="mt-1 flex justify-between text-[10px] text-fg-subtle">
            <span>Jan</span>
            <span className="font-medium text-primary">Aug · ${inventoryValueYtd[7].value}M</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-bg-elevated p-4 shadow-sm">
          <h2 className="text-sm font-semibold">Stock loss</h2>
          <p className="mb-2 text-xs text-fg-muted">
            $ thousands · August 2026 MTD
          </p>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockLossData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={70}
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

      <div className="grid gap-4 lg:grid-cols-3">
        <Tile
          title="Open sales orders"
          action={() => setModule("sales")}
          actionLabel="View all"
        >
          <ul className="divide-y divide-border">
            {openSOs.map((s) => (
              <li key={s.id} className="flex items-center gap-2 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{s.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {s.customer} · {s.status}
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
          title="Open purchase orders"
          action={() => setModule("purchasing")}
          actionLabel="View all"
        >
          <ul className="divide-y divide-border">
            {openPOs.map((p) => (
              <li key={p.id} className="flex items-center gap-2 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.number}</div>
                  <div className="truncate text-xs text-fg-muted">
                    {p.vendor} · {p.status}
                  </div>
                </div>
                <span className="text-xs text-fg-muted">{p.receivedPct}%</span>
              </li>
            ))}
          </ul>
        </Tile>

        <Tile
          title="Items to be picked"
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
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Tile>
      </div>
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
