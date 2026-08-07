/**
 * In-memory Fishbowl session (token) store for the app server process.
 * Survives HMR poorly — reconnect after restart. Not multi-tenant secure
 * beyond a random connection key held only by the client who logged in.
 */

export interface StoredSession {
  baseUrl: string;
  token: string;
  userFullName: string;
  serverVersion?: string;
  connectedAt: string;
  username: string;
}

const sessions = new Map<string, StoredSession>();

export function putSession(connectionId: string, session: StoredSession) {
  sessions.set(connectionId, session);
}

export function getSession(connectionId: string) {
  return sessions.get(connectionId) ?? null;
}

export function deleteSession(connectionId: string) {
  sessions.delete(connectionId);
}

export function normalizeBaseUrl(url: string) {
  let u = url.trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(u)) u = `http://${u}`;
  return u;
}
