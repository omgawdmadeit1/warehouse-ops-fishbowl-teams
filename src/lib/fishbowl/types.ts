export interface FishbowlConfig {
  baseUrl: string;
  username: string;
  /** Never stored server-side after login; only used for login request */
  password?: string;
  appName: string;
  appId: number;
  mode: "proxy" | "direct";
}

export interface FishbowlSessionInfo {
  connected: boolean;
  baseUrl: string;
  userFullName?: string;
  serverVersion?: string;
  connectedAt?: string;
  error?: string;
}

export interface FishbowlPartRaw {
  id: number;
  number?: string;
  partNumber?: string;
  description?: string;
  type?: string;
  active?: boolean;
  uom?: { id: number; name: string; abbreviation?: string };
  hasTracking?: boolean;
  tracksSerialNumbers?: boolean;
}

export interface FishbowlInventoryRaw {
  id: number;
  partNumber?: string;
  partDescription?: string;
  quantity?: string | number;
  uom?: { id: number; name: string; abbreviation?: string };
  location?: { id?: number; name?: string };
}
