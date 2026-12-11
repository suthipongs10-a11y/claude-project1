/**
 * The tower board and the world chat over HTTP (server/src/social.ts). Light GETs and POSTs with the account's
 * bearer token; nothing here touches the profile. Without a configured API or a signed-in account every call is
 * unavailable and the UI says "ใช้ได้เมื่อเชื่อมต่อเซิร์ฟเวอร์".
 */
import { apiRoot } from './index';
import { STATE_KEY } from './cloud';

export interface BoardKnight { classId: string; rarity: number; level: number; name: string }
export interface TowerRow { rank: number; id: string; name: string; floor: number; at: number; league?: number; knight?: BoardKnight; you?: true; /** tournament title held */ title?: string }
export interface BoardReply { at: number; top: TowerRow[]; me: TowerRow | null }
export interface ChatMsg { id: number; t: number; from: string; name: string; league?: number; text: string; sys?: true; mine?: true; /** tournament title held */ title?: string }
export interface ChatReply { now: number; last: number; msgs: ChatMsg[]; del: number[]; me?: { canPost: boolean; why?: string; until?: number } }

const token = (): string | undefined => {
  try { return JSON.parse(localStorage.getItem(STATE_KEY) || '{}').token; } catch { return undefined; }
};

/** the server can be asked (an API is configured and this device has an account) */
export const socialOnline = () => !!apiRoot() && !!token();

export interface Reply<T> { ok: boolean; status: number; body?: T & { message?: string; error?: string } }
async function req<T>(method: 'GET' | 'POST', path: string, body?: unknown, waitMs = 8000): Promise<Reply<T>> {
  const api = apiRoot(), t = token();
  if (!api || !t) return { ok: false, status: 0 };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), waitMs);
  try {
    const r = await fetch(api + path, {
      method, signal: ctl.signal, cache: 'no-store', credentials: 'same-origin',
      headers: { authorization: `Bearer ${t}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { ok: r.ok, status: r.status, body: await r.json().catch(() => undefined) };
  } catch {
    return { ok: false, status: 0 };
  } finally { clearTimeout(timer); }
}

/** guild chat (server/src/guild.ts registerGuildChat): members only */
export interface GuildChatMsg { id: number; t: number; from: string; name: string; text: string; mine?: true }
export const guildChatRead = (since: number) => req<{ now: number; last: number; msgs: GuildChatMsg[] }>('GET', `/guild/chat${since ? `?since=${since}` : ''}`);
export const guildChatPost = (text: string, cid: string) => req<{ ok: true; msg: GuildChatMsg }>('POST', '/guild/chat', { text, cid });
export const fetchBoard = () => req<BoardReply>('GET', '/board/tower');
export const chatRead = (since: number, dt: number) => req<ChatReply>('GET', `/chat?since=${since}&dt=${dt}`);
export const chatPeek = () => req<{ now: number; last: number }>('GET', '/chat?peek=1');
export const chatPost = (text: string, cid: string) => req<{ ok: true; msg: ChatMsg; until?: number }>('POST', '/chat', { text, cid });
export const chatReport = (id: number, reason: string) => req<{ ok: true; message: string }>('POST', '/chat/report', { id, reason });
