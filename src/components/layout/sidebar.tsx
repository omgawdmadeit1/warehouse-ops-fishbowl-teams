import {
  Boxes,
  Cable,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  MapPin,
  Package,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore, type ModuleId } from "@/store/app-store";
import { DeploymentSidebarStamp } from "@/components/deployment-details";

const nav: {
  id: ModuleId;
  label: string;
  icon: typeof LayoutDashboard;
  group: string;
}[] = [
  {
    id: "dashboard",
    label: "My Board",
    icon: LayoutDashboard,
    group: "Operations",
  },
  { id: "inventory", label: "Inventory", icon: Boxes, group: "Materials" },
  { id: "sales", label: "Sales Orders", icon: ShoppingCart, group: "Sales" },
  {
    id: "purchasing",
    label: "Purchase Orders",
    icon: Truck,
    group: "Purchasing",
  },
  { id: "locations", label: "Locations", icon: MapPin, group: "Warehouse" },
  { id: "connections", label: "Connections", icon: Cable, group: "System" },
];

export function Sidebar() {
  const module = useAppStore((s) => s.module);
  const setModule = useAppStore((s) => s.setModule);
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const fishbowl = useAppStore((s) => s.fishbowl);
  const teamsAuth = useAppStore((s) => s.teamsAuth);

  let lastGroup = "";

  return (
    <aside
      className={cn(
        "relative z-30 flex h-full shrink-0 flex-col bg-sidebar text-sidebar-fg transition-[width] duration-300 ease-out",
        collapsed ? "w-[68px]" : "w-[240px]",
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center gap-2 border-b border-white/10 px-3",
          collapsed && "justify-center px-2",
        )}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-active text-white">
          <Package className="h-4 w-4" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-tight">
              Warehouse Ops
            </div>
            <div className="truncate text-[11px] text-sidebar-muted">
              {fishbowl.connected ? "Fishbowl live" : "Demo data"}
              {teamsAuth.connected ? " · Teams live" : ""}
            </div>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {nav.map((item) => {
          const showGroup = !collapsed && item.group !== lastGroup;
          lastGroup = item.group;
          const Icon = item.icon;
          const active = module === item.id;
          return (
            <div key={item.id}>
              {showGroup && (
                <div className="mb-1 mt-3 px-2 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted first:mt-0">
                  {item.group}
                </div>
              )}
              <button
                type="button"
                onClick={() => setModule(item.id)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "mb-0.5 flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                  collapsed && "justify-center px-0",
                  active
                    ? "bg-sidebar-active text-white"
                    : "text-sidebar-fg/90 hover:bg-sidebar-hover",
                )}
              >
                <Icon className="h-5 w-5 shrink-0 opacity-90" />
                {!collapsed && (
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="truncate">{item.label}</span>
                    {item.id === "connections" &&
                      (fishbowl.connected || teamsAuth.connected) && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                      )}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </nav>

      <DeploymentSidebarStamp collapsed={collapsed} />

      <button
        type="button"
        onClick={toggleSidebar}
        className="m-2 flex h-10 items-center justify-center gap-2 rounded-lg border border-white/10 text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-fg"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <>
            <ChevronLeft className="h-4 w-4" />
            <span className="text-xs font-medium">Collapse</span>
          </>
        )}
      </button>
    </aside>
  );
}

export function MobileTabBar() {
  const module = useAppStore((s) => s.module);
  const setModule = useAppStore((s) => s.setModule);
  const items = nav.filter((n) => n.id !== "connections").slice(0, 5);

  return (
    <nav className="safe-pad fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-bg-elevated/95 backdrop-blur-md md:hidden">
      {items.map((item) => {
        const Icon = item.icon;
        const active = module === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setModule(item.id)}
            className={cn(
              "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium",
              active ? "text-primary" : "text-fg-muted",
            )}
          >
            <Icon className="h-5 w-5" />
            <span className="truncate px-0.5">{item.label.split(" ")[0]}</span>
          </button>
        );
      })}
    </nav>
  );
}
