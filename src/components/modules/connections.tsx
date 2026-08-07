import { useEffect, useState } from "react";
import {
  Cable,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plug,
  RefreshCw,
  Unplug,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  getOrCreateConnectionId,
  loadFishbowlConfig,
  saveFishbowlConfig,
} from "@/lib/connections";
import { fbLogin, fbLogout, fbStatus, fbSyncParts } from "@/lib/fishbowl/actions";
import {
  clearMsalConfig,
  loadMsalConfig,
  restoreTeamsSession,
  saveMsalConfig,
  teamsLoginPopup,
  teamsLogout,
} from "@/lib/teams/msal";
import { graphMe } from "@/lib/teams/graph";
import { useAppStore } from "@/store/app-store";

export function ConnectionsModule() {
  const fishbowl = useAppStore((s) => s.fishbowl);
  const setFishbowl = useAppStore((s) => s.setFishbowl);
  const teamsAuth = useAppStore((s) => s.teamsAuth);
  const setTeamsAuth = useAppStore((s) => s.setTeamsAuth);
  const setParts = useAppStore((s) => s.setParts);
  const setDataSource = useAppStore((s) => s.setDataSource);
  const restoreDemoData = useAppStore((s) => s.restoreDemoData);
  const syncing = useAppStore((s) => s.syncing);
  const setSyncing = useAppStore((s) => s.setSyncing);

  const saved = loadFishbowlConfig();
  const msalSaved = loadMsalConfig();

  const [baseUrl, setBaseUrl] = useState(
    saved?.baseUrl ?? "http://192.168.1.50:2456",
  );
  const [username, setUsername] = useState(saved?.username ?? "admin");
  const [password, setPassword] = useState(saved?.password ?? "");
  const [appName, setAppName] = useState(saved?.appName ?? "Warehouse Ops");
  const [appId, setAppId] = useState(String(saved?.appId ?? 24601));
  const [mfaCode, setMfaCode] = useState("");
  const [rememberPassword, setRememberPassword] = useState(
    !!saved?.rememberPassword,
  );
  const [fbBusy, setFbBusy] = useState(false);
  const [fbMsg, setFbMsg] = useState<string | null>(null);

  const [clientId, setClientId] = useState(msalSaved?.clientId ?? "");
  const [tenantId, setTenantId] = useState(msalSaved?.tenantId ?? "common");
  const [teamsBusy, setTeamsBusy] = useState(false);
  const [teamsMsg, setTeamsMsg] = useState<string | null>(null);

  useEffect(() => {
    const id = getOrCreateConnectionId();
    void fbStatus({ data: { connectionId: id } }).then((r) => {
      if (r.ok && r.session.connected) {
        setFishbowl({
          connected: true,
          baseUrl: r.session.baseUrl,
          userFullName: r.session.userFullName,
          serverVersion: r.session.serverVersion,
          connectedAt: r.session.connectedAt,
          username: r.session.username,
        });
        setDataSource("fishbowl");
      }
    });
    void restoreTeamsSession().then(async (account) => {
      if (!account) return;
      try {
        const me = await graphMe();
        setTeamsAuth({
          connected: true,
          displayName: me.displayName ?? account.name,
          email: me.mail ?? me.userPrincipalName ?? account.username,
        });
      } catch {
        setTeamsAuth({
          connected: true,
          displayName: account.name,
          email: account.username,
        });
      }
    });
  }, [setDataSource, setFishbowl, setTeamsAuth]);

  const connectFishbowl = async () => {
    setFbBusy(true);
    setFbMsg(null);
    const connectionId = getOrCreateConnectionId();
    saveFishbowlConfig({
      baseUrl,
      username,
      appName,
      appId: Number(appId) || 24601,
      rememberPassword,
      password: rememberPassword ? password : undefined,
    });
    const res = await fbLogin({
      data: {
        connectionId,
        baseUrl,
        username,
        password,
        appName,
        appId: Number(appId) || 24601,
        mfaCode: mfaCode || undefined,
      },
    });
    setFbBusy(false);
    if (!res.ok) {
      setFishbowl({ connected: false, error: res.error });
      setFbMsg(res.error);
      return;
    }
    setFishbowl(res.session);
    setFbMsg("Connected. Syncing inventory…");
    setSyncing(true);
    const sync = await fbSyncParts({ data: { connectionId } });
    setSyncing(false);
    if (sync.ok) {
      setParts(sync.parts);
      setDataSource("fishbowl");
      setFbMsg(
        `Synced ${sync.parts.length} parts (API parts: ${sync.rawCount.parts}, inventory rows: ${sync.rawCount.inventory}).`,
      );
    } else {
      setFbMsg(`Connected, but inventory sync failed: ${sync.error}`);
    }
  };

  const disconnectFishbowl = async () => {
    setFbBusy(true);
    await fbLogout({ data: { connectionId: getOrCreateConnectionId() } });
    setFishbowl({ connected: false });
    restoreDemoData();
    setFbBusy(false);
    setFbMsg("Disconnected — demo data restored.");
  };

  const resync = async () => {
    if (!fishbowl.connected) return;
    setSyncing(true);
    setFbMsg(null);
    const sync = await fbSyncParts({
      data: { connectionId: getOrCreateConnectionId() },
    });
    setSyncing(false);
    if (sync.ok) {
      setParts(sync.parts);
      setDataSource("fishbowl");
      setFbMsg(`Resynced ${sync.parts.length} parts.`);
    } else {
      setFbMsg(sync.error);
    }
  };

  const connectTeams = async () => {
    setTeamsBusy(true);
    setTeamsMsg(null);
    try {
      if (!clientId.trim()) {
        throw new Error("Enter your Azure AD Application (client) ID.");
      }
      saveMsalConfig({
        clientId: clientId.trim(),
        tenantId: tenantId.trim() || "common",
      });
      const result = await teamsLoginPopup({
        clientId: clientId.trim(),
        tenantId: tenantId.trim() || "common",
      });
      const me = await graphMe();
      setTeamsAuth({
        connected: true,
        displayName:
          me.displayName ?? result.account?.name ?? "Microsoft user",
        email:
          me.mail ??
          me.userPrincipalName ??
          result.account?.username ??
          undefined,
      });
      setTeamsMsg("Signed in to Microsoft. Open the Teams panel to load chats.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Teams sign-in failed";
      setTeamsAuth({ connected: false, error: msg });
      setTeamsMsg(msg);
    } finally {
      setTeamsBusy(false);
    }
  };

  const disconnectTeams = async () => {
    setTeamsBusy(true);
    try {
      await teamsLogout();
    } catch {
      /* ignore */
    }
    setTeamsAuth({ connected: false });
    setTeamsMsg("Signed out of Microsoft.");
    setTeamsBusy(false);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Connections</h2>
        <p className="mt-1 text-sm text-fg-muted">
          Wire this UI to a real Fishbowl Advanced server and sign in with
          Microsoft for live Teams chats. Demo data is used until you connect.
        </p>
      </div>

      {/* Fishbowl */}
      <section className="rounded-xl border border-border bg-bg-elevated p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Cable className="h-5 w-5 text-primary" />
          <h3 className="text-base font-semibold">Fishbowl Advanced</h3>
          {fishbowl.connected ? (
            <Badge variant="success">Connected</Badge>
          ) : (
            <Badge variant="muted">Demo mode</Badge>
          )}
          {syncing && (
            <span className="inline-flex items-center gap-1 text-xs text-fg-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Syncing
            </span>
          )}
        </div>

        {fishbowl.connected && (
          <div className="mb-4 rounded-lg border border-border bg-bg p-3 text-sm">
            <div className="font-medium">{fishbowl.userFullName}</div>
            <div className="text-xs text-fg-muted">{fishbowl.baseUrl}</div>
            {fishbowl.serverVersion && (
              <div className="text-xs text-fg-muted">
                Server {fishbowl.serverVersion}
              </div>
            )}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-fg-muted">
              Server URL (include port, default API port 2456)
            </span>
            <Input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="http://192.168.1.50:2456"
              autoComplete="off"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-fg-muted">Username</span>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-fg-muted">Password</span>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-fg-muted">
              Integration app name
            </span>
            <Input value={appName} onChange={(e) => setAppName(e.target.value)} />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-fg-muted">App ID</span>
            <Input
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
              inputMode="numeric"
            />
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-fg-muted">
              MFA code (if required)
            </span>
            <Input
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="Optional TOTP"
            />
          </label>
        </div>

        <label className="mt-3 flex items-center gap-2 text-sm text-fg-muted">
          <input
            type="checkbox"
            checked={rememberPassword}
            onChange={(e) => setRememberPassword(e.target.checked)}
            className="h-4 w-4 rounded border-border"
          />
          Remember password in this browser (local only)
        </label>

        <div className="mt-4 flex flex-wrap gap-2">
          {!fishbowl.connected ? (
            <Button onClick={connectFishbowl} disabled={fbBusy || !password}>
              {fbBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plug className="h-4 w-4" />
              )}
              Connect & sync
            </Button>
          ) : (
            <>
              <Button onClick={resync} disabled={syncing || fbBusy} variant="secondary">
                <RefreshCw className="h-4 w-4" />
                Resync inventory
              </Button>
              <Button
                onClick={disconnectFishbowl}
                disabled={fbBusy}
                variant="outline"
              >
                <Unplug className="h-4 w-4" />
                Disconnect
              </Button>
            </>
          )}
        </div>

        {fbMsg && (
          <p className="mt-3 text-sm text-fg-muted whitespace-pre-wrap">{fbMsg}</p>
        )}

        <div className="mt-4 rounded-lg border border-border bg-bg p-3 text-xs leading-relaxed text-fg-muted">
          <p className="font-medium text-fg">Local network notes</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            <li>
              Fishbowl Advanced REST API defaults to port <strong>2456</strong>.
              Approve this integration app the first time you log in from the
              Fishbowl Server tray.
            </li>
            <li>
              This cloud preview cannot reach private LAN IPs (e.g. 192.168.x.x)
              directly. Expose the API with a tunnel (
              <strong>Cloudflare Tunnel</strong> or <strong>ngrok</strong>) and
              paste the public HTTPS URL here — or deploy this app on a machine
              that can route to the Fishbowl server.
            </li>
            <li>
              Read: parts + inventory. Write: cycle/add inventory when supported
              by your Fishbowl version (may require API rights).
            </li>
          </ul>
        </div>
      </section>

      {/* Teams / Microsoft */}
      <section className="rounded-xl border border-border bg-bg-elevated p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teams text-white text-xs font-bold">
            T
          </div>
          <h3 className="text-base font-semibold">Microsoft Teams</h3>
          {teamsAuth.connected ? (
            <Badge variant="teams">Signed in</Badge>
          ) : (
            <Badge variant="muted">Not connected</Badge>
          )}
        </div>

        {teamsAuth.connected && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-border bg-bg p-3 text-sm">
            <CheckCircle2 className="mt-0.5 h-4 w-4 text-success" />
            <div>
              <div className="font-medium">{teamsAuth.displayName}</div>
              {teamsAuth.email && (
                <div className="text-xs text-fg-muted">{teamsAuth.email}</div>
              )}
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-fg-muted">
              Azure app Client ID
            </span>
            <Input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              autoComplete="off"
            />
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-fg-muted">
              Tenant ID (or common / organizations)
            </span>
            <Input
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              placeholder="common"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {!teamsAuth.connected ? (
            <Button
              variant="teams"
              onClick={connectTeams}
              disabled={teamsBusy}
            >
              {teamsBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plug className="h-4 w-4" />
              )}
              Sign in with Microsoft
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={disconnectTeams}
              disabled={teamsBusy}
            >
              <Unplug className="h-4 w-4" />
              Sign out
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              clearMsalConfig();
              setClientId("");
              setTeamsMsg("Cleared saved Azure app settings from this browser.");
            }}
          >
            Clear saved app ID
          </Button>
        </div>

        {teamsMsg && (
          <p className="mt-3 text-sm text-fg-muted whitespace-pre-wrap">
            {teamsMsg}
          </p>
        )}

        <div className="mt-4 rounded-lg border border-border bg-bg p-3 text-xs leading-relaxed text-fg-muted">
          <p className="font-medium text-fg">Azure app registration (one-time)</p>
          <ol className="mt-1 list-decimal space-y-1 pl-4">
            <li>
              In{" "}
              <a
                className="text-primary underline"
                href="https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade"
                target="_blank"
                rel="noreferrer"
              >
                Azure Portal → App registrations
                <ExternalLink className="ml-0.5 inline h-3 w-3" />
              </a>
              , create a SPA app.
            </li>
            <li>
              Add a redirect URI equal to this app’s origin (copy from the
              address bar), type <strong>Single-page application</strong>.
            </li>
            <li>
              API permissions (delegated):{" "}
              <code className="rounded bg-bg-subtle px-1">User.Read</code>,{" "}
              <code className="rounded bg-bg-subtle px-1">Chat.ReadWrite</code>,{" "}
              <code className="rounded bg-bg-subtle px-1">
                ChannelMessage.Read.All
              </code>
              ,{" "}
              <code className="rounded bg-bg-subtle px-1">
                ChannelMessage.Send
              </code>
              ,{" "}
              <code className="rounded bg-bg-subtle px-1">
                Team.ReadBasic.All
              </code>
              ,{" "}
              <code className="rounded bg-bg-subtle px-1">
                Channel.ReadBasic.All
              </code>
              . Grant admin consent if your tenant requires it.
            </li>
            <li>
              Paste the Application (client) ID above, then sign in. The Teams
              side panel will load real chats/teams when connected.
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
