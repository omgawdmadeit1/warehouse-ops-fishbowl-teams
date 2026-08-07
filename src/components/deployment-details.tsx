import { useEffect, useState } from "react";
import { Clock, GitCommitHorizontal, Globe, Hash, Rocket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  environmentLabel,
  formatBuildTime,
  formatBuildTimeLong,
  getBuildInfo,
  relativeBuildAge,
} from "@/lib/build-info";
import { cn } from "@/lib/utils";

function useClientAge(iso: string) {
  const [age, setAge] = useState("");
  useEffect(() => {
    const tick = () => setAge(relativeBuildAge(iso));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [iso]);
  return age;
}

/** Full deployment card — used on Connections / system views. */
export function DeploymentDetailsCard({ className }: { className?: string }) {
  const info = getBuildInfo();
  const age = useClientAge(info.buildTimeIso);

  const env = environmentLabel(info.environment);
  const envVariant =
    env === "Production"
      ? "success"
      : env === "Preview"
        ? "warning"
        : "muted";

  const rows: {
    icon: typeof Clock;
    label: string;
    value: string;
    mono?: boolean;
  }[] = [
    {
      icon: Clock,
      label: "Built",
      value: formatBuildTimeLong(info.buildTimeIso),
    },
    {
      icon: Rocket,
      label: "Relative",
      value: age || "—",
    },
    {
      icon: GitCommitHorizontal,
      label: "Commit",
      value: info.gitSha,
      mono: true,
    },
    {
      icon: Hash,
      label: "Build / deploy ID",
      value: info.buildId,
      mono: true,
    },
  ];

  if (info.gitMessage) {
    rows.push({
      icon: GitCommitHorizontal,
      label: "Message",
      value: info.gitMessage,
    });
  }
  if (info.deployUrl) {
    rows.push({
      icon: Globe,
      label: "Host",
      value: info.deployUrl.replace(/^https?:\/\//, ""),
      mono: true,
    });
  }

  return (
    <section
      className={cn(
        "rounded-xl border border-border bg-bg-elevated p-5 shadow-sm",
        className,
      )}
      aria-label="Deployment details"
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Rocket className="h-5 w-5 text-primary" />
        <h3 className="text-base font-semibold">Deployment</h3>
        <Badge variant={envVariant}>{env}</Badge>
        {age ? (
          <Badge variant="muted" className="tabular">
            {age}
          </Badge>
        ) : null}
      </div>

      <p className="mb-4 text-sm text-fg-muted">
        Build metadata stamped when this bundle was compiled. Use it to confirm
        which release you are testing after a publish.
      </p>

      <dl className="divide-y divide-border rounded-lg border border-border bg-bg">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="flex flex-col gap-0.5 px-3 py-2.5 sm:flex-row sm:items-start sm:gap-4"
            >
              <dt className="flex w-full shrink-0 items-center gap-1.5 text-xs font-medium text-fg-muted sm:w-36">
                <Icon className="h-3.5 w-3.5" />
                {row.label}
              </dt>
              <dd
                className={cn(
                  "min-w-0 flex-1 break-words text-sm text-fg",
                  row.mono && "font-mono text-xs sm:text-sm",
                )}
                title={row.value}
              >
                {row.value}
              </dd>
            </div>
          );
        })}
      </dl>

      <div className="mt-3 text-[11px] text-fg-subtle">
        ISO UTC:{" "}
        <span className="font-mono tabular">{info.buildTimeIso}</span>
      </div>
    </section>
  );
}

/** Compact one-liner for sidebar footer. */
export function DeploymentSidebarStamp({
  collapsed,
}: {
  collapsed?: boolean;
}) {
  const info = getBuildInfo();
  const label = formatBuildTime(info.buildTimeIso);
  const age = useClientAge(info.buildTimeIso);

  if (collapsed) {
    return (
      <div
        className="px-1 pb-2 text-center text-[9px] leading-tight text-sidebar-muted"
        title={`Deployed ${label} · ${info.gitSha}`}
      >
        <div className="font-mono">{info.gitSha.slice(0, 7)}</div>
      </div>
    );
  }

  return (
    <div
      className="mx-2 mb-2 rounded-lg border border-white/10 px-2.5 py-2"
      title={formatBuildTimeLong(info.buildTimeIso)}
    >
      <div className="text-[10px] font-semibold uppercase tracking-wide text-sidebar-muted">
        Deployed
      </div>
      <div className="mt-0.5 text-[11px] font-medium leading-snug text-sidebar-fg/90">
        {label} ET
      </div>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10px] text-sidebar-muted">
        <span className="font-mono">{info.gitSha}</span>
        {age ? (
          <>
            <span aria-hidden>·</span>
            <span suppressHydrationWarning>{age}</span>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Small topbar chip. */
export function DeploymentTopbarChip() {
  const info = getBuildInfo();
  return (
    <span
      className="hidden items-center gap-1 rounded-full border border-border bg-bg-subtle px-2 py-0.5 text-[10px] font-medium text-fg-muted lg:inline-flex"
      title={formatBuildTimeLong(info.buildTimeIso)}
    >
      <Rocket className="h-3 w-3" />
      <span className="tabular">{formatBuildTime(info.buildTimeIso)}</span>
      <span className="text-fg-subtle">·</span>
      <span className="font-mono">{info.gitSha}</span>
    </span>
  );
}
