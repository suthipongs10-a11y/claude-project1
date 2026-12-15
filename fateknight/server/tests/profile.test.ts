/**
 * The account profile (src/profile.ts): the once-only display name, the profile picture, nameOf preferring the
 * name, and the structured boss announcement (src/social.ts noteProgress).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { insertProfile } from '../src/store.js';
import { cleanDisplayName, displayNameOf, ownedClasses, setAvatar, setDisplayName, nameKey } from '../src/profile.js';
import { boardTop, bossNameTh, nameOf, noteProgress, postChat, readChat, resetSocialCaches } from '../src/social.js';
import { veteran } from './fixtures.js';
import { makeServer } from './helpers.js';

const T0 = Date.UTC(2026, 11, 10, 8);
function world() {
  const db = openDb(':memory:');
  const join = (seed: string, floor = 10) => {
    const account = createAccount(db);
    const p = veteran(`prof-${seed}`, floor, 30);
    insertProfile(db, account, p, 'new');
    return { account, p };
  };
  return { db, join };
}
beforeEach(() => resetSocialCaches());

describe('display name rules', () => {
  it('accepts a clean 3-16 character name (Thai and Latin)', () => {
    expect(cleanDisplayName('Mirelle')).toEqual({ ok: true, name: 'Mirelle' });
    expect(cleanDisplayName('ดาบเงา')).toEqual({ ok: true, name: 'ดาบเงา' });
    expect(cleanDisplayName('Sir Lancelot')).toMatchObject({ ok: true });
    expect(cleanDisplayName('a'.repeat(16))).toMatchObject({ ok: true });
  });
  it('refuses too short, too long, spaces at the ends, line breaks, doubled spaces and hidden characters', () => {
    expect(cleanDisplayName('ab')).toMatchObject({ ok: false, error: 'too_short' });
    expect(cleanDisplayName('a'.repeat(17))).toMatchObject({ ok: false, error: 'too_long' });
    for (const bad of [' Mirelle', 'Mirelle ', 'Mi\nrelle', 'Mi  relle', 'Mi​relle', 'Mi‮relle', '<b>Mirelle</b>', 'visit free.xyz now', 42, null, undefined]) {
      expect(cleanDisplayName(bad), String(bad)).toMatchObject({ ok: false });
    }
  });
  it('refuses a name the chat cleaner would mask', () => {
    expect(cleanDisplayName('fuck')).toMatchObject({ ok: false });
    expect(cleanDisplayName('ไอ้ควาย')).toMatchObject({ ok: false });
    expect(cleanDisplayName('class assassin')).toMatchObject({ ok: true });
  });
  it('refuses the public alias and reserved words', () => {
    expect(cleanDisplayName('pub-AAAAAAAAAAAAAAAA')).toMatchObject({ ok: false });
    expect(cleanDisplayName('x-pub-AAAAAAAAAAAAAAAA')).toMatchObject({ ok: false });
    expect(cleanDisplayName('ประกาศ')).toMatchObject({ ok: false, error: 'reserved' });
    expect(cleanDisplayName('ADMIN')).toMatchObject({ ok: false, error: 'reserved' });
  });
  it('compares names without case and without full-width look-alikes', () => {
    expect(nameKey('Ｍirelle')).toBe(nameKey('mirELLE'));
  });
});

describe('setting the name', () => {
  it('sets once: a second attempt is refused, in Thai, and keeps the first', () => {
    const w = world(); const a = w.join('a');
    expect(setDisplayName(w.db, a.account, 'Mirelle', T0)).toMatchObject({ ok: true, card: { name: 'Mirelle', canRename: false } });
    const again = setDisplayName(w.db, a.account, 'Other', T0 + 1);
    expect(again).toMatchObject({ ok: false, code: 403, error: 'name_locked' });
    expect(again.ok === false && again.message).toContain('ครั้งเดียว');
    expect(displayNameOf(w.db, a.account)).toBe('Mirelle');
  });
  it('a refused name does not use up the one chance', () => {
    const w = world(); const a = w.join('a');
    expect(setDisplayName(w.db, a.account, 'ab', T0)).toMatchObject({ ok: false });
    expect(setDisplayName(w.db, a.account, 'Mirelle', T0)).toMatchObject({ ok: true });
  });
  it('is unique ignoring case', () => {
    const w = world(); const a = w.join('a'); const b = w.join('b');
    expect(setDisplayName(w.db, a.account, 'Mirelle', T0)).toMatchObject({ ok: true });
    expect(setDisplayName(w.db, b.account, 'MIRELLE', T0)).toMatchObject({ ok: false, code: 409, error: 'name_taken' });
    expect(setDisplayName(w.db, b.account, 'Ｍirelle', T0)).toMatchObject({ ok: false, error: 'name_taken' });
    expect(displayNameOf(w.db, b.account)).toBeUndefined();
    expect(setDisplayName(w.db, b.account, 'Mirelle2', T0)).toMatchObject({ ok: true });
  });
  it('nameOf prefers the display name; chat, board and the arena row follow', () => {
    const w = world(); const a = w.join('a');
    const generated = nameOf(w.db, a.account);
    w.db.prepare("INSERT INTO arena_players (account_id, pub, name, rating, season, day, week, created_at, updated_at) VALUES (?, 'p:xyz', 'Old Lane Name', 1000, 0, 0, 0, 0, 0)").run(a.account);
    expect(nameOf(w.db, a.account)).toBe('Old Lane Name');
    expect(generated).toBeTruthy();
    setDisplayName(w.db, a.account, 'Mirelle', T0);
    expect(nameOf(w.db, a.account)).toBe('Mirelle');
    expect((w.db.prepare('SELECT name FROM arena_players WHERE account_id = ?').get(a.account) as { name: string }).name).toBe('Mirelle');
    noteProgress(w.db, a.account, 'sweepRun', undefined, { fights: [{ floor: 3, won: true }] }, a.p, T0);
    expect(boardTop(w.db, T0)[0].name).toBe('Mirelle');
  });
});

describe('avatar', () => {
  it('must be a class in the collection book; can change any time', () => {
    const w = world(); const a = w.join('a');
    const owned = ownedClasses(w.db, a.account);
    expect(owned.length).toBeGreaterThan(0);
    expect(setAvatar(w.db, a.account, owned[0])).toMatchObject({ ok: true, card: { avatar: owned[0] } });
    if (owned[1]) expect(setAvatar(w.db, a.account, owned[1])).toMatchObject({ ok: true, card: { avatar: owned[1] } });
    expect(setAvatar(w.db, a.account, 'K_NOPE')).toMatchObject({ ok: false, code: 400 });
    expect(setAvatar(w.db, a.account, '__proto__')).toMatchObject({ ok: false, code: 400 });
    expect(setAvatar(w.db, a.account, 42)).toMatchObject({ ok: false, code: 400 });
  });
  it('a class the account does not own is refused', async () => {
    const { CLASSES } = await import('../src/shared.js');
    const w = world(); const a = w.join('a');
    const owned = new Set(ownedClasses(w.db, a.account));
    const other = Object.keys(CLASSES).find(id => !owned.has(id))!;
    expect(setAvatar(w.db, a.account, other)).toMatchObject({ ok: false, code: 403, error: 'not_owned' });
  });
  it('is stored with the chat line and shown on the board', () => {
    const w = world(); const a = w.join('a');
    const c = ownedClasses(w.db, a.account)[0];
    setAvatar(w.db, a.account, c);
    const r = postChat(w.db, a.account, 'สวัสดี', undefined, T0);
    expect(r).toMatchObject({ ok: true, msg: { avatar: c } });
    noteProgress(w.db, a.account, 'sweepRun', undefined, { fights: [{ floor: 3, won: true }] }, a.p, T0);
    expect(boardTop(w.db, T0)[0].avatar).toBe(c);
  });
});

describe('boss announcement', () => {
  const ann = (w: { db: ReturnType<typeof openDb> }, acc: string, t: number) => readChat(w.db, acc, 0, 0, t).msgs.filter(m => m.parts); // (the board's own first-place line has no parts)
  const won = (...floors: number[]) => ({ fights: floors.map(floor => ({ floor, won: true })) });
  it('is posted once, with structured parts, the first time past a floor that is a multiple of 10', () => {
    const w = world(); const a = w.join('a');
    setDisplayName(w.db, a.account, 'Mirelle', T0);
    noteProgress(w.db, a.account, 'sweepRun', undefined, won(8, 9), a.p, T0);
    expect(readChat(w.db, a.account, 0, 0, T0).msgs).toHaveLength(0);
    noteProgress(w.db, a.account, 'battleFinish', 10, { won: true }, a.p, T0 + 10);
    const m = ann(w, a.account, T0 + 20);
    expect(m).toHaveLength(1);
    expect(m[0].sys).toBe(true);
    expect(m[0].parts).toEqual([
      { k: 'plain', t: '⚔ ' }, { k: 'who', t: 'Mirelle' }, { k: 'plain', t: ' ปราบ ' }, { k: 'boss', t: bossNameTh(10) },
      { k: 'plain', t: ' ที่ ' }, { k: 'floor', t: 'ชั้น 10' }, { k: 'plain', t: ' ได้แล้ว!' }]);
    expect(m[0].text).toBe(`⚔ Mirelle ปราบ ${bossNameTh(10)} ที่ ชั้น 10 ได้แล้ว!`);
    expect(bossNameTh(10)).toBe('ผู้พิทักษ์พงหนาม');
    // winning floor 10 again (or a lower one) never announces again
    noteProgress(w.db, a.account, 'battleFinish', 10, { won: true }, a.p, T0 + 30);
    noteProgress(w.db, a.account, 'sweepRun', undefined, won(5, 10), a.p, T0 + 40);
    expect(ann(w, a.account, T0 + 50)).toHaveLength(1);
    // the next big boss does
    noteProgress(w.db, a.account, 'battleFinish', 20, { won: true }, a.p, T0 + 60);
    const m2 = ann(w, a.account, T0 + 70);
    expect(m2).toHaveLength(2);
    expect(m2[1].parts!.find(x => x.k === 'floor')!.t).toBe('ชั้น 20');
  });
  it('a lost fight, a mid floor or a mini-boss floor does not announce', () => {
    const w = world(); const a = w.join('a');
    noteProgress(w.db, a.account, 'battleFinish', 10, { won: false }, a.p, T0);
    noteProgress(w.db, a.account, 'battleFinish', 5, { won: true }, a.p, T0 + 1);
    noteProgress(w.db, a.account, 'battleFinish', 9, { won: true }, a.p, T0 + 2);
    expect(ann(w, a.account, T0 + 3)).toHaveLength(0);
  });
  it('is not held back by the 10-minute gap of the first-place line, and does not take its slot', () => {
    const w = world(); const a = w.join('a'); const b = w.join('b');
    noteProgress(w.db, a.account, 'battleFinish', 10, { won: true }, a.p, T0);
    noteProgress(w.db, b.account, 'battleFinish', 10, { won: true }, b.p, T0 + 5);
    const m = ann(w, a.account, T0 + 10);
    expect(m).toHaveLength(2);
    expect(m.every(x => x.sys && x.parts)).toBe(true);
  });
  it('the parts survive the HTTP route as plain data', async () => {
    const s = await makeServer();
    const p = await s.player({ profile: x => { x.stats.highestFloor = 6; } });
    noteProgress(s.db, p.accountId, 'battleFinish', 10, { won: true }, veteran('x', 10), Date.now());
    const r = (await s.app.inject({ url: '/api/v1/chat?since=0', headers: p.h })).json();
    expect(r.msgs.at(-1).parts.map((x: { k: string }) => x.k)).toEqual(['plain', 'who', 'plain', 'boss', 'plain', 'floor', 'plain']);
    await s.app.close();
  });
});

describe('HTTP routes', () => {
  it('GET /profile, name once, avatar; a retry after success is refused', async () => {
    const s = await makeServer();
    const p = await s.player();
    const get = async () => (await s.app.inject({ url: '/api/v1/profile', headers: p.h })).json();
    const first = await get();
    expect(first).toMatchObject({ name: null, avatar: null, canRename: true, rules: { min: 3, max: 16 } });
    expect(first.owned.length).toBeGreaterThan(0);
    const post = (url: string, payload: unknown) => s.app.inject({ method: 'POST', url: `/api/v1/profile/${url}`, headers: p.h, payload: payload as object });
    expect((await post('name', { name: 'ab' })).statusCode).toBe(400);
    expect((await post('name', {})).statusCode).toBe(400);
    expect((await post('name', { name: 'Zxqwv' })).json()).toMatchObject({ ok: true, name: 'Zxqwv', canRename: false });
    const again = await post('name', { name: 'Another' });
    expect(again.statusCode).toBe(403);
    expect(again.json().message).toContain('ครั้งเดียว');
    expect((await post('avatar', { classId: first.owned[0] })).json()).toMatchObject({ ok: true, avatar: first.owned[0] });
    expect((await post('avatar', { classId: 'nope' })).statusCode).toBe(400);
    expect(await get()).toMatchObject({ name: 'Zxqwv', avatar: first.owned[0], canRename: false });
    // another player cannot take the name; no token, no profile
    const q = await s.player();
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/profile/name', headers: q.h, payload: { name: 'zXQWv' } })).statusCode).toBe(409);
    expect((await s.app.inject({ url: '/api/v1/profile' })).statusCode).toBe(401);
    // the stored game profile is untouched by any of it
    expect(JSON.stringify(p.server())).not.toContain('Zxqwv');
    await s.app.close();
  });
  it('the arena rename of the generated name is refused once a display name exists', async () => {
    const s = await makeServer();
    const p = await s.player({ profile: (x: import('../src/shared.js').Profile) => { x.stats.highestFloor = 20; } });
    await s.app.inject({ method: 'POST', url: '/api/v1/profile/name', headers: p.h, payload: { name: 'Zxqwv' } });
    const home = await p.cmd('arenaHome');
    expect(home.status).toBe(200);
    const row = s.db.prepare('SELECT name FROM arena_players WHERE account_id = ?').get(p.accountId) as { name: string } | undefined;
    expect(row?.name).toBe('Zxqwv'); // the arena row was created with the chosen name
    const r = await p.cmd('arenaRename');
    expect(JSON.stringify(r.body)).toContain('ตั้งชื่อผู้เล่นเองแล้ว');
    expect((s.db.prepare('SELECT name FROM arena_players WHERE account_id = ?').get(p.accountId) as { name: string }).name).toBe('Zxqwv');
    await s.app.close();
  });
});

describe('champion standards', () => {
  it('a champion who set a profile picture carries it into the tournament view', async () => {
    const { tourneyViewOf } = await import('../src/tourney.js');
    const w = world(); const a = w.join('a'); const b = w.join('b');
    const av = ownedClasses(w.db, a.account)[0];
    setAvatar(w.db, a.account, av);
    const champ = { tid: 'daily-1', tier: 'daily', n: 1, id: 'p:x', name: 'Mirelle', title: 't', house: { c1: '#000', c2: '#fff', crest: 'crown' }, power: 1, at: T0 };
    w.db.prepare('INSERT INTO tourney_champions (tid, tier, n, pub, account_id, name, title, data, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run('daily-1', 'daily', 1, 'p:x', a.account, 'Mirelle', 't', JSON.stringify(champ), T0);
    const v = tourneyViewOf(w.db, b.account, b.p, T0 + 1000);
    expect((v.champs[0] as { avatar?: string }).avatar).toBe(av);
    expect(v.champs[0].you).toBeUndefined();
  });
});
