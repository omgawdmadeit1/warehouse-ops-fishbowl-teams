/**
 * Deployment / build metadata baked in at compile time.
 * Values come from Vite `define` (see vite.config.ts).
 */

export type BuildInfo = {
  /** ISO-8601 UTC timestamp when this bundle was built */
  buildTimeIso: string;
  /** Short git SHA (or Vercel commit) */
  gitSha: string;
  /** Latest commit subject if available */
  gitMessage: string;
  /** Vercel deployment id, or SHA fallback */
  buildId: string;
  /** production | preview | development */
  environment: string;
  /** Public deploy host when known (e.g. VERCEL_URL) */
  deployUrl: string;
};

function safeConst(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value.trim();
  return fallback;
}

export function getBuildInfo(): BuildInfo {
  return {
    buildTimeIso: safeConst(
      typeof __APP_BUILD_TIME__ !== "undefined" ? __APP_BUILD_TIME__ : "",
      new Date().toISOString(),
    ),
    gitSha: safeConst(
      typeof __APP_GIT_SHA__ !== "undefined" ? __APP_GIT_SHA__ : "",
      "dev",
    ),
    gitMessage: safeConst(
      typeof __APP_GIT_MESSAGE__ !== "undefined" ? __APP_GIT_MESSAGE__ : "",
      "",
    ),
    buildId: safeConst(
      typeof __APP_BUILD_ID__ !== "undefined" ? __APP_BUILD_ID__ : "",
      "local",
    ),
    environment: safeConst(
      typeof __APP_ENV__ !== "undefined" ? __APP_ENV__ : "",
      "development",
    ),
    deployUrl: safeConst(
      typeof __APP_DEPLOY_URL__ !== "undefined" ? __APP_DEPLOY_URL__ : "",
      "",
    ),
  };
}

/** Human-readable Eastern Time label (operators in US / demo timeline). */
export function formatBuildTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "America/New_York",
    }).format(d);
  } catch {
    return iso;
  }
}

export function formatBuildTimeLong(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const eastern = new Intl.DateTimeFormat("en-US", {
      dateStyle: "full",
      timeStyle: "medium",
      timeZone: "America/New_York",
    }).format(d);
    const utc = new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "medium",
      timeZone: "UTC",
      hour12: false,
    }).format(d);
    return `${eastern} ET · ${utc} UTC`;
  } catch {
    return iso;
  }
}

export function relativeBuildAge(iso: string, now = new Date()): string {
  try {
    const then = new Date(iso).getTime();
    if (Number.isNaN(then)) return "";
    const sec = Math.max(0, Math.floor((now.getTime() - then) / 1000));
    if (sec < 60) return "just now";
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    if (sec < 86400 * 14) return `${Math.floor(sec / 86400)}d ago`;
    return formatBuildTime(iso);
  } catch {
    return "";
  }
}

export function environmentLabel(env: string): string {
  const e = env.toLowerCase();
  if (e === "production" || e === "prod") return "Production";
  if (e === "preview") return "Preview";
  if (e === "development" || e === "dev") return "Development";
  return env || "Unknown";
}
