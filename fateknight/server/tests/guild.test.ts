/**
 * ภาคี and ศึกชิงปราสาท online (src/guild.ts, rules in game/src/core/guildWar.ts) through the real command engine with a
 * controllable clock: founding (gold, floor, name filter, uniqueness), every command's permission matrix, requests,
 * the leave cooldown, leader succession, bans, and the war: sign-up -> lock (snapshots) -> bracket -> castle battle ->
 * castle changes hands -> stipend -> the next war, with the edge cases (no / one guild, byes, members gone after the
 * lock, the holder disbanded, a restart in the middle, settling twice, ties) and tampered requests.
 */
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { guildWarTick, warFight, warLock, warSettle, resetGuildCaches, checkName, checkTag, guildOnBan, adminGuildDisband, adminGuildRename } from '../src/guild.js';
import { ban } from '../src/adminOps.js';
import { titlesByPub } from '../src/tourney.js';
import { pubOf } from '../src/social.js';
import { runToEnd } from '../src/verify.js';
import { GW } from '../src/shared.js';
import type { BattleState, Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';

const MIN = 6e4, H = 36e5, DAY = 864e5;
type Ret = GW.GuildRet;
const WID = GW.focusWar(Date.UTC(2026, 11, 8, 5));
const M = GW.warMeta(WID);
const BASE: Record<string, Profile> = {};
const vet = (seed: string, floor: number) => structuredClone(BASE[`${seed}|${floor}`] ??= veteran(`srv-guild-${seed}`, floor));
const emblem = { s: 1, c1: 2, c2: 3 };

function world(start = M.openAt + H) {
  const db = openDb(':memory:');
  let now = start;
  let calls = 0;
  const verify = async (s: BattleState) => { calls++; return runToEnd(s); };
  const e: Engine = { db, now: () => now, verify };
  let keyN = 0;
  const join = (seed: string, floor = 20) => {
    const account = createAccount(db, now);
    insertProfile(db, account, vet(seed, floor), 'new', now);
    const cmd = async (name: string, args: Record<string, unknown> = {}) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: loadRow(db, account)!.rev, key: `k${++keyN}x` });
      return r.body as { ok: boolean; rev: number; ret: Ret; msg?: string; error?: string };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    const sheet = () => prof().formation.slice(0, 5);
    const seen = (t: number) => db.prepare('UPDATE accounts SET last_seen = ? WHERE id = ?').run(t, account);
    return { account, cmd, prof, sheet, seen, pub: () => pubOf(db, account) };
  };
  return { db, join, verify, get calls() { return calls; }, at: (t: number) => { now = t; }, get now() { return now; } };
}
type W = ReturnType<typeof world>;
type Pl = ReturnType<W['join']>;
/** a guild of n players (the first founds it, open join), each with a veteran save */
async function guild(w: W, tag: string, n: number, floor = 20): Promise<Pl[]> {
  const ps = Array.from({ length: n }, (_, i) => w.join(`${tag}${i % 3}`, floor));
  w.at(w.now + 1);
  const r = await ps[0].cmd('guildCreate', { name: `ภาคี ${tag}`, tag, emblem, open: true });
  expect(r.ret.msg ?? r.msg).toContain(tag);
  const gid = r.ret.view!.guild!.gid;
  for (const p of ps.slice(1)) { w.at(w.now + 1); expect((await p.cmd('guildJoin', { gid })).ok).toBe(true); }
  return ps;
}
const gidOf = async (p: Pl) => (await p.cmd('guildHome')).ret.view!.guild!.gid;
async function registerAll(ps: Pl[]) { for (const p of ps) expect((await p.cmd('warRegister', { sheet: p.sheet() })).ret.msg).toMatch(/ลงทะเบียน|เปลี่ยนทีม/); }

describe('guilds', () => {
  it('migration 9 adds its tables', () => {
    const w = world();
    const t = (w.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'guild%'").all() as { name: string }[]).map(r => r.name).sort();
    expect(t).toEqual(['guild_castle', 'guild_castle_hall', 'guild_chat', 'guild_cooldowns', 'guild_log', 'guild_members', 'guild_requests', 'guild_stipends',
      'guild_war_battles', 'guild_war_dues', 'guild_war_entries', 'guild_war_snaps', 'guild_wars', 'guilds']);
    expect(w.db.pragma('user_version', { simple: true })).toBeGreaterThanOrEqual(21);
  });

  it('names and tags: shape, the word filter, unique ignoring case', async () => {
    expect(checkName('ab').ok).toBe(false);
    expect(checkName('a'.repeat(17)).ok).toBe(false);
    expect(checkName('อัศวินทอง').ok).toBe(true);
    expect(checkName('Knights of Dawn').ok).toBe(true);
    expect(checkName('ภาคีเหี้ยม').ok).toBe(false); // a masked word inside
    expect(checkName('fuck squad').ok).toBe(false);
    expect(checkName('<b>bold</b>').ok).toBe(false);
    expect(checkName('🔥🔥🔥').ok).toBe(false);
    expect(checkName('www.scam.com').ok).toBe(false);
    expect(checkTag('ab')).toEqual({ ok: true, tag: 'AB' });
    expect(checkTag('A').ok).toBe(false);
    expect(checkTag('ABCDE').ok).toBe(false);
    expect(checkTag('12').ok).toBe(false);
    expect(checkTag('ก ข').ok).toBe(false);
    const w = world();
    const a = w.join('a'), b = w.join('b'), c = w.join('c');
    expect((await a.cmd('guildCreate', { name: 'Dawn Riders', tag: 'DAWN', emblem, open: false })).ok).toBe(true);
    expect((await b.cmd('guildCreate', { name: 'dawn  riders', tag: 'DR', emblem, open: false })).ret.msg).toBe('ชื่อภาคีนี้มีผู้ใช้แล้ว');
    expect((await b.cmd('guildCreate', { name: 'Dusk Riders', tag: 'dawn', emblem, open: false })).ret.msg).toBe('ตราย่อนี้มีผู้ใช้แล้ว');
    expect((await b.cmd('guildCreate', { name: 'Dusk Riders', tag: 'DUSK', emblem: { s: 99, c1: 0, c2: 0 }, open: false })).error).toBe('bad_args');
    expect((await b.cmd('guildCreate', { name: 'Dusk Riders', tag: 'DUSK', emblem, open: false })).ok).toBe(true);
    // one guild per account
    expect((await a.cmd('guildCreate', { name: 'Second', tag: 'SEC', emblem, open: false })).ret.msg).toBe('อยู่ในภาคีอยู่แล้ว');
    // a disbanded guild's name is free again
    await b.cmd('guildLeave');
    w.at(w.now + 25 * H);
    expect((await c.cmd('guildCreate', { name: 'Dusk Riders', tag: 'DUSK', emblem, open: false })).ok).toBe(true);
  });

  it('founding costs gold (in the ledger) and needs floor 10', async () => {
    const w = world();
    const low = w.join('low', 8), poor = w.join('poor', 20), ok = w.join('ok', 20);
    expect((await low.cmd('guildCreate', { name: 'Low Guild', tag: 'LOW', emblem, open: true })).ret.msg).toMatch(/ชั้น 10/);
    w.db.prepare('UPDATE profiles SET data = ? WHERE account_id = ?').run(JSON.stringify({ ...poor.prof(), res: { ...poor.prof().res, gold: GW.GUILD.createGold - 1 } }), poor.account);
    expect((await poor.cmd('guildCreate', { name: 'Poor Guild', tag: 'PR', emblem, open: true })).ret.msg).toMatch(/Gold ไม่พอ/);
    const g0 = ok.prof().res.gold;
    expect((await ok.cmd('guildCreate', { name: 'Rich Guild', tag: 'RICH', emblem, open: true })).ok).toBe(true);
    expect(g0 - ok.prof().res.gold).toBe(GW.GUILD.createGold);
    const row = w.db.prepare("SELECT res_before, res_after, note FROM ledger WHERE account_id = ? AND cmd = 'guildCreate' AND ok = 1").get(ok.account) as { res_before: string; res_after: string; note: string };
    expect(JSON.parse(row.res_before).res.gold - JSON.parse(row.res_after).res.gold).toBe(GW.GUILD.createGold);
    expect(row.note).toMatch(/guild create/);
    // a refused founding changes nothing (no gold, no row)
    expect((w.db.prepare('SELECT COUNT(*) n FROM guilds').get() as { n: number }).n).toBe(1);
  });

  it('permission matrix: leader / officer / member / outsider', async () => {
    const w = world();
    const [L, O, Mb, M2, M3] = await guild(w, 'PM', 5);
    const out = w.join('outsider');
    const gid = await gidOf(L);
    expect((await L.cmd('guildRole', { pub: O.pub(), role: 'officer' })).ok).toBe(true);
    // officers: at most 2
    expect((await L.cmd('guildRole', { pub: M3.pub(), role: 'officer' })).ok).toBe(true);
    expect((await L.cmd('guildRole', { pub: M2.pub(), role: 'officer' })).ret.msg).toMatch(/ไม่เกิน 2/);
    expect((await L.cmd('guildRole', { pub: M3.pub(), role: 'member' })).ok).toBe(true);
    // [command, args, who may]
    const cases: [string, () => Record<string, unknown>, ('L' | 'O' | 'M' | 'X')[]][] = [
      ['guildSettings', () => ({ notice: 'hello' }), ['L', 'O']],
      ['guildSettings', () => ({ open: false }), ['L']],
      ['guildSettings', () => ({ emblem: { s: 2, c1: 2, c2: 2 } }), ['L']],
      ['guildRole', () => ({ pub: M2.pub(), role: 'member' }), []], // already a member: refused for everyone
      ['guildTransfer', () => ({ pub: '' + 'p:none' }), []],
      ['guildKick', () => ({ pub: L.pub() }), []],
    ];
    const who = { L, O, M: Mb, X: out };
    for (const [cmd, args, may] of cases) for (const k of ['L', 'O', 'M', 'X'] as const) {
      const r = await who[k].cmd(cmd, args());
      expect(r.ok, `${cmd} ${JSON.stringify(args())} by ${k}`).toBe(may.includes(k));
    }
    // kicking: a member may not; an officer may kick a member but not an officer; the leader anyone
    expect((await Mb.cmd('guildKick', { pub: M2.pub() })).ok).toBe(false);
    expect((await O.cmd('guildKick', { pub: M2.pub() })).ok).toBe(true);
    expect((await L.cmd('guildRole', { pub: M3.pub(), role: 'officer' })).ok).toBe(true);
    expect((await O.cmd('guildKick', { pub: M3.pub() })).ok).toBe(false);
    expect((await L.cmd('guildKick', { pub: M3.pub() })).ok).toBe(true);
    // promote / demote / transfer / disband: leader only
    expect((await O.cmd('guildRole', { pub: Mb.pub(), role: 'officer' })).ok).toBe(false);
    expect((await O.cmd('guildTransfer', { pub: Mb.pub() })).ok).toBe(false);
    expect((await O.cmd('guildDisband', { confirm: 'ภาคี PM' })).ok).toBe(false);
    expect((await Mb.cmd('guildDisband', { confirm: 'ภาคี PM' })).ok).toBe(false);
    // requests: officers and the leader answer; members cannot
    await L.cmd('guildSettings', { open: false });
    const app = w.join('applicant');
    expect((await app.cmd('guildJoin', { gid })).ret.msg).toMatch(/ส่งคำขอ/);
    expect((await Mb.cmd('guildAnswer', { pub: app.pub(), accept: true })).ok).toBe(false);
    expect((await out.cmd('guildAnswer', { pub: app.pub(), accept: true })).ok).toBe(false);
    expect((await O.cmd('guildAnswer', { pub: app.pub(), accept: true })).ok).toBe(true);
    expect((await app.cmd('guildHome')).ret.view!.guild!.role).toBe('member');
    // transfer: the old leader becomes an officer (a free officer place)
    expect((await L.cmd('guildTransfer', { pub: Mb.pub() })).ok).toBe(true);
    const v = (await L.cmd('guildHome')).ret.view!.guild!;
    expect(v.role).toBe('officer');
    expect(v.roster.find(x => x.role === 'leader')!.pub).toBe(Mb.pub());
    // the leader cannot just leave a guild with members
    expect((await Mb.cmd('guildLeave')).ret.msg).toMatch(/โอนตำแหน่ง/);
    // disband with members needs the name typed
    expect((await Mb.cmd('guildDisband', { confirm: 'wrong' })).ok).toBe(false);
    expect((await Mb.cmd('guildDisband', { confirm: 'ภาคี pm' })).ok).toBe(true);
    expect((await L.cmd('guildHome')).ret.view!.guild).toBeUndefined();
  }, 60_000);

  it('requests: limits; the cap of 20; open join; cancel; reject', async () => {
    const w = world();
    const gs: number[] = [];
    for (const t of ['RA', 'RB', 'RC', 'RD']) { const f = w.join(t); gs.push((await f.cmd('guildCreate', { name: `Guild ${t}`, tag: t, emblem, open: false })).ret.view!.guild!.gid); }
    const x = w.join('x');
    for (const g of gs.slice(0, 3)) expect((await x.cmd('guildJoin', { gid: g })).ok).toBe(true);
    expect((await x.cmd('guildJoin', { gid: gs[3] })).ret.msg).toMatch(/ไม่เกิน 3/);
    expect((await x.cmd('guildJoin', { gid: gs[0] })).ret.msg).toMatch(/ส่งคำขอไปแล้ว/);
    expect((await x.cmd('guildCancel', { gid: gs[0] })).ok).toBe(true);
    expect((await x.cmd('guildHome')).ret.view!.asked.sort()).toEqual(gs.slice(1, 3).sort());
    // the cap: an open guild of 20 takes nobody else
    const big = await guild(w, 'BIG', GW.GUILD.maxMembers);
    expect(big.length).toBe(20);
    expect((await w.join('late').cmd('guildJoin', { gid: await gidOf(big[0]) })).ret.msg).toMatch(/เต็ม/);
  }, 120_000);

  it('leaving: a 24 h cooldown before joining (or founding) again; a kick too', async () => {
    const w = world();
    const [L, A] = await guild(w, 'CD', 2);
    const other = await guild(w, 'OT', 1);
    const og = await gidOf(other[0]);
    expect((await A.cmd('guildLeave')).ok).toBe(true);
    expect((await A.cmd('guildJoin', { gid: og })).ret.msg).toMatch(/เพิ่งออกจากภาคี/);
    expect((await A.cmd('guildCreate', { name: 'New Start', tag: 'NEW', emblem, open: true })).ret.msg).toMatch(/เพิ่งออกจากภาคี/);
    w.at(w.now + 24 * H + MIN);
    expect((await A.cmd('guildJoin', { gid: og })).ok).toBe(true);
    expect((await other[0].cmd('guildKick', { pub: A.pub() })).ok).toBe(true);
    expect((await A.cmd('guildJoin', { gid: await gidOf(L) })).ret.msg).toMatch(/เพิ่งออกจากภาคี/);
  }, 60_000);

  it('a leader unseen 14 days hands over to the most senior active officer, else member', async () => {
    const w = world();
    const [L, A, B, C] = await guild(w, 'SU', 4);
    await L.cmd('guildRole', { pub: C.pub(), role: 'officer' });
    const t = w.now + 15 * DAY;
    w.at(t);
    for (const p of [A, B, C]) p.seen(t);
    L.seen(t - 15 * DAY);
    const v = (await A.cmd('guildHome')).ret.view!.guild!;
    expect(v.roster.find(x => x.role === 'leader')!.pub).toBe(C.pub()); // the officer, though A joined earlier
    expect(v.roster.find(x => x.pub === L.pub())!.role).toBe('member');
    // no active officer: the most senior active member
    C.seen(t - 20 * DAY);
    w.at(t + 15 * DAY);
    for (const p of [A, B]) p.seen(t + 15 * DAY);
    const v2 = (await B.cmd('guildHome')).ret.view!.guild!;
    expect(v2.roster.find(x => x.role === 'leader')!.pub).toBe(A.pub());
  }, 60_000);

  it('a ban takes the account out of its guild sensibly; admin rename / disband', async () => {
    const w = world();
    const [L, A, B] = await guild(w, 'BN', 3);
    const gid = await gidOf(L);
    await L.cmd('guildRole', { pub: B.pub(), role: 'officer' });
    const r = ban(w.db, L.account, 'test', { now: w.now });
    expect(r.leftGuild).toBe(gid);
    const v = (await A.cmd('guildHome')).ret.view!.guild!;
    expect(v.roster.length).toBe(2);
    expect(v.roster.find(x => x.role === 'leader')!.pub).toBe(B.pub());
    // a lone member banned: the guild is gone
    const [solo] = await guild(w, 'SOLO', 1);
    const sg = await gidOf(solo);
    guildOnBan(w.db, solo.account, w.now);
    expect((w.db.prepare('SELECT disbanded_at FROM guilds WHERE id = ?').get(sg) as { disbanded_at: number | null }).disbanded_at).not.toBeNull();
    expect(adminGuildRename(w.db, gid, 'Renamed Guild', 'RNM').tag).toBe('RNM');
    expect(() => adminGuildRename(w.db, gid, 'เหี้ยมาก')).toThrow();
    expect(adminGuildDisband(w.db, gid, 'abuse').members).toBe(2);
    expect((await A.cmd('guildHome')).ret.view!.guild).toBeUndefined();
    expect((w.db.prepare("SELECT COUNT(*) n FROM ledger WHERE cmd LIKE 'admin:guild%'").get() as { n: number }).n).toBe(2);
  }, 60_000);

  it('guild chat: members only, filtered, rate limited', async () => {
    const { postGuildChat } = await import('../src/guild.js');
    const w = world();
    const [L, A] = await guild(w, 'CH', 2);
    const out = w.join('out');
    expect(postGuildChat(w.db, out.account, 'hi', undefined, w.now).ok).toBe(false);
    const r = postGuildChat(w.db, L.account, 'สวัสดี fuck <b>x</b> www.evil.com', undefined, w.now);
    expect(r.ok && r.msg.text).toBe('สวัสดี ＊＊＊＊ x [ลิงก์]');
    expect(postGuildChat(w.db, L.account, 'again', undefined, w.now + 1000).ok).toBe(false);
    expect(postGuildChat(w.db, A.account, 'hello', 'cid-123456', w.now).ok).toBe(true);
    expect(postGuildChat(w.db, A.account, 'hello', 'cid-123456', w.now + 10).ok).toBe(true); // a retry: stored once
    expect((w.db.prepare('SELECT COUNT(*) n FROM guild_chat').get() as { n: number }).n).toBe(2);
  });
});

describe('the castle war', () => {
  it('full cycle with a fake clock: sign-up, lock, bracket, castle taken, stipend, then the holder defends in the next war', async () => {
    const w = world();
    const g1 = await guild(w, 'AAA', 3, 30), g2 = await guild(w, 'BBB', 3, 20), g3 = await guild(w, 'CCC', 4, 25), g4 = await guild(w, 'DDD', 2, 20);
    const all = [...g1, ...g2, ...g3, ...g4];
    // before sign-up opens
    w.at(M.openAt - MIN);
    expect((await g1[0].cmd('warRegister', { sheet: g1[0].sheet() })).ret.msg).toMatch(/ยังไม่เปิด/);
    w.at(M.openAt + MIN);
    for (const p of all) expect((await p.cmd('warRegister', { sheet: p.sheet() })).ok).toBe(true);
    // re-registering replaces (no new row); an outsider cannot register
    expect((await g1[0].cmd('warRegister', { sheet: g1[0].sheet() })).ret.msg).toMatch(/เปลี่ยนทีม/);
    expect((await w.join('nobody').cmd('warRegister', { sheet: g1[0].sheet() })).ret.msg).toMatch(/ต้องอยู่ในภาคี/);
    let v = (await g1[0].cmd('guildHome')).ret.view!;
    expect(v.war.state).toBe('open');
    expect(v.war.qualified).toBe(3); // DDD has 2 teams: not enough
    expect(v.war.myTeams!.length).toBe(3);
    // after registering, a knight injured before the lock drops that team at the lock
    const k0 = g3[3].sheet()[0]!;
    w.db.prepare('UPDATE profiles SET data = ? WHERE account_id = ?').run(JSON.stringify({ ...g3[3].prof(), roster: g3[3].prof().roster.map(k => (k.uuid === k0 ? { ...k, life: 'injured' } : k)) }), g3[3].account);
    // the lock
    w.at(M.lockAt - MIN);
    expect(warLock(w.db, WID, w.now)).toBe(false);
    w.at(M.lockAt + MIN);
    expect((await g1[1].cmd('warRegister', { sheet: g1[1].sheet() })).ret.msg).toBe('ปิดลงทะเบียนแล้ว');
    const t1 = await guildWarTick(w.db, w.now, w.verify);
    expect(t1.locked).toContain(WID);
    expect(t1.fought).toBe(0); // nothing is fought before the start
    expect((w.db.prepare('SELECT dropped FROM guild_war_entries WHERE account_id = ?').get(g3[3].account) as { dropped: string }).dropped).toMatch(/บาดเจ็บ/);
    v = (await g1[0].cmd('guildHome')).ret.view!;
    const d = v.war.draw!;
    expect(d.size).toBe(4);
    expect(d.slots.filter(x => x === null).length).toBe(1); // 3 guilds: one bye, to the top seed
    expect(d.guilds.length).toBe(3);
    expect(d.holder).toBeUndefined();
    expect(d.battles.every(b => b.w === undefined)).toBe(true);
    // the start: everything decided, nothing shown before the clock
    w.at(M.startAt + MIN);
    const t2 = await guildWarTick(w.db, w.now, w.verify);
    expect(t2.fought).toBe(2); // the semi-final (one bye) and the final
    // someone who joins a guild after registration closed gets nothing from this war
    const late = w.join('latecomer');
    const g1id = (w.db.prepare('SELECT guild_id FROM guild_members WHERE account_id = ?').get(g1[0].account) as { guild_id: number }).guild_id;
    w.db.prepare("INSERT INTO guild_members (account_id, guild_id, role, joined_at, power) VALUES (?, ?, 'member', ?, 0)").run(late.account, g1id, w.now);
    expect(t2.settled).toEqual([]);
    expect((await g1[0].cmd('warReplay', { wid: WID, r: 0, i: 0 })).ret.msg ?? '').toMatch(/ยังดู|ไม่พบ/);
    // the end: the castle goes to the bracket winner
    const c0 = [g1, g2, g3].map(g => g[0].prof().res.arenaCoin ?? 0);
    w.at(M.endAt + MIN);
    const t3 = await guildWarTick(w.db, w.now, w.verify);
    expect(t3.settled).toEqual([WID]);
    expect((await guildWarTick(w.db, w.now, w.verify)).settled).toEqual([]); // settled once
    const dueOf = (acc: string) => w.db.prepare('SELECT 1 FROM guild_war_dues WHERE wid = ? AND account_id = ?').get(WID, acc);
    expect(dueOf(g1[0].account)).toBeDefined();
    expect(dueOf(late.account)).toBeUndefined();
    v = (await g1[0].cmd('guildHome')).ret.view!;
    expect(v.paid!.length).toBeGreaterThanOrEqual(1);
    const fin = v.last ?? v.war;
    expect(fin.state).toBe('finished');
    expect(fin.draw!.battles.every(b => b.w !== undefined)).toBe(true);
    const winner = v.castle;
    expect(winner.gid).toBeDefined();
    expect(winner.how).toBe('taken');
    expect(v.hall[0].gid).toBe(winner.gid);
    const sys = (w.db.prepare("SELECT text FROM chat_messages WHERE kind = 'system' ORDER BY id DESC").get() as { text: string }).text;
    expect(sys).toContain(winner.name!);
    // every battle can be replayed by anyone, and re-running it gives the stored result
    for (const b of fin.draw!.battles) {
      const m = (await g4[0].cmd('warReplay', { wid: WID, r: b.r, i: b.i })).ret.match!;
      const s = runToEnd(GW.warMatchState(m)) as never;
      expect(GW.gwWinnerOf(s)).toBe(b.w);
    }
    // dues: a member of each guild that fought is paid once; DDD (did not fight) nothing; injuries applied once
    for (const [gi, g] of [g1, g2, g3].entries()) {
      const p = g[0];
      await p.cmd('guildHome');
      const got = (p.prof().res.arenaCoin ?? 0) - c0[gi];
      expect(got).toBeGreaterThanOrEqual(GW.WAR.reward.part);
      const again = (await p.cmd('guildHome')).ret.view!;
      expect(again.paid).toBeUndefined();
    }
    const coinD = g4[0].prof().res.arenaCoin ?? 0;
    expect((await g4[0].cmd('guildHome')).ret.view!.paid).toBeUndefined();
    expect(g4[0].prof().res.arenaCoin ?? 0).toBe(coinD);
    // nobody died: every knight still in the roster, the fallen injured
    for (const p of all) expect(p.prof().roster.every(k => k.life === 'healthy' || k.life === 'injured')).toBe(true);
    // the holder's members wear the title; the stipend once per day
    let holderG: Pl[] | undefined;
    for (const g of [g1, g2, g3]) if ((await g[0].cmd('guildHome')).ret.view!.guild!.holds) holderG = g;
    expect(holderG).toBeDefined();
    const titles = titlesByPub(w.db);
    expect(titles.get(holderG![1].pub())).toContain(GW.WAR.title);
    await holderG![1].cmd('guildHome'); // war dues and today's stipend
    w.at(M.endAt + DAY);
    const s0 = holderG![1].prof().res.arenaCoin ?? 0;
    const sv = (await holderG![1].cmd('guildHome')).ret.view!;
    expect(sv.paid!.some(x => /เบี้ยเลี้ยง/.test(x.why))).toBe(true);
    expect((holderG![1].prof().res.arenaCoin ?? 0) - s0).toBe(GW.WAR.reward.stipend.coin);
    expect((await holderG![1].cmd('guildHome')).ret.view!.paid).toBeUndefined();
    // the next war: the holder defends against the bracket winner
    const W2 = WID + 1, M2 = GW.warMeta(W2);
    w.at(M2.openAt + MIN);
    for (const p of all) {
      // heal so everyone can register again
      w.db.prepare('UPDATE profiles SET data = ? WHERE account_id = ?').run(JSON.stringify({ ...p.prof(), roster: p.prof().roster.map(k => ({ ...k, life: 'healthy' })) }), p.account);
      expect((await p.cmd('warRegister', { sheet: p.sheet() })).ok).toBe(true);
    }
    w.at(M2.lockAt + MIN); await guildWarTick(w.db, w.now, w.verify);
    w.at(M2.startAt + MIN); await guildWarTick(w.db, w.now, w.verify);
    w.at(M2.endAt + MIN); expect((await guildWarTick(w.db, w.now, w.verify)).settled).toEqual([W2]);
    const v2 = (await g1[0].cmd('guildHome')).ret.view!;
    const card = v2.last!;
    expect(card.wid).toBe(W2);
    expect(card.draw!.holder).toBeDefined();
    const cb = card.draw!.battles.find(b => b.castle)!;
    expect(cb).toBeDefined();
    expect(card.draw!.guilds[cb.b].gid).toBe(winner.gid); // the holder is side B of the castle battle
    expect(v2.castle.how).toBe(cb.w === 1 ? 'held' : 'taken');
    expect(v2.castle.gid).toBe(card.draw!.guilds[cb.w === 1 ? cb.b : cb.a].gid);
    expect(v2.hall.length).toBe(2);
  }, 300_000);

  it('no guild: nothing happens; one guild: takes an empty castle without a fight; holder alone keeps it', async () => {
    const w = world();
    // nobody
    w.at(M.endAt + MIN);
    await guildWarTick(w.db, w.now, w.verify);
    expect((w.db.prepare('SELECT * FROM guild_castle').get())).toBeUndefined();
    // one guild in the next war
    const W2 = WID + 1, M2 = GW.warMeta(W2);
    w.at(M2.openAt + MIN);
    const g = await guild(w, 'ONE', 3);
    await registerAll(g);
    for (const t of [M2.lockAt + MIN, M2.startAt + MIN, M2.endAt + MIN]) { w.at(t); await guildWarTick(w.db, w.now, w.verify); }
    expect(w.calls).toBe(0); // no battle at all
    const v = (await g[0].cmd('guildHome')).ret.view!;
    expect(v.castle.how).toBe('walkover');
    expect(v.castle.gid).toBe(v.guild!.gid);
    // not fought: no war reward (the stipend only)
    expect((v.paid ?? []).every(x => /เบี้ยเลี้ยง/.test(x.why))).toBe(true);
    // the next war: only the holder signs up: it keeps the castle, no fight
    const W3 = W2 + 1, M3 = GW.warMeta(W3);
    w.at(M3.openAt + MIN);
    await registerAll(g);
    for (const t of [M3.lockAt + MIN, M3.startAt + MIN, M3.endAt + MIN]) { w.at(t); await guildWarTick(w.db, w.now, w.verify); }
    expect(w.calls).toBe(0);
    expect((await g[0].cmd('guildHome')).ret.view!.castle.how).toBe('kept');
  }, 120_000);

  it('a single challenger against a defending holder: one battle; byes with 5 guilds; a holder that does not field 3 teams loses the castle to the bracket winner', async () => {
    const w = world();
    const h = await guild(w, 'HLD', 3);
    const hgid = await gidOf(h[0]);
    w.db.prepare("INSERT INTO guild_castle (id, guild_id, wid, since, how) VALUES (1, ?, ?, ?, 'taken')").run(hgid, WID - 1, w.now);
    const c = await guild(w, 'CHL', 3);
    w.at(M.openAt + MIN);
    await registerAll(h); await registerAll(c);
    for (const t of [M.lockAt + MIN, M.startAt + MIN, M.endAt + MIN]) { w.at(t); await guildWarTick(w.db, w.now, w.verify); }
    expect(w.calls).toBe(1);
    const v = (await h[0].cmd('guildHome')).ret.view!;
    const fin = v.last ?? v.war;
    expect(fin.draw!.battles.length).toBe(1);
    expect(fin.draw!.battles[0].castle).toBe(true);
    // 5 challengers, the holder (whoever won above) not registered: bracket of 8 (3 byes), bracket winner takes the castle
    const W2 = WID + 1, M2 = GW.warMeta(W2);
    const holder1 = v.castle.gid!;
    const gs = [holder1 === hgid ? c : h];
    for (const t of ['E1', 'E2', 'E3', 'E4']) gs.push(await guild(w, t, 3));
    w.at(M2.openAt + MIN);
    for (const g of gs) {
      for (const p of g) w.db.prepare('UPDATE profiles SET data = ? WHERE account_id = ?').run(JSON.stringify({ ...p.prof(), roster: p.prof().roster.map(k => ({ ...k, life: 'healthy' })) }), p.account);
      await registerAll(g);
    }
    const before = w.calls;
    for (const t of [M2.lockAt + MIN, M2.startAt + MIN, M2.endAt + MIN]) { w.at(t); await guildWarTick(w.db, w.now, w.verify); }
    expect(w.calls - before).toBe(4); // 5 guilds in a bracket of 8: 1 + 2 + 1 battles
    const v2 = (await gs[1][0].cmd('guildHome')).ret.view!;
    const d = v2.last!.draw!;
    expect(d.size).toBe(8);
    expect(d.slots.filter(x => x === null).length).toBe(3);
    // the byes went to seeds 1-3 (the strongest)
    const order = GW.seedOrder(8);
    d.slots.forEach((g, pos) => { if (g === null) expect(order[pos]).toBeGreaterThan(5); });
    expect(d.holder).toBeUndefined();
    expect(v2.castle.how).toBe('taken');
    expect(v2.castle.gid).not.toBe(holder1);
  }, 300_000);

  it('after the lock: a member kicked still fights (snapshot) but is not paid; the holder disbanded leaves the castle vacant', async () => {
    const w = world();
    const a = await guild(w, 'KA', 4), b = await guild(w, 'KB', 3);
    w.at(M.openAt + MIN);
    await registerAll(a); await registerAll(b);
    w.at(M.lockAt + MIN); await guildWarTick(w.db, w.now, w.verify);
    // a's last member is kicked after the lock: the team stays in the draw
    expect((await a[0].cmd('guildKick', { pub: a[3].pub() })).ok).toBe(true);
    const draw = JSON.parse((w.db.prepare('SELECT draw FROM guild_wars WHERE wid = ?').get(WID) as { draw: string }).draw) as { guilds: { gid: number; teams: { acc: string }[] }[] };
    expect(draw.guilds.flatMap(g => g.teams.map(t => t.acc))).toContain(a[3].account);
    w.at(M.startAt + MIN); await guildWarTick(w.db, w.now, w.verify);
    w.at(M.endAt + MIN); await guildWarTick(w.db, w.now, w.verify);
    const dues = w.db.prepare('SELECT * FROM guild_war_dues WHERE account_id = ?').get(a[3].account) as { fought: number; injured: string } | undefined;
    expect(dues?.fought ?? 0).toBe(0); // only injuries (if its knights fell), never the reward
    const hv = (await a[0].cmd('guildHome')).ret.view!;
    const holder = hv.castle.gid === hv.guild!.gid ? a : b;
    // the holder disbands: the castle is vacant, the banner says so, the title is gone
    const L = holder[0];
    const name = (await L.cmd('guildHome')).ret.view!.guild!.name;
    expect((await L.cmd('guildDisband', { confirm: name })).ok).toBe(true);
    const v = (await b[1].cmd('guildHome')).ret.view!;
    expect(v.castle.gid).toBeUndefined();
    expect(v.castle.how).toBe('vacant');
    expect([...titlesByPub(w.db).values()].flat()).not.toContain(GW.WAR.title);
  }, 200_000);

  it('a restart in the middle of the fight continues to the same result; settling is idempotent', async () => {
    const mk = async () => {
      const w = world();
      const gs = [await guild(w, 'R1', 3), await guild(w, 'R2', 3), await guild(w, 'R3', 3), await guild(w, 'R4', 3)];
      w.at(M.openAt + MIN);
      for (const g of gs) await registerAll(g);
      w.at(M.lockAt + MIN); await guildWarTick(w.db, w.now, w.verify);
      w.at(M.startAt + MIN);
      return w;
    };
    const a = await mk();
    await guildWarTick(a.db, a.now, a.verify);
    const ref = (a.db.prepare('SELECT r, i, data FROM guild_war_battles ORDER BY r, i').all() as { data: string }[]).map(r => r.data);
    // B: the "server" dies after one battle (the verify call throws), then comes back with a fresh cache
    const b = await mk();
    let n = 0;
    const dying = async (s: BattleState) => { if (++n > 1) throw new Error('restart'); return runToEnd(s); };
    await expect(warFight(b.db, WID, b.now, dying)).rejects.toThrow('restart');
    expect((b.db.prepare('SELECT COUNT(*) n FROM guild_war_battles').get() as { n: number }).n).toBe(1);
    resetGuildCaches(b.db);
    await guildWarTick(b.db, b.now, b.verify);
    const got = (b.db.prepare('SELECT r, i, data FROM guild_war_battles ORDER BY r, i').all() as { data: string }[]).map(r => r.data);
    expect(got).toEqual(ref);
    b.at(M.endAt + MIN);
    expect(warSettle(b.db, WID, b.now)).toBe(true);
    expect(warSettle(b.db, WID, b.now + MIN)).toBe(false);
    const dues = (b.db.prepare('SELECT COUNT(*) n FROM guild_war_dues').get() as { n: number }).n;
    expect((await guildWarTick(b.db, b.now + 2 * MIN, b.verify)).settled).toEqual([]);
    expect((b.db.prepare('SELECT COUNT(*) n FROM guild_war_dues').get() as { n: number }).n).toBe(dues);
    const w = (b.db.prepare('SELECT SUM(war_w) w, SUM(war_l) l FROM guilds').get() as { w: number; l: number });
    expect(w.w).toBe(3); expect(w.l).toBe(3); // 3 battles, counted once
  }, 300_000);

  it('tampered requests: no result is ever taken from a client; unrevealed battles stay hidden; bad args refused', async () => {
    const w = world();
    const g = await guild(w, 'TMP', 3);
    w.at(M.openAt + MIN);
    // a sheet with someone else's knights / an injured knight / four knights
    const other = w.join('zz');
    expect((await g[0].cmd('warRegister', { sheet: ['nope1', 'nope2', 'nope3', 'nope4', 'nope5'] })).ok).toBe(false);
    expect((await g[0].cmd('warRegister', { sheet: [...g[0].sheet().slice(0, 4), null] })).ret.msg).toMatch(/ครบ 5/);
    void other;
    // unknown fields (a result, a winner) are refused before anything runs
    expect((await g[0].cmd('warRegister', { sheet: g[0].sheet(), won: true })).error).toBe('bad_args');
    expect((await g[0].cmd('guildHome', { paid: 9999 })).error).toBe('bad_args');
    expect((await g[0].cmd('warReplay', { wid: WID, r: 0, i: 0 })).ok).toBe(false);
    expect((await g[0].cmd('guildKick', { pub: '__proto__' })).error).toBe('bad_args');
    // there is no command that reports a guild battle's outcome
    expect((await g[0].cmd('warFinish', { w: 0 })).error).toBe('unknown_command');
  });
});
