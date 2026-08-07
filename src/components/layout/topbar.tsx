import {
  Bell,
  Cable,
  LayoutGrid,
  MessageSquare,
  Moon,
  PanelRightOpen,
  Search,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DeploymentTopbarChip } from "@/components/deployment-details";
import { UserButton, SignedIn, SignedOut } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { Link } from "@tanstack/react-router";
import { useAppStore, type ModuleId } from "@/store/app-store";
import { useWidgetLayoutStore } from "@/store/widget-layout-store";

const titles: Record<ModuleId, { title: string; subtitle: string }> = {
  dashboard: {
    title: "My Board",
    subtitle: "Your Fishbowl widgets — arrange for how you work",
  },
  inventory: {
    title: "Inventory",
    subtitle: "Parts, quantities, locations, and tracking",
  },
  sales: {
    title: "Sales Orders",
    subtitle: "Issue, pick, pack, and ship",
  },
  purchasing: {
    title: "Purchase Orders",
    subtitle: "Vendor orders and receiving",
  },
  locations: {
    title: "Locations",
    subtitle: "Warehouses, zones, and bins",
  },
  connections: {
    title: "Connections",
    subtitle: "Fishbowl server, Microsoft Teams, and deployment",
  },
};

export function Topbar() {
  const module = useAppStore((s) => s.module);
  const setModule = useAppStore((s) => s.setModule);
  const toggleTeams = useAppStore((s) => s.toggleTeams);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const theme = useAppStore((s) => s.theme);
  const fishbowl = useAppStore((s) => s.fishbowl);
  const teamsAuth = useAppStore((s) => s.teamsAuth);
  const dataSource = useAppStore((s) => s.dataSource);
  const setMenuOpen = useWidgetLayoutStore((s) => s.setMenuOpen);
  const { user, isPending } = useCurrentUserState();
  const meta = titles[module];

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-bg-elevated px-3 sm:px-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="truncate text-sm font-semibold tracking-tight text-fg sm:text-base">
            {meta.title}
          </h1>
          {dataSource === "fishbowl" ? (
            <Badge variant="success" className="hidden sm:inline-flex">
              Fishbowl live
            </Badge>
          ) : (
            <Badge variant="muted" className="hidden sm:inline-flex">
              Demo data
            </Badge>
          )}
          {teamsAuth.connected && (
            <Badge variant="teams" className="hidden md:inline-flex">
              Teams signed in
            </Badge>
          )}
        </div>
        <p className="hidden truncate text-xs text-fg-muted sm:block">
          {meta.subtitle}
        </p>
      </div>

      <div className="hidden max-w-xs flex-1 md:block lg:max-w-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
          <Input
            placeholder="Search parts, orders, locations…"
            className="h-9 pl-9"
            aria-label="Global search"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 sm:gap-1.5">
        <DeploymentTopbarChip />

        {module === "dashboard" && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMenuOpen(true)}
            className="hidden sm:inline-flex"
            title="Fishbowl function widgets"
          >
            <LayoutGrid className="h-4 w-4" />
            Widgets
          </Button>
        )}

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setModule("connections")}
          aria-label="Connections"
          title="Fishbowl & Teams connections"
        >
          <Cable
            className={
              fishbowl.connected || teamsAuth.connected
                ? "h-4 w-4 text-primary"
                : "h-4 w-4"
            }
          />
        </Button>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          title="Toggle light/dark"
        >
          {theme === "light" ? (
            <Moon className="h-4 w-4" />
          ) : (
            <Sun className="h-4 w-4" />
          )}
        </Button>

        <Button variant="ghost" size="icon-sm" aria-label="Notifications">
          <Bell className="h-4 w-4" />
        </Button>

        <Button
          variant="teams"
          size="sm"
          onClick={toggleTeams}
          className="hidden sm:inline-flex"
          title="Open Teams (Ctrl+Shift+T)"
        >
          <MessageSquare className="h-4 w-4" />
          Teams
        </Button>
        <Button
          variant="teams"
          size="icon-sm"
          onClick={toggleTeams}
          className="sm:hidden"
          aria-label="Open Teams"
        >
          <PanelRightOpen className="h-4 w-4" />
        </Button>

        <div className="ml-1 flex h-8 items-center">
          {isPending ? (
            <div className="h-8 w-8 animate-pulse rounded-full bg-bg-subtle" />
          ) : user ? (
            <SignedIn>
              <UserButton />
            </SignedIn>
          ) : (
            <SignedOut>
              <Link
                to="/login"
                className="rounded-lg px-2 py-1.5 text-xs font-medium text-fg-muted hover:bg-bg-subtle hover:text-fg"
              >
                Sign in
              </Link>
            </SignedOut>
          )}
        </div>
      </div>
    </header>
  );
}
