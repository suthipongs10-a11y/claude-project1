/**
 * The on-screen chat feed (ui/socialUi.ts): the newest few world-chat lines that float up at the top of
 * the screen (hub, windows and fights alike) without opening the panel, each for FEED.ttl ms. Pure helpers (no DOM), tested in tests/chatFeed.test.ts.
 */
import type { ChatMsg, ChatPart } from '../net/social';

export const FEED = {
  /** lines on screen at most */
  max: 3,
  /** how long a line stays, ms */
  ttl: 9_000,
  /** the last part of it: the line drifts up and fades, ms */
  fade: 2_500,
  /** only lines this young (server clock, ms) are shown */
  fresh: 20_000,
} as const;

export interface FeedLine { msg: ChatMsg; until: number }

/**
 * Add what a read returned. Skips blocked senders (the local block list), lines already shown, and lines older than FEED.fresh by the
 * server's clock (the first read after load, or a page that was hidden for a while, must not replay the old chat). Keeps the newest FEED.max.
 */
export function feedAdd(lines: FeedLine[], msgs: ChatMsg[], o: { now: number; serverNow: number; blocked: ReadonlySet<string> }): FeedLine[] {
  const out = lines.slice();
  for (const m of msgs) {
    if (!m.sys && o.blocked.has(m.from)) continue;
    if (out.some(l => l.msg.id === m.id)) continue;
    if (o.serverNow - m.t > FEED.fresh) continue;
    out.push({ msg: m, until: o.now + FEED.ttl });
  }
  return out.slice(-FEED.max);
}
/** drop the lines whose time is up */
export const feedPrune = (lines: FeedLine[], now: number): FeedLine[] => (lines.some(l => l.until <= now) ? lines.filter(l => l.until > now) : lines);
/** an admin removed these messages: they leave the feed at once */
export const feedDrop = (lines: FeedLine[], ids: number[]): FeedLine[] => (ids.length ? lines.filter(l => !ids.includes(l.msg.id)) : lines);

/** the coloured pieces of a line: a structured system line as sent, anything else as one plain piece */
export const partsOf = (m: Pick<ChatMsg, 'text' | 'parts'>): ChatPart[] => (m.parts?.length ? m.parts : [{ k: 'plain', t: m.text }]);
