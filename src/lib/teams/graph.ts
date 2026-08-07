import { getGraphToken } from "./msal";

const GRAPH = "https://graph.microsoft.com/v1.0";

async function graphFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getGraphToken();
  const res = await fetch(`${GRAPH}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Graph ${res.status} ${path}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export type GraphUser = {
  id: string;
  displayName?: string;
  mail?: string;
  userPrincipalName?: string;
};

export type GraphChat = {
  id: string;
  topic?: string;
  chatType?: string;
  lastUpdatedDateTime?: string;
};

export type GraphTeam = {
  id: string;
  displayName?: string;
  description?: string;
};

export type GraphChannel = {
  id: string;
  displayName?: string;
  description?: string;
};

export type GraphMessage = {
  id: string;
  body?: { content?: string; contentType?: string };
  from?: { user?: { displayName?: string; id?: string } };
  createdDateTime?: string;
  reactions?: { reactionType?: string; user?: { displayName?: string } }[];
};

function stripHtml(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .trim();
}

export async function graphMe() {
  return graphFetch<GraphUser>("/me");
}

export async function graphListChats(top = 30) {
  const data = await graphFetch<{ value: GraphChat[] }>(
    `/me/chats?$top=${top}&$orderby=lastUpdatedDateTime desc`,
  );
  return data.value ?? [];
}

export async function graphListTeams() {
  const data = await graphFetch<{ value: GraphTeam[] }>("/me/joinedTeams");
  return data.value ?? [];
}

export async function graphListChannels(teamId: string) {
  const data = await graphFetch<{ value: GraphChannel[] }>(
    `/teams/${encodeURIComponent(teamId)}/channels`,
  );
  return data.value ?? [];
}

export async function graphChatMessages(chatId: string, top = 40) {
  const data = await graphFetch<{ value: GraphMessage[] }>(
    `/chats/${encodeURIComponent(chatId)}/messages?$top=${top}`,
  );
  return (data.value ?? []).reverse();
}

export async function graphChannelMessages(
  teamId: string,
  channelId: string,
  top = 40,
) {
  const data = await graphFetch<{ value: GraphMessage[] }>(
    `/teams/${encodeURIComponent(teamId)}/channels/${encodeURIComponent(channelId)}/messages?$top=${top}`,
  );
  return (data.value ?? []).reverse();
}

export async function graphSendChatMessage(chatId: string, content: string) {
  return graphFetch<GraphMessage>(
    `/chats/${encodeURIComponent(chatId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({
        body: { contentType: "text", content },
      }),
    },
  );
}

export async function graphSendChannelMessage(
  teamId: string,
  channelId: string,
  content: string,
) {
  return graphFetch<GraphMessage>(
    `/teams/${encodeURIComponent(teamId)}/channels/${encodeURIComponent(channelId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({
        body: { contentType: "text", content },
      }),
    },
  );
}

export function mapGraphMessage(m: GraphMessage) {
  const raw = m.body?.content ?? "";
  const body =
    m.body?.contentType === "html" ? stripHtml(raw) : raw || "(empty)";
  const author = m.from?.user?.displayName ?? "Unknown";
  const initials = author
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const time = m.createdDateTime
    ? new Date(m.createdDateTime).toLocaleString()
    : "";
  return {
    id: m.id,
    author,
    avatar: initials || "?",
    body,
    time,
    reactions: (m.reactions ?? []).reduce(
      (acc, r) => {
        const emoji = r.reactionType ?? "like";
        const found = acc.find((x) => x.emoji === emoji);
        if (found) found.count += 1;
        else acc.push({ emoji, count: 1 });
        return acc;
      },
      [] as { emoji: string; count: number }[],
    ),
  };
}
