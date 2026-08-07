import {
  deleteSession,
  getSession,
  normalizeBaseUrl,
  putSession,
  type StoredSession,
} from "./session-store";
import type { FishbowlInventoryRaw, FishbowlPartRaw } from "./types";

export class FishbowlError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "FishbowlError";
    this.status = status;
  }
}

async function fbFetch(
  baseUrl: string,
  path: string,
  init: RequestInit & { token?: string } = {},
) {
  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers,
      signal: AbortSignal.timeout(20000),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    throw new FishbowlError(
      `Cannot reach Fishbowl at ${baseUrl}. If the server is on your LAN, use a tunnel (Cloudflare/ngrok) when this app is cloud-hosted, or run the app on the same network. (${msg})`,
      502,
    );
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new FishbowlError(
      text || `Fishbowl ${res.status} on ${path}`,
      res.status,
    );
  }

  if (res.status === 204) return null;
  const ct = res.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) return res.json();
  return res.text();
}

export async function fishbowlLogin(input: {
  connectionId: string;
  baseUrl: string;
  username: string;
  password: string;
  appName?: string;
  appId?: number;
  mfaCode?: string;
}): Promise<StoredSession> {
  const baseUrl = normalizeBaseUrl(input.baseUrl);
  const body: Record<string, unknown> = {
    appName: input.appName || "Warehouse Ops",
    appDescription: "Warehouse Ops — Fishbowl + Teams + AI",
    appId: input.appId ?? 24601,
    username: input.username,
    password: input.password,
  };
  if (input.mfaCode) body.mfaCode = input.mfaCode;

  const data = (await fbFetch(baseUrl, "/api/login", {
    method: "POST",
    body: JSON.stringify(body),
  })) as {
    token: string;
    user?: { userFullName?: string; serverVersion?: string };
  };

  if (!data?.token) {
    throw new FishbowlError("Login succeeded but no token returned", 502);
  }

  const session: StoredSession = {
    baseUrl,
    token: data.token,
    userFullName: data.user?.userFullName ?? input.username,
    serverVersion: data.user?.serverVersion,
    connectedAt: new Date().toISOString(),
    username: input.username,
  };
  putSession(input.connectionId, session);
  return session;
}

export function fishbowlLogout(connectionId: string) {
  const s = getSession(connectionId);
  if (s) {
    void fbFetch(s.baseUrl, "/api/logout", {
      method: "POST",
      token: s.token,
    }).catch(() => {});
  }
  deleteSession(connectionId);
}

function requireSession(connectionId: string) {
  const s = getSession(connectionId);
  if (!s) throw new FishbowlError("Not connected to Fishbowl", 401);
  return s;
}

export async function fishbowlGetParts(connectionId: string) {
  const s = requireSession(connectionId);
  const data = (await fbFetch(s.baseUrl, "/api/parts?pageSize=200", {
    method: "GET",
    token: s.token,
  })) as { results?: FishbowlPartRaw[] } | FishbowlPartRaw[];
  return Array.isArray(data) ? data : (data.results ?? []);
}

export async function fishbowlGetInventory(connectionId: string) {
  const s = requireSession(connectionId);
  const data = (await fbFetch(s.baseUrl, "/api/parts/inventory?pageSize=200", {
    method: "GET",
    token: s.token,
  })) as { results?: FishbowlInventoryRaw[] } | FishbowlInventoryRaw[];
  return Array.isArray(data) ? data : (data.results ?? []);
}

export async function fishbowlAddInventory(
  connectionId: string,
  partId: number,
  quantity: number,
  unitCost?: number,
) {
  const s = requireSession(connectionId);
  return fbFetch(s.baseUrl, `/api/parts/${partId}/inventory/add`, {
    method: "POST",
    token: s.token,
    body: JSON.stringify({
      quantity,
      ...(unitCost != null ? { unitCost } : {}),
    }),
  });
}

export async function fishbowlCycleInventory(
  connectionId: string,
  partId: number,
  quantity: number,
) {
  const s = requireSession(connectionId);
  // Cycle endpoints vary by version — try common REST shape, fall back to add delta via generic data
  try {
    return await fbFetch(s.baseUrl, `/api/parts/${partId}/inventory/cycle`, {
      method: "POST",
      token: s.token,
      body: JSON.stringify({ quantity }),
    });
  } catch {
    // Some versions use different paths; surface clear error
    throw new FishbowlError(
      "Cycle inventory endpoint not available on this Fishbowl version. Quantity adjust may need the desktop client or a custom integration app approval.",
      501,
    );
  }
}

export function fishbowlStatus(connectionId: string) {
  const s = getSession(connectionId);
  if (!s) {
    return {
      connected: false as const,
      baseUrl: "",
    };
  }
  return {
    connected: true as const,
    baseUrl: s.baseUrl,
    userFullName: s.userFullName,
    serverVersion: s.serverVersion,
    connectedAt: s.connectedAt,
    username: s.username,
  };
}
