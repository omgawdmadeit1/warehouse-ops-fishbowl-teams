import {
  PublicClientApplication,
  type AccountInfo,
  type AuthenticationResult,
  type Configuration,
  InteractionRequiredAuthError,
} from "@azure/msal-browser";

const GRAPH_SCOPES = [
  "User.Read",
  "Chat.ReadWrite",
  "ChatMessage.Send",
  "Team.ReadBasic.All",
  "Channel.ReadBasic.All",
  "ChannelMessage.Read.All",
  "ChannelMessage.Send",
  "offline_access",
];

export type TeamsMsalConfig = {
  clientId: string;
  tenantId: string; // "common" | "organizations" | guid
};

const STORAGE_KEY = "warehouse-ops-msal-config";

export function loadMsalConfig(): TeamsMsalConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TeamsMsalConfig;
    if (!parsed.clientId) return null;
    return {
      clientId: parsed.clientId,
      tenantId: parsed.tenantId || "common",
    };
  } catch {
    return null;
  }
}

export function saveMsalConfig(cfg: TeamsMsalConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

export function clearMsalConfig() {
  localStorage.removeItem(STORAGE_KEY);
}

let pca: PublicClientApplication | null = null;
let pcaKey = "";

function buildConfig(cfg: TeamsMsalConfig): Configuration {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return {
    auth: {
      clientId: cfg.clientId,
      authority: `https://login.microsoftonline.com/${cfg.tenantId || "common"}`,
      redirectUri: origin,
      postLogoutRedirectUri: origin,
    },
    cache: {
      cacheLocation: "sessionStorage",
    },
  };
}

export async function getMsal(cfg?: TeamsMsalConfig | null) {
  const c = cfg ?? loadMsalConfig();
  if (!c?.clientId) {
    throw new Error(
      "Microsoft app Client ID not configured. Open Connections and add your Azure app registration.",
    );
  }
  const key = `${c.clientId}:${c.tenantId}`;
  if (!pca || pcaKey !== key) {
    pca = new PublicClientApplication(buildConfig(c));
    await pca.initialize();
    pcaKey = key;
  }
  return pca;
}

export function getGraphScopes() {
  return GRAPH_SCOPES;
}

export async function teamsLoginPopup(
  cfg?: TeamsMsalConfig,
): Promise<AuthenticationResult> {
  const instance = await getMsal(cfg);
  const result = await instance.loginPopup({
    scopes: GRAPH_SCOPES,
    prompt: "select_account",
  });
  instance.setActiveAccount(result.account);
  return result;
}

export async function teamsLogout() {
  const instance = await getMsal().catch(() => null);
  if (!instance) return;
  const account = instance.getActiveAccount() ?? instance.getAllAccounts()[0];
  if (account) {
    await instance.logoutPopup({ account });
  }
  pca = null;
  pcaKey = "";
}

export function getActiveAccount(): AccountInfo | null {
  if (!pca) return null;
  return pca.getActiveAccount() ?? pca.getAllAccounts()[0] ?? null;
}

export async function getGraphToken(): Promise<string> {
  const instance = await getMsal();
  const account = instance.getActiveAccount() ?? instance.getAllAccounts()[0];
  if (!account) {
    throw new Error("Not signed in to Microsoft. Connect Teams first.");
  }
  try {
    const silent = await instance.acquireTokenSilent({
      account,
      scopes: GRAPH_SCOPES,
    });
    return silent.accessToken;
  } catch (e) {
    if (e instanceof InteractionRequiredAuthError) {
      const interactive = await instance.acquireTokenPopup({
        account,
        scopes: GRAPH_SCOPES,
      });
      return interactive.accessToken;
    }
    throw e;
  }
}

export async function restoreTeamsSession() {
  try {
    const instance = await getMsal();
    const accounts = instance.getAllAccounts();
    if (accounts[0]) {
      instance.setActiveAccount(accounts[0]);
      return accounts[0];
    }
  } catch {
    /* no config */
  }
  return null;
}
