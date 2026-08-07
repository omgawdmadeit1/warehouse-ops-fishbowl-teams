import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Expand,
  Hash,
  Loader2,
  MessageSquare,
  Minimize2,
  Phone,
  RefreshCw,
  Send,
  Users,
  Video,
  X,
} from "lucide-react";
import { teamChannels, teamChats, type TeamMessage } from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import {
  graphChannelMessages,
  graphChatMessages,
  graphListChannels,
  graphListChats,
  graphListTeams,
  graphSendChannelMessage,
  graphSendChatMessage,
  mapGraphMessage,
  type GraphChannel,
  type GraphChat,
  type GraphTeam,
} from "@/lib/teams/graph";

type Rail = "chat" | "channels" | "teams" | "meetings";

export function TeamsPanel() {
  const open = useAppStore((s) => s.teamsOpen);
  const setOpen = useAppStore((s) => s.setTeamsOpen);
  const expanded = useAppStore((s) => s.teamsExpanded);
  const setExpanded = useAppStore((s) => s.setTeamsExpanded);
  const teamsAuth = useAppStore((s) => s.teamsAuth);
  const setModule = useAppStore((s) => s.setModule);

  const live = teamsAuth.connected;

  const [rail, setRail] = useState<Rail>("channels");
  const [activeChannel, setActiveChannel] = useState(teamChannels[0].id);
  const [activeChat, setActiveChat] = useState(teamChats[0].id);
  const [draft, setDraft] = useState("");
  const [localMsgs, setLocalMsgs] = useState<Record<string, TeamMessage[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live Graph state
  const [liveChats, setLiveChats] = useState<GraphChat[]>([]);
  const [liveTeams, setLiveTeams] = useState<GraphTeam[]>([]);
  const [liveChannels, setLiveChannels] = useState<
    { teamId: string; teamName: string; channel: GraphChannel }[]
  >([]);
  const [activeTeamId, setActiveTeamId] = useState<string | null>(null);
  const [liveMessages, setLiveMessages] = useState<TeamMessage[]>([]);

  const demoChannel = teamChannels.find((c) => c.id === activeChannel) ?? teamChannels[0];
  const demoChat = teamChats.find((c) => c.id === activeChat) ?? teamChats[0];

  const demoMessages: TeamMessage[] = useMemo(() => {
    if (rail === "chat") {
      return [...demoChat.messages, ...(localMsgs[demoChat.id] ?? [])];
    }
    return [...demoChannel.messages, ...(localMsgs[demoChannel.id] ?? [])];
  }, [rail, demoChat, demoChannel, localMsgs]);

  const loadLiveDirectory = useCallback(async () => {
    if (!live) return;
    setLoading(true);
    setError(null);
    try {
      const [chats, teams] = await Promise.all([
        graphListChats(40),
        graphListTeams(),
      ]);
      setLiveChats(chats);
      setLiveTeams(teams);
      const channelBundles: {
        teamId: string;
        teamName: string;
        channel: GraphChannel;
      }[] = [];
      for (const t of teams.slice(0, 8)) {
        try {
          const chans = await graphListChannels(t.id);
          for (const c of chans) {
            channelBundles.push({
              teamId: t.id,
              teamName: t.displayName ?? "Team",
              channel: c,
            });
          }
        } catch {
          /* skip team without channel access */
        }
      }
      setLiveChannels(channelBundles);
      if (chats[0] && rail === "chat") setActiveChat(chats[0].id);
      if (channelBundles[0] && (rail === "channels" || rail === "teams")) {
        setActiveChannel(channelBundles[0].channel.id);
        setActiveTeamId(channelBundles[0].teamId);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load Teams data");
    } finally {
      setLoading(false);
    }
  }, [live, rail]);

  const loadLiveMessages = useCallback(async () => {
    if (!live) return;
    setLoading(true);
    setError(null);
    try {
      if (rail === "chat") {
        const msgs = await graphChatMessages(activeChat, 40);
        setLiveMessages(msgs.map(mapGraphMessage));
      } else if (rail === "channels" || rail === "teams") {
        const bundle = liveChannels.find((c) => c.channel.id === activeChannel);
        const teamId = activeTeamId ?? bundle?.teamId;
        if (!teamId) {
          setLiveMessages([]);
        } else {
          const msgs = await graphChannelMessages(teamId, activeChannel, 40);
          setLiveMessages(msgs.map(mapGraphMessage));
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load messages");
    } finally {
      setLoading(false);
    }
  }, [live, rail, activeChat, activeChannel, activeTeamId, liveChannels]);

  useEffect(() => {
    if (open && live) {
      void loadLiveDirectory();
    }
  }, [open, live, loadLiveDirectory]);

  useEffect(() => {
    if (open && live && (rail === "chat" || rail === "channels" || rail === "teams")) {
      void loadLiveMessages();
    }
  }, [open, live, rail, activeChat, activeChannel, loadLiveMessages]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "t") {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const send = async () => {
    const text = draft.trim();
    if (!text) return;

    if (!live) {
      const key = rail === "chat" ? demoChat.id : demoChannel.id;
      const msg: TeamMessage = {
        id: `local-${Date.now()}`,
        author: "You",
        avatar: "YO",
        body: text,
        time: "Just now",
      };
      setLocalMsgs((m) => ({ ...m, [key]: [...(m[key] ?? []), msg] }));
      setDraft("");
      return;
    }

    setDraft("");
    try {
      if (rail === "chat") {
        await graphSendChatMessage(activeChat, text);
      } else {
        const bundle = liveChannels.find((c) => c.channel.id === activeChannel);
        const teamId = activeTeamId ?? bundle?.teamId;
        if (!teamId) throw new Error("No team selected for channel");
        await graphSendChannelMessage(teamId, activeChannel, text);
      }
      await loadLiveMessages();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Send failed");
    }
  };

  const messages = live ? liveMessages : demoMessages;

  const headerTitle = (() => {
    if (!live) {
      return rail === "chat" ? demoChat.name : `#${demoChannel.name}`;
    }
    if (rail === "chat") {
      const c = liveChats.find((x) => x.id === activeChat);
      return c?.topic || c?.chatType || "Chat";
    }
    const b = liveChannels.find((c) => c.channel.id === activeChannel);
    return b ? `${b.teamName} / #${b.channel.displayName}` : "Channel";
  })();

  const widthClass = expanded
    ? "w-[min(100%,920px)]"
    : "w-[min(100%,min(420px,92vw))] sm:w-[min(420px,40vw)]";

  return (
    <>
      <div
        className="fixed inset-y-0 right-0 z-40 w-3 md:w-2"
        style={{ top: "var(--grok-banner-h, 0px)" }}
        onPointerDown={(e) => {
          const startX = e.clientX;
          const onMove = (ev: PointerEvent) => {
            if (startX - ev.clientX > 40) setOpen(true);
          };
          const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
        }}
        aria-hidden
      />

      <div
        className={cn(
          "teams-backdrop fixed inset-0 z-50 bg-fg/25 backdrop-blur-[2px]",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
        style={{ top: "var(--grok-banner-h, 0px)" }}
        onClick={() => setOpen(false)}
      />

      <aside
        className={cn(
          "teams-panel fixed bottom-0 right-0 z-50 flex h-[calc(100dvh-var(--grok-banner-h,0px))] flex-col border-l border-border bg-bg-elevated shadow-lg",
          widthClass,
          open ? "translate-x-0" : "translate-x-full",
        )}
        role="dialog"
        aria-label="Microsoft Teams panel"
        aria-hidden={!open}
      >
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-[#464775] px-3 text-white">
          <MessageSquare className="h-4 w-4 opacity-90" />
          <span className="flex-1 text-sm font-semibold">
            Teams {live ? "· Live" : "· Demo"}
          </span>
          {live && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-white hover:bg-white/15 hover:text-white"
              onClick={() => void loadLiveDirectory()}
              aria-label="Refresh"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-white hover:bg-white/15 hover:text-white"
            onClick={() => setExpanded(!expanded)}
            aria-label={expanded ? "Collapse panel" : "Expand panel"}
          >
            {expanded ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Expand className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-white hover:bg-white/15 hover:text-white"
            onClick={() => setOpen(false)}
            aria-label="Close Teams"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {!live && (
          <div className="border-b border-border bg-teams-muted px-3 py-2 text-xs text-fg">
            Demo messages.{" "}
            <button
              type="button"
              className="font-semibold text-teams underline"
              onClick={() => {
                setOpen(false);
                setModule("connections");
              }}
            >
              Sign in with Microsoft
            </button>{" "}
            to use your real Teams account.
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          <div className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-border bg-bg-subtle py-2">
            {(
              [
                ["chat", MessageSquare, "Chat"],
                ["channels", Hash, "Channels"],
                ["teams", Users, "Teams"],
                ["meetings", Video, "Meetings"],
              ] as const
            ).map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => setRail(id)}
                className={cn(
                  "flex h-11 w-11 flex-col items-center justify-center rounded-lg text-[9px] font-medium",
                  rail === id
                    ? "bg-teams-muted text-teams"
                    : "text-fg-muted hover:bg-bg-elevated",
                )}
              >
                <Icon className="mb-0.5 h-4 w-4" />
                {label.slice(0, 4)}
              </button>
            ))}
          </div>

          <div className="flex w-[140px] shrink-0 flex-col border-r border-border sm:w-[168px]">
            <div className="border-b border-border px-2 py-2 text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
              {rail === "chat"
                ? "Chats"
                : rail === "channels"
                  ? "Channels"
                  : rail === "meetings"
                    ? "Meetings"
                    : "Teams"}
            </div>
            <div className="flex-1 overflow-y-auto p-1">
              {loading && live && (
                <div className="flex justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin text-fg-muted" />
                </div>
              )}

              {rail === "chat" &&
                !live &&
                teamChats.map((c) => (
                  <ListBtn
                    key={c.id}
                    active={activeChat === c.id}
                    onClick={() => setActiveChat(c.id)}
                    title={c.name}
                    subtitle={c.unread > 0 ? `${c.unread} new` : undefined}
                  />
                ))}

              {rail === "chat" &&
                live &&
                liveChats.map((c) => (
                  <ListBtn
                    key={c.id}
                    active={activeChat === c.id}
                    onClick={() => setActiveChat(c.id)}
                    title={c.topic || c.chatType || "Chat"}
                    subtitle={c.chatType}
                  />
                ))}

              {(rail === "channels" || rail === "teams") &&
                !live &&
                teamChannels.map((c) => (
                  <ListBtn
                    key={c.id}
                    active={activeChannel === c.id && rail === "channels"}
                    onClick={() => {
                      setRail("channels");
                      setActiveChannel(c.id);
                    }}
                    title={`#${c.name}`}
                    subtitle={c.unread > 0 ? `${c.unread} new` : undefined}
                  />
                ))}

              {(rail === "channels" || rail === "teams") &&
                live &&
                liveChannels.map((c) => (
                  <ListBtn
                    key={`${c.teamId}-${c.channel.id}`}
                    active={activeChannel === c.channel.id}
                    onClick={() => {
                      setRail("channels");
                      setActiveChannel(c.channel.id);
                      setActiveTeamId(c.teamId);
                    }}
                    title={`#${c.channel.displayName ?? "channel"}`}
                    subtitle={c.teamName}
                  />
                ))}

              {rail === "meetings" && (
                <div className="space-y-2 p-2">
                  <div className="rounded-lg border border-border bg-bg p-3">
                    <div className="text-xs font-semibold">
                      {live ? "Open Teams calendar" : "Standup — Dock"}
                    </div>
                    <div className="mt-1 text-[11px] text-fg-muted">
                      {live
                        ? "Meetings list requires Calendar.Read (not requested by default)."
                        : "Today · 10:00 AM"}
                    </div>
                    <Button size="sm" variant="teams" className="mt-3 w-full">
                      <Video className="h-3.5 w-3.5" />
                      {live ? "Open Teams" : "Join"}
                    </Button>
                  </div>
                  {!live && (
                    <div className="rounded-lg border border-border bg-bg p-3">
                      <div className="text-xs font-semibold">Ship review</div>
                      <div className="mt-1 text-[11px] text-fg-muted">
                        Today · 3:00 PM
                      </div>
                      <Button size="sm" variant="outline" className="mt-3 w-full">
                        <Phone className="h-3.5 w-3.5" />
                        Details
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-11 shrink-0 items-center border-b border-border px-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{headerTitle}</div>
                <div className="truncate text-[11px] text-fg-muted">
                  {live
                    ? teamsAuth.displayName ?? "Microsoft Graph"
                    : "Warehouse collaboration (demo)"}
                </div>
              </div>
            </div>

            {error && (
              <div className="border-b border-border bg-danger-bg px-3 py-2 text-xs text-danger">
                {error}
              </div>
            )}

            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              {messages.length === 0 && !loading && (
                <p className="text-center text-sm text-fg-muted py-8">
                  No messages yet.
                </p>
              )}
              {messages.map((m) => (
                <div key={m.id} className="flex gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-muted text-[10px] font-semibold text-primary">
                    {m.avatar}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-xs font-semibold">{m.author}</span>
                      <span className="text-[10px] text-fg-subtle">{m.time}</span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm leading-snug text-fg">
                      {m.body}
                    </p>
                    {m.reactions && m.reactions.length > 0 && (
                      <div className="mt-1 flex gap-1">
                        {m.reactions.map((r) => (
                          <span
                            key={r.emoji}
                            className="rounded-full border border-border bg-bg-subtle px-1.5 py-0.5 text-[11px]"
                          >
                            {r.emoji} {r.count}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="shrink-0 border-t border-border p-2">
              <div className="flex gap-2">
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  placeholder={live ? "Message as you…" : "Type a message"}
                  className="h-10"
                />
                <Button size="icon" onClick={() => void send()} aria-label="Send">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

function ListBtn({
  active,
  onClick,
  title,
  subtitle,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  subtitle?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "mb-0.5 flex w-full flex-col rounded-md px-2 py-2 text-left text-xs",
        active ? "bg-teams-muted text-fg" : "hover:bg-bg-subtle",
      )}
    >
      <span className="truncate font-medium">{title}</span>
      {subtitle && (
        <span className="truncate text-[10px] text-fg-muted">{subtitle}</span>
      )}
    </button>
  );
}
