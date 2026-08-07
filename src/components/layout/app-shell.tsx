import { useEffect } from "react";
import { Sidebar, MobileTabBar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { TeamsPanel } from "@/components/teams/teams-panel";
import { LlmBubble } from "@/components/llm/llm-bubble";
import { DashboardModule } from "@/components/modules/dashboard";
import { InventoryModule } from "@/components/modules/inventory";
import { SalesOrdersModule } from "@/components/modules/sales-orders";
import { PurchaseOrdersModule } from "@/components/modules/purchase-orders";
import { LocationsModule } from "@/components/modules/locations";
import { ConnectionsModule } from "@/components/modules/connections";
import { useAppStore } from "@/store/app-store";
import { EscalationComposer } from "@/components/escalation/escalation-desk";

export function AppShell() {
  const module = useAppStore((s) => s.module);
  const setSidebarCollapsed = useAppStore((s) => s.setSidebarCollapsed);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const apply = () => setSidebarCollapsed(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [setSidebarCollapsed]);

  return (
    <div
      className="flex h-[calc(100dvh-var(--grok-banner-h,0px))] overflow-hidden bg-bg"
      style={{ marginTop: "var(--grok-banner-h, 0px)" }}
    >
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="safe-pad flex min-h-0 flex-1 flex-col overflow-auto p-3 pb-24 sm:p-4 md:pb-4">
          {module === "dashboard" && <DashboardModule />}
          {module === "inventory" && <InventoryModule />}
          {module === "sales" && <SalesOrdersModule />}
          {module === "purchasing" && <PurchaseOrdersModule />}
          {module === "locations" && <LocationsModule />}
          {module === "connections" && <ConnectionsModule />}
        </main>
      </div>

      <TeamsPanel />
      <LlmBubble />
      <EscalationComposer />
      <MobileTabBar />
    </div>
  );
}
