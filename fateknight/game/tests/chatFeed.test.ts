/** The on-screen chat feed's pure rules (ui/chatFeed.ts). */
import { describe, expect, it } from 'vitest';
import { FEED, feedAdd, feedDrop, feedPrune, partsOf } from '../src/ui/chatFeed';
import type { ChatMsg } from '../src/net/social';

const m = (id: number, t: number, over: Partial<ChatMsg> = {}): ChatMsg => ({ id, t, from: `p${id}`, name: `n${id}`, text: `hi ${id}`, ...over });
const NOW = 1_000_000, SRV = 5_000_000;
const o = { now: NOW, serverNow: SRV, blocked: new Set<string>() };

describe('chat feed', () => {
  it('adds new lines, each living FEED.ttl, newest FEED.max kept', () => {
    const ls = feedAdd([], [1, 2, 3, 4, 5, 6].map(i => m(i, SRV - 1000)), o);
    expect(ls.map(l => l.msg.id)).toEqual([3, 4, 5, 6]);
    expect(ls.every(l => l.until === NOW + FEED.ttl)).toBe(true);
    expect(FEED.max).toBeGreaterThanOrEqual(3);
    expect(FEED.max).toBeLessThanOrEqual(4);
  });
  it('shows a line once; hides blocked senders but never a system line; skips stale lines (no replay of old chat)', () => {
    const a = feedAdd([], [m(1, SRV - 1000)], o);
    expect(feedAdd(a, [m(1, SRV - 1000), m(2, SRV - 500)], o).map(l => l.msg.id)).toEqual([1, 2]);
    expect(feedAdd([], [m(3, SRV - 500, { from: 'bad' })], { ...o, blocked: new Set(['bad']) })).toEqual([]);
    expect(feedAdd([], [m(4, SRV - 500, { sys: true, from: 'sys' })], { ...o, blocked: new Set(['sys']) })).toHaveLength(1);
    expect(feedAdd([], [m(5, SRV - FEED.fresh - 1), m(6, SRV - FEED.fresh + 1)], o).map(l => l.msg.id)).toEqual([6]);
  });
  it('prunes by time (same array when nothing expired) and drops deleted ids', () => {
    const ls = feedAdd([], [m(1, SRV), m(2, SRV)], o);
    expect(feedPrune(ls, NOW + FEED.ttl - 1)).toBe(ls);
    expect(feedPrune(ls, NOW + FEED.ttl)).toEqual([]);
    expect(feedDrop(ls, [1]).map(l => l.msg.id)).toEqual([2]);
    expect(feedDrop(ls, [])).toBe(ls);
  });
  it('a line without parts is one plain piece; structured parts are kept in order', () => {
    expect(partsOf(m(1, 0))).toEqual([{ k: 'plain', t: 'hi 1' }]);
    const parts = [{ k: 'who' as const, t: 'A' }, { k: 'plain' as const, t: ' x ' }, { k: 'boss' as const, t: 'B' }, { k: 'floor' as const, t: 'ชั้น 10' }];
    expect(partsOf(m(2, 0, { parts }))).toEqual(parts);
  });
});
