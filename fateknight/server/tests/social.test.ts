/**
 * The tower leaderboard and the world chat (src/social.ts, src/chatText.ts): pure text rules, the DB functions with
 * a controlled clock, the engine hook that moves the board, and the HTTP routes.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { openDb, type DB } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { runToEnd } from '../src/verify.js';
import { cleanText, maskWords } from '../src/chatText.js';
import {
  boardMe, boardTop, BOARD, CHAT, chatDelete, chatMute, chatReports, floorWon, nameOf, noteProgress, postChat,
  readChat, reportChat, resetSocialCaches, socialHousekeeping,
} from '../src/social.js';
import { runAdmin } from '../src/admin.js';
import type { Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';
import { edit, makeServer } from './helpers.js';

const T0 = Date.UTC(2026, 11, 10, 8);

function world() {
  const db = openDb(':memory:');
  const join = (seed: string, floor = 10, level = 40) => {
    const account = createAccount(db);
    const p = veteran(`social-${seed}`, floor, level);
    insertProfile(db, account, p, 'new');
    return { account, p };
  };
  return { db, join };
}
const won = (floor: number) => ({ fights: [{ floor, won: true }] });

beforeEach(() => resetSocialCaches());

describe('chat text', () => {
  it('keeps plain text, strips markup, invisible and control characters, replaces links', () => {
    expect(cleanText('  สวัสดี   ทุกคน  ')).toEqual({ ok: true, text: 'สวัสดี ทุกคน' });
    expect(cleanText('<b>hi</b><script>alert(1)</script>').text).toBe('hialert(1)');
    expect(cleanText('a\u0000b‮c​d\u0007e\nf').text).toBe('abcde f');
    expect(cleanText('ไปที่ https://evil.example/x และ free.xyz').text).toBe('ไปที่ [ลิงก์] และ [ลิงก์]');
    expect(cleanText('ก' + 'ิ'.repeat(30)).text).toBe('กิิ');
  });
  it('refuses empty, oversized and non-text', () => {
    expect(cleanText('   ​ ').ok).toBe(false);
    expect(cleanText('<i></i>').ok).toBe(false);
    expect(cleanText('ก'.repeat(CHAT.maxLen)).ok).toBe(true);
    expect(cleanText('ก'.repeat(CHAT.maxLen + 1)).ok).toBe(false);
    expect(cleanText('x'.repeat(100_000)).ok).toBe(false);
    expect(cleanText(42).ok).toBe(false);
    expect(cleanText({ text: 'hi' }).ok).toBe(false);
  });
  it('masks rude words (Thai inside text, English as words with look-alikes) but not innocent words that contain them', () => {
    expect(maskWords('ไอ้ควาย')).not.toContain('ควาย');
    expect(maskWords('fuck you')).toBe('＊＊＊＊ you');
    expect(maskWords('F.U.C.K')).toBe('F.U.C.K'); // separators are not chased: the report button covers the rest
    expect(maskWords('sh1t')).toBe('＊＊＊＊');
    expect(maskWords('เปิดหีบสมบัติ')).toBe('เปิดหีบสมบัติ');
    expect(maskWords('class assassin')).toBe('class assassin');
  });
});

describe('chat posting rules', () => {
  it('posts, then enforces the 3-second gap, 20 per 5 minutes and repeats', () => {
    const w = world();
    const a = w.join('a');
    const r1 = postChat(w.db, a.account, 'สวัสดี', 'cid-0001', T0);
    expect(r1).toMatchObject({ ok: true, msg: { text: 'สวัสดี', name: nameOf(w.db, a.account), mine: true } });
    expect(postChat(w.db, a.account, 'อีกที', undefined, T0 + 1_000)).toMatchObject({ ok: false, code: 429 });
    expect(postChat(w.db, a.account, 'สวัสดี', undefined, T0 + 3_000)).toMatchObject({ ok: true });
    expect(postChat(w.db, a.account, 'สวัสดี', undefined, T0 + 6_000)).toMatchObject({ ok: false, error: 'repeat' });
    let t = T0 + 6_000;
    for (let i = 2; i < CHAT.per5min; i++) { t += 3_000; expect(postChat(w.db, a.account, `ข้อความ ${i}`, undefined, t)).toMatchObject({ ok: true }); }
    expect(postChat(w.db, a.account, 'เกิน', undefined, t + 3_000)).toMatchObject({ ok: false, code: 429 });
    expect(postChat(w.db, a.account, 'ได้แล้ว', undefined, t + 300_000)).toMatchObject({ ok: true });
  });
  it('a retried post (same cid) is stored once', () => {
    const w = world();
    const a = w.join('b');
    const r1 = postChat(w.db, a.account, 'ครั้งเดียว', 'retry-abc', T0);
    const r2 = postChat(w.db, a.account, 'ครั้งเดียว', 'retry-abc', T0 + 500); // inside the gap: still the same answer
    expect(r2).toEqual(r1);
    expect(readChat(w.db, a.account, 0, 0, T0).msgs).toHaveLength(1);
  });
  it('refuses a muted account, an account without a profile and one below the floor gate', () => {
    const w = world();
    const a = w.join('m');
    chatMute(w.db, a.account, 10, 'spam', T0);
    expect(postChat(w.db, a.account, 'hi', undefined, T0 + 1)).toMatchObject({ ok: false, code: 403, error: 'muted' });
    expect(postChat(w.db, a.account, 'hi', undefined, T0 + 10 * 60_000 + 1)).toMatchObject({ ok: true });
    const bare = createAccount(w.db);
    expect(postChat(w.db, bare, 'hi', undefined, T0)).toMatchObject({ ok: false, error: 'no_profile' });
    const fresh = w.join('fresh', 0, 1);
    expect(postChat(w.db, fresh.account, 'hi', undefined, T0)).toMatchObject({ ok: false, error: 'locked' });
  });
  it('reads newest first time, then only newer; admin deletions reach clients through dt', () => {
    const w = world();
    const a = w.join('r1'), b = w.join('r2');
    for (let i = 0; i < 60; i++) postChat(w.db, i % 2 ? a.account : b.account, `m${i}`, undefined, T0 + i * 20_000);
    const first = readChat(w.db, a.account, 0, 0, T0);
    expect(first.msgs).toHaveLength(CHAT.first);
    expect(first.msgs.at(-1)!.text).toBe('m59');
    expect(first.msgs.filter(m => m.mine).every(m => /[13579]$/.test(m.text))).toBe(true);
    postChat(w.db, a.account, 'ใหม่', undefined, T0 + 9_999_000);
    expect(readChat(w.db, a.account, first.last, 0, T0).msgs.map(m => m.text)).toEqual(['ใหม่']);
    const del = chatDelete(w.db, first.last, {}, T0 + 10_000_000);
    expect(del.deleted).toBe(1);
    const after = readChat(w.db, a.account, first.last, T0 + 9_999_999, T0);
    expect(after.del).toEqual([first.last]);
    expect(readChat(w.db, a.account, 0, 0, T0).msgs.some(m => m.id === first.last)).toBe(false);
  });
  it('reports: stored with a snapshot, once per reporter, not own or system lines, rate-limited', () => {
    const w = world();
    const a = w.join('p1'), b = w.join('p2');
    const m = postChat(w.db, a.account, 'ข้อความที่ถูกรายงาน', undefined, T0);
    if (!m.ok) throw new Error('post failed');
    expect(reportChat(w.db, a.account, m.msg.id, 'x', T0).ok).toBe(false);
    expect(reportChat(w.db, b.account, m.msg.id, '<b>หยาบ</b>', T0)).toMatchObject({ ok: true, message: 'ส่งรายงานแล้ว ขอบคุณ' });
    expect(reportChat(w.db, b.account, m.msg.id, 'again', T0)).toMatchObject({ ok: true, message: 'รายงานข้อความนี้ไปแล้ว' });
    expect(reportChat(w.db, b.account, 99999, '', T0).code).toBe(404);
    const rows = chatReports(w.db);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ reason: 'หยาบ', snapshot: { account: a.account, text: 'ข้อความที่ถูกรายงาน' } });
    for (let i = 0; i < 12; i++) postChat(w.db, a.account, `x${i}`, undefined, T0 + (i + 1) * 3_000);
    const ids = readChat(w.db, b.account, 0, 0, T0).msgs.map(x => x.id);
    const res = ids.slice(1).map(id => reportChat(w.db, b.account, id, '', T0 + 60_000).code);
    expect(res.filter(c => c === 200)).toHaveLength(CHAT.reportsPerHour - 1);
    expect(res.at(-1)).toBe(429);
  });
  it('housekeeping keeps the newest 500 and nothing older than 7 days', () => {
    const w = world();
    const a = w.join('h');
    const ins = w.db.prepare("INSERT INTO chat_messages (ts, account_id, pub, name, text) VALUES (?, ?, 'p', 'n', 't')");
    for (let i = 0; i < 700; i++) ins.run(T0 - 8 * 864e5 + i * 1_000 * (i < 100 ? 1 : 1_000), a.account);
    const r = socialHousekeeping(w.db, T0);
    const left = w.db.prepare('SELECT COUNT(*) AS n, MIN(ts) AS t FROM chat_messages').get() as { n: number; t: number };
    expect(left.n).toBeLessThanOrEqual(CHAT.keep);
    expect(left.t).toBeGreaterThanOrEqual(T0 - 7 * 864e5);
    expect(r.messages).toBe(700 - left.n);
  });
});

describe('tower board', () => {
  it('counts only floors won on the server: battleFinish and sweepRun', () => {
    expect(floorWon('battleFinish', 7, { won: true })).toBe(7);
    expect(floorWon('battleFinish', 7, { won: false })).toBeUndefined();
    expect(floorWon('sweepRun', undefined, { fights: [{ floor: 3, won: true }, { floor: 10, won: true }, { floor: 11, won: false }] })).toBe(10);
    expect(floorWon('chooseNode', 7, { won: true })).toBeUndefined();
  });
  it('orders by floor, then who got there first; own rank beyond the top list', () => {
    const w = world();
    const ps = Array.from({ length: BOARD.top + 5 }, (_, i) => w.join(`b${i}`));
    ps.forEach((x, i) => noteProgress(w.db, x.account, 'sweepRun', undefined, won(10 + (i % 7)), x.p, T0 + i));
    const top = boardTop(w.db, T0 + 100);
    expect(top).toHaveLength(BOARD.top);
    for (let i = 1; i < top.length; i++) expect(top[i - 1].floor > top[i].floor || (top[i - 1].floor === top[i].floor && top[i - 1].at <= top[i].at)).toBe(true);
    expect(top[0]).toMatchObject({ rank: 1, floor: 16, knight: { level: 40 } });
    const last = ps.at(-1)!;
    const me = boardMe(w.db, last.account)!;
    const all = [...ps.keys()].map(i => ({ f: 10 + (i % 7), t: i })).sort((x, y) => y.f - x.f || x.t - y.t);
    expect(me.rank).toBe(all.findIndex(r => r.t === ps.length - 1) + 1);
    expect(JSON.stringify(top)).not.toContain(last.account); // account ids are never shown
  });
  it('a lower floor never moves a row down; the cache holds the list for a minute', () => {
    const w = world();
    const a = w.join('c1');
    noteProgress(w.db, a.account, 'battleFinish', 12, { won: true }, a.p, T0);
    noteProgress(w.db, a.account, 'battleFinish', 5, { won: true }, a.p, T0 + 10);
    expect(boardMe(w.db, a.account)).toMatchObject({ floor: 12, at: T0 });
    expect(boardTop(w.db, T0)).toHaveLength(1);
    const b = w.join('c2');
    w.db.prepare('INSERT INTO tower_board (account_id, pub, floor, reached_at, updated_at) VALUES (?, ?, 1, 1, 1)').run(b.account, 'manual');
    expect(boardTop(w.db, T0 + BOARD.cacheMs - 1)).toHaveLength(1);
    expect(boardTop(w.db, T0 + BOARD.cacheMs)).toHaveLength(2);
  });
  it('a new first place posts one system line (at most one per 10 minutes)', () => {
    const w = world();
    const a = w.join('s1'), b = w.join('s2');
    noteProgress(w.db, a.account, 'sweepRun', undefined, won(10), a.p, T0); // the first row ever: no line
    noteProgress(w.db, b.account, 'sweepRun', undefined, won(20), b.p, T0 + 1);
    noteProgress(w.db, a.account, 'sweepRun', undefined, won(30), a.p, T0 + 2); // within 10 minutes: no line
    noteProgress(w.db, b.account, 'sweepRun', undefined, won(40), b.p, T0 + CHAT.systemGapMs + 1);
    const sys = readChat(w.db, a.account, 0, 0, T0).msgs.filter(m => m.sys && !m.parts); // (the boss lines have their own tests, tests/profile.test.ts)
    expect(sys.map(m => m.text)).toEqual([`⚑ ${nameOf(w.db, b.account)} ขึ้นอันดับ 1 หอคอย — ชั้น 20`, `⚑ ${nameOf(w.db, b.account)} ขึ้นอันดับ 1 หอคอย — ชั้น 40`]);
    expect(reportChat(w.db, a.account, sys[0].id, '', T0).code).toBe(404);
  });
  it('the engine moves the board after a server-played sweep (and an imported save starts at 0)', async () => {
    const db = openDb(':memory:');
    const e: Engine = { db, now: () => T0, verify: async s => runToEnd(s) };
    const account = createAccount(db);
    insertProfile(db, account, veteran('social-engine', 10, 40), 'import');
    expect(boardMe(db, account)).toBeUndefined();
    const r = await runCommand(e, { account, cmd: 'sweepRun', args: { base: 0 }, baseRev: loadRow(db, account)!.rev, key: 'sweep-board-1' });
    expect((r.body as { ok: boolean }).ok).toBe(true);
    expect(boardMe(db, account)).toMatchObject({ rank: 1, floor: 10, at: T0 });
  });
});

describe('admin CLI', () => {
  it('chat-mute / chat-unmute / chat-delete / chat-reports / chat-log', () => {
    const w = world();
    const a = w.join('adm');
    postChat(w.db, a.account, 'ทดสอบ', undefined, Date.now());
    expect(runAdmin(['chat-mute', a.account, '30', 'spam'], w.db)).toMatchObject({ account: a.account, reason: 'spam' });
    expect(postChat(w.db, a.account, 'x', undefined, Date.now() + 5_000)).toMatchObject({ error: 'muted' });
    expect(runAdmin(['chat-unmute', a.account], w.db)).toMatchObject({ removed: 1 });
    const log = runAdmin(['chat-log', a.account], w.db) as { id: number }[];
    expect(log).toHaveLength(1);
    expect(runAdmin(['chat-delete', String(log[0].id), '--all'], w.db)).toMatchObject({ deleted: 1 });
    expect(runAdmin(['chat-reports', '--hours', '1'], w.db)).toEqual([]);
    expect(() => runAdmin(['chat-mute', a.account, 'x', 'r'], w.db)).toThrow(/usage/);
  });
});

describe('HTTP routes', () => {
  it('guests read; posting needs floor 5; abuse refused by schema or rules; board answers with own rank', async () => {
    const s = await makeServer();
    const g = await s.guest();
    const h = s.auth(g.token);
    const read = await s.app.inject({ url: '/api/v1/chat', headers: h });
    expect(read.statusCode).toBe(200);
    expect(read.json()).toMatchObject({ msgs: [], del: [], me: { canPost: false } });
    expect((await s.app.inject({ url: '/api/v1/chat' })).statusCode).toBe(401);
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/chat', headers: h, payload: { text: 'hi' } })).json()).toMatchObject({ error: 'no_profile' });

    const p = await s.player({ profile: (x: Profile) => { x.stats.highestFloor = 6; } });
    const post = (payload: unknown) => s.app.inject({ method: 'POST', url: '/api/v1/chat', headers: p.h, payload: payload as object });
    const ok = await post({ text: '<img src=x onerror=alert(1)>สวัสดี‮', cid: 'abc123' });
    expect(ok.statusCode).toBe(201);
    expect(ok.json().msg.text).toBe('สวัสดี');
    expect((await post({ text: 'เร็วไป' })).statusCode).toBe(429);
    expect((await post({ text: 'x'.repeat(2_000) })).statusCode).toBe(400);
    expect((await post({ text: 'hi', cid: '<bad>' })).statusCode).toBe(400);
    expect((await post({ text: { a: 1 } })).statusCode).toBe(400);
    expect((await post({})).statusCode).toBe(400);
    const again = await post({ text: '<img src=x onerror=alert(1)>สวัสดี‮', cid: 'abc123' });
    expect(again.statusCode).toBe(201);
    expect(again.json().msg.id).toBe(ok.json().msg.id);

    const seen = (await s.app.inject({ url: `/api/v1/chat?since=0`, headers: h })).json();
    expect(seen.msgs.map((m: { text: string }) => m.text)).toEqual(['สวัสดี']);
    expect(seen.msgs[0].mine).toBeUndefined();
    expect(JSON.stringify(seen)).not.toContain(p.accountId);
    expect((await s.app.inject({ url: `/api/v1/chat?peek=1`, headers: h })).json().last).toBe(seen.last);
    expect((await s.app.inject({ url: `/api/v1/chat?since=-1`, headers: h })).statusCode).toBe(400);

    const rep = await s.app.inject({ method: 'POST', url: '/api/v1/chat/report', headers: h, payload: { id: seen.last, reason: 'spam' } });
    expect(rep.statusCode).toBe(200);
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/chat/report', headers: h, payload: { id: 'x' } })).statusCode).toBe(400);

    edit(s.db, p.accountId, x => { x.stats.highestFloor = 6; });
    const board = await s.app.inject({ url: '/api/v1/board/tower', headers: p.h });
    expect(board.statusCode).toBe(200);
    expect(board.json()).toMatchObject({ top: [], me: null });
    await s.app.close();
  });
});

export type { DB };
