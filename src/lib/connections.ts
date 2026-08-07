/** Client-side connection helpers & local storage keys */

export const FB_CONN_ID_KEY = "warehouse-ops-fb-connection-id";
export const FB_CFG_KEY = "warehouse-ops-fb-config";

export type StoredFishbowlConfig = {
  baseUrl: string;
  username: string;
  appName: string;
  appId: number;
  /** password intentionally not persisted by default */
  rememberPassword?: boolean;
  password?: string;
};

export function getOrCreateConnectionId() {
  if (typeof window === "undefined") return "server";
  let id = localStorage.getItem(FB_CONN_ID_KEY);
  if (!id) {
    id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `conn-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(FB_CONN_ID_KEY, id);
  }
  return id;
}

export function loadFishbowlConfig(): StoredFishbowlConfig | null {
  try {
    const raw = localStorage.getItem(FB_CFG_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredFishbowlConfig;
  } catch {
    return null;
  }
}

export function saveFishbowlConfig(cfg: StoredFishbowlConfig) {
  const toSave = { ...cfg };
  if (!toSave.rememberPassword) delete toSave.password;
  localStorage.setItem(FB_CFG_KEY, JSON.stringify(toSave));
}

export function clearFishbowlConfig() {
  localStorage.removeItem(FB_CFG_KEY);
}
