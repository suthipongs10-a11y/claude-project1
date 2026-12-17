/**
 * ห้องประลอง (duel rooms). The rules and numbers are the game's own (game/src/core/duelRoom.ts); this file keeps the
 * rooms, holds the stakes and runs the fights.
 *
 *  - duel_rooms / duel_room_seats (db.ts migration 25): a room is open until its last seat is taken (or its owner
 *    closes it, or it is ROOM.ttlHours old). Every seat keeps the player's team as a frozen snapshot (arena_snaps).
 *  - the moment the last seat is taken the server draws the seed from its own randomness and runs every fight right
 *    there, inside the joining command's transaction. Nobody can know the seed before the room is full, so nobody
 *    can try the fight first; nothing a client says about a result is ever read.
 *  - a stake is Gold taken out of the profile into an escrow hold (escrow.ts) when the player sits down. When the
 *    room ends, the player whose command ended it is paid into the profile the engine is about to save; everybody
 *    else is paid by mail. A cancelled / expired room gives every stake back the same way.
 *  - winning Gold from another player is player-to-player value like a market sale, so the same guards apply
 *    (guard.ts): the new-account gate, the same-network refusal, at most GUARD.daily.pairTrades meetings of one
 *    pair a day, and the daily Gold-from-players ceiling. Gold a winner may no longer receive at the end goes to
 *    a sink (the loser has lost it either way).
 *  - no arena rating moves and nobody is hurt.
 *
 * Who may play how often: ROOM.perDay. A "supporter" is an account with at least one granted shop order.
 */
import { randomBytes } from 'node:crypto';
import type { CmdCtx, CmdDef, Outcome } from './commands.js';
import type { DB } from './db.js';
import { getSnap, putSnap } from './arena.js';
import { gold, toSink } from './econ.js';
import { credit, insertHold, takeAssets } from './escrow.js';
import { gateRefusal, goldIn24h, GUARD, pair24h, recordFlow, sameIp } from './guard.js';
import { sendMail } from './mail.js';
import { closeHold } from './market.js';
import { arr, bool, freeText, id, int, none, nullable, obj, oneOf } from './schema.js';
import { A, DR, GA } from './shared.js';
import type { Profile, RoomCard, RoomDone, RoomFightResult, RoomRet, RoomView, Sheet } from './shared.js';
import { nameOf } from './social.js';
import { runToEnd } from './verify.js';

const { ROOM } = DR;
type Side = 'a' | 'b';

interface RoomRow {
  id: number; code: string; public: number; size: number; cap: number; stake: number; owner: string;
  status: 'open' | 'done' | 'cancelled' | 'expired'; seed: string | null; created_at: number; expires_at: number; closed_at: number | null; result: string | null;
}
interface SeatRow { room_id: number; side: Side; seat: number; account_id: string; name: string; snap_hash: string; power: number; ip_hash: string | null; hold_id: string | null; joined_at: number }
interface Stored { winner: Side | 'draw'; fights: RoomFightResult[]; gold: Record<string, number> }

const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } satisfies RoomRet });
const yes = (r: RoomRet, note?: string): Outcome => ({ ok: true, ret: r, ...(note ? { note } : {}) });
const fmt = (n: number) => n.toLocaleString('en-US');
const sizeTh = (n: number) => `${n}v${n}`;

const unlocked = (p: Profile) => p.stats.highestFloor >= ROOM.unlockFloor;
/** an account that has supported the server: any granted shop order */
export const isSupporter = (db: DB, account: string) => !!db.prepare("SELECT 1 FROM shop_orders WHERE account_id = ? AND status = 'granted' LIMIT 1").get(account);
const limitOf = (db: DB, account: string) => (isSupporter(db, account) ? ROOM.perDay.supporter : ROOM.perDay.free);
const openSeats = (db: DB, account: string) =>
  (db.prepare("SELECT COUNT(*) AS n FROM duel_room_seats s JOIN duel_rooms r ON r.id = s.room_id WHERE s.account_id = ? AND r.status = 'open'").get(account) as { n: number }).n;
const foughtToday = (db: DB, account: string, now: number) =>
  (db.prepare('SELECT n FROM duel_room_uses WHERE account_id = ? AND day = ?').pluck().get(account, A.arenaDay(now)) as number | undefined) ?? 0;

const seatsOf = (db: DB, room: number) => db.prepare('SELECT * FROM duel_room_seats WHERE room_id = ? ORDER BY side, seat').all(room) as SeatRow[];
const roomById = (db: DB, rid: number) => db.prepare('SELECT * FROM duel_rooms WHERE id = ?').get(rid) as RoomRow | undefined;

function newCode(db: DB): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    const b = randomBytes(ROOM.codeLen);
    let c = '';
    for (let i = 0; i < ROOM.codeLen; i++) c += abc[b[i] % abc.length];
    if (!db.prepare('SELECT 1 FROM duel_rooms WHERE code = ?').get(c)) return c;
  }
}

// ------------------------------------------------------------------ views
const seatView = (s: SeatRow, viewer: string) => ({ name: s.name, power: s.power, ...(s.account_id === viewer ? { me: true } : {}) });
function cardOf(db: DB, r: RoomRow, viewer: string): RoomCard {
  const seats = seatsOf(db, r.id);
  const line = (side: Side) => Array.from({ length: r.size }, (_, i) => { const s = seats.find(x => x.side === side && x.seat === i); return s ? seatView(s, viewer) : null; });
  const me = seats.find(s => s.account_id === viewer);
  return {
    id: r.id, size: r.size, cap: r.cap, stake: r.stake, open: !!r.public, owner: seats.find(s => s.account_id === r.owner)?.name ?? '?',
    a: line('a'), b: line('b'), expiresAt: r.expires_at,
    ...(me ? { code: r.code, mySide: me.side, ...(r.owner === viewer ? { mine: true } : {}) } : {}),
  };
}
function doneOf(db: DB, r: RoomRow, viewer: string): RoomDone | undefined {
  const seats = seatsOf(db, r.id), me = seats.find(s => s.account_id === viewer);
  if (!me || !r.result) return undefined;
  const st = JSON.parse(r.result) as Stored;
  return {
    id: r.id, size: r.size, cap: r.cap, stake: r.stake, mySide: me.side,
    a: seats.filter(s => s.side === 'a').map(s => seatView(s, viewer)), b: seats.filter(s => s.side === 'b').map(s => seatView(s, viewer)),
    winner: st.winner, fights: st.fights, gold: st.gold[viewer] ?? 0, closedAt: r.closed_at ?? 0,
  };
}
function viewOf(db: DB, p: Profile, account: string, now: number): RoomView {
  const sup = isSupporter(db, account);
  const mine = db.prepare("SELECT r.* FROM duel_rooms r JOIN duel_room_seats s ON s.room_id = r.id WHERE s.account_id = ? AND r.status = 'open' ORDER BY r.id DESC").all(account) as RoomRow[];
  const open = db.prepare(`SELECT * FROM duel_rooms WHERE status = 'open' AND public = 1 AND id NOT IN (SELECT room_id FROM duel_room_seats WHERE account_id = ?)
    ORDER BY id DESC LIMIT ?`).all(account, ROOM.listMax) as RoomRow[];
  const done = db.prepare("SELECT r.* FROM duel_rooms r JOIN duel_room_seats s ON s.room_id = r.id WHERE s.account_id = ? AND r.status = 'done' ORDER BY r.closed_at DESC, r.id DESC LIMIT ?")
    .all(account, ROOM.logKeep) as RoomRow[];
  let stakeBlock: string | null = null;
  if (unlocked(p)) stakeBlock = gateRefusalDry(db, account, p.stats.highestFloor, now);
  return {
    unlocked: unlocked(p), supporter: sup,
    used: foughtToday(db, account, now) + mine.length, limit: sup ? ROOM.perDay.supporter : ROOM.perDay.free, dayEndsAt: A.dayStart(A.arenaDay(now) + 1),
    goldIn: goldIn24h(db, account, now), goldCap: GUARD.daily.goldIn, stakeBlock,
    open: open.map(r => cardOf(db, r, account)), mine: mine.map(r => cardOf(db, r, account)),
    done: done.map(r => doneOf(db, r, account)).filter((d): d is RoomDone => !!d),
  };
}
/** the gate's refusal for a staked room, in the room's own words (gateRefusal remembers a pass; that is fine on a read too) */
function gateRefusalDry(db: DB, account: string, floor: number, now: number): string | null {
  const why = gateRefusal(db, account, floor, now);
  return why ? why.replace('ยังใช้ตลาด/กระดานรับจ้างไม่ได้', 'ยังวางเดิมพันไม่ได้') : null;
}
const done = (x: CmdCtx, p: Profile, r: RoomRet, note?: string): Outcome => yes({ ...r, view: viewOf(x.db, p, x.account, x.now) }, note);

// ------------------------------------------------------------------ money
/** pay `n` Gold to an account: the acting player into the profile being saved, anybody else by mail */
function pay(x: Pick<CmdCtx, 'db' | 'now'>, actor: { account: string; p: Profile } | undefined, to: string, n: number, title: string, body: string, ref: string) {
  if (actor && actor.account === to) { if (n > 0) credit(actor.p, gold(n)); return; }
  sendMail(x.db, to, { kind: 'room', title, body, assets: n > 0 ? gold(n) : undefined, ref }, x.now);
}
/** give every stake of a room back (closed before it filled) */
function refundAll(x: Pick<CmdCtx, 'db' | 'now'>, actor: { account: string; p: Profile } | undefined, r: RoomRow, seats: SeatRow[], why: string) {
  for (const s of seats) {
    if (s.hold_id) closeHold(x.db, s.hold_id, 'released', null, x.now);
    if (r.stake > 0 || s.account_id !== actor?.account)
      pay(x, actor, s.account_id, r.stake, `ห้องประลอง #${r.id} ปิดแล้ว`, r.stake > 0 ? `${why} — คืนเดิมพัน ${fmt(r.stake)} Gold` : why, `room:${r.id}`);
  }
}

/** rooms nobody filled in time: closed, stakes back by mail */
export function roomsExpire(db: DB, now: number): number {
  const late = db.prepare("SELECT * FROM duel_rooms WHERE status = 'open' AND expires_at <= ?").all(now) as RoomRow[];
  for (const r of late) {
    refundAll({ db, now }, undefined, r, seatsOf(db, r.id), `ไม่มีผู้เล่นครบภายใน ${ROOM.ttlHours} ชั่วโมง`);
    db.prepare("UPDATE duel_rooms SET status = 'expired', closed_at = ? WHERE id = ?").run(now, r.id);
  }
  return late.length;
}
/** nightly: expired rooms closed, old closed rooms dropped (their snapshots follow in arenaHousekeeping) */
export function roomsHousekeeping(db: DB, now: number, keepDays = 35): { expired: number; rooms: number } {
  return db.transaction(() => {
    const expired = roomsExpire(db, now);
    const old = db.prepare("SELECT id FROM duel_rooms WHERE status != 'open' AND closed_at < ?").pluck().all(now - keepDays * 864e5) as number[];
    for (const rid of old) { db.prepare('DELETE FROM duel_room_seats WHERE room_id = ?').run(rid); db.prepare('DELETE FROM duel_rooms WHERE id = ?').run(rid); }
    db.prepare('DELETE FROM duel_room_uses WHERE day < ?').run(A.arenaDay(now) - 7);
    return { expired, rooms: old.length };
  })();
}

// ------------------------------------------------------------------ the fights
function resolve(x: CmdCtx, p: Profile, r: RoomRow, seats: SeatRow[]): Stored {
  const { db, now } = x, actor = { account: x.account, p };
  const seed = randomBytes(12).toString('base64url');
  const at = (side: Side, i: number) => seats.find(s => s.side === side && s.seat === i)!;
  const fights = Array.from({ length: r.size }, (_, i) => {
    const sa = getSnap(db, at('a', i).snap_hash), sb = getSnap(db, at('b', i).snap_hash);
    if (!sa || !sb) throw new Error(`room ${r.id}: a team snapshot is gone`);
    return DR.fightResult(runToEnd(DR.roomFight(sa, sb, seed, i)), seed, i);
  });
  const series = DR.seriesResult(fights);
  const st: Stored = { winner: series.winner, fights, gold: {} };
  const score = `${series.winsA}–${series.winsB}`;
  const ref = `room:${r.id}`;
  if (series.winner === 'draw') {
    for (const s of seats) {
      if (s.hold_id) closeHold(db, s.hold_id, 'released', null, now);
      st.gold[s.account_id] = 0;
      pay(x, actor, s.account_id, r.stake, `ห้องประลอง #${r.id}: เสมอ`, r.stake > 0 ? `ผล ${score} และ HP ที่เหลือเท่ากัน — คืนเดิมพัน ${fmt(r.stake)} Gold` : `ผล ${score} และ HP ที่เหลือเท่ากัน`, ref);
    }
  } else {
    const W = series.winner, L = DR.otherSide(W), fee = DR.roomFee(r.stake), net = r.stake - fee;
    for (let i = 0; i < r.size; i++) {
      const w = at(W, i), l = at(L, i);
      let got = 0;
      if (r.stake > 0) {
        got = Math.min(net, Math.max(0, GUARD.daily.goldIn - goldIn24h(db, w.account_id, now)));
        closeHold(db, l.hold_id!, 'transferred', w.account_id, now, gold(fee));
        closeHold(db, w.hold_id!, 'released', null, now);
        toSink(db, 'room_fee', gold(fee));
        if (net - got > 0) toSink(db, 'room_forfeit_over_cap', gold(net - got));
        recordFlow(db, { kind: 'room', ref: r.id, payer: l.account_id, payee: w.account_id, gold: got }, now);
      }
      st.gold[w.account_id] = got;
      st.gold[l.account_id] = -r.stake;
      pay(x, actor, w.account_id, r.stake + got, `ห้องประลอง #${r.id}: ชนะ ${score}`,
        r.stake > 0 ? `ได้เดิมพันคืน ${fmt(r.stake)} + รางวัล ${fmt(got)} Gold${net - got > 0 ? ' (ส่วนที่เกินเพดานรับ Gold ต่อวันไม่ได้รับ)' : ''}` : 'ห้องกระชับมิตร ไม่มีเดิมพัน', ref);
      pay(x, actor, l.account_id, 0, `ห้องประลอง #${r.id}: แพ้ ${score}`, r.stake > 0 ? `เสียเดิมพัน ${fmt(r.stake)} Gold` : 'ห้องกระชับมิตร ไม่มีเดิมพัน', ref);
    }
  }
  const day = A.arenaDay(now);
  for (const s of seats) db.prepare('INSERT INTO duel_room_uses (account_id, day, n) VALUES (?, ?, 1) ON CONFLICT(account_id, day) DO UPDATE SET n = n + 1').run(s.account_id, day);
  db.prepare("UPDATE duel_rooms SET status = 'done', seed = ?, result = ?, closed_at = ? WHERE id = ?").run(seed, JSON.stringify(st), now, r.id);
  return st;
}

// ------------------------------------------------------------------ sitting down
/** everything that can stop this player from taking a seat in a room with these rules (null = fine) */
function seatBlock(x: CmdCtx, p: Profile, rules: { cap: number; stake: number }, sheet: Sheet, against: SeatRow[]): { why: string } | { snap: ReturnType<typeof GA.teamSnap> } {
  const { db, account, now } = x;
  if (!unlocked(p)) return { why: `ห้องประลองเปิดเมื่อผ่านหอคอยชั้น ${ROOM.unlockFloor}` };
  const lim = limitOf(db, account), open = openSeats(db, account);
  if (foughtToday(db, account, now) + open >= lim)
    return { why: lim === ROOM.perDay.free ? `วันนี้ใช้สิทธิ์ห้องประลองครบ ${lim} ครั้งแล้ว (ผู้สนับสนุนเซิร์ฟเวอร์ได้วันละ ${ROOM.perDay.supporter} ครั้ง)` : `วันนี้ใช้สิทธิ์ห้องประลองครบ ${lim} ครั้งแล้ว` };
  if (open >= ROOM.openMax) return { why: `อยู่ในห้องที่ยังไม่เริ่มได้ไม่เกิน ${ROOM.openMax} ห้อง` };
  const bad = GA.sheetBlock(p, sheet);
  if (bad) return { why: bad };
  const snap = GA.teamSnap(p, sheet);
  const over = DR.capBlock(rules.cap, snap.power);
  if (over) return { why: over };
  if (rules.stake > 0) {
    const gate = gateRefusalDry(db, account, p.stats.highestFloor, now);
    if (gate) return { why: gate };
    if ((p.res.gold ?? 0) < rules.stake) return { why: `Gold ไม่พอวางเดิมพัน ${fmt(rules.stake)}` };
    const got = goldIn24h(db, account, now), cap = GUARD.daily.goldIn;
    if (got + DR.roomNet(rules.stake) > cap)
      return { why: `คุณรับ Gold จากผู้เล่นอื่นได้ไม่เกิน ${fmt(cap)} ต่อ 24 ชม. (เหลืออีก ${fmt(Math.max(0, cap - got))}) — ห้องนี้เดิมพันสูงเกินไป` };
    for (const o of against) {
      if (sameIp(db, account, [x.ipHash], o.account_id, [o.ip_hash])) return { why: 'วางเดิมพันกับบัญชีที่ใช้เครือข่ายเดียวกันไม่ได้' };
      if (pair24h(db, account, o.account_id, now) >= GUARD.daily.pairTrades) return { why: `เดิมพัน/ซื้อขายกับผู้เล่นคนเดียวกันได้ไม่เกิน ${GUARD.daily.pairTrades} ครั้งต่อ 24 ชม.` };
    }
  }
  return { snap };
}
function sit(x: CmdCtx, p: Profile, r: RoomRow, side: Side, seat: number, snap: ReturnType<typeof GA.teamSnap>) {
  let hold: string | null = null;
  if (r.stake > 0) {
    const t = takeAssets(p, { res: { gold: r.stake } });
    if (!t.ok) throw new Error(`room stake: ${t.error}`);
    hold = insertHold(x.db, x.account, `room:${r.id}`, t.a, x.now);
  }
  x.db.prepare('INSERT INTO duel_room_seats (room_id, side, seat, account_id, name, snap_hash, power, ip_hash, hold_id, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(r.id, side, seat, x.account, nameOf(x.db, x.account), putSnap(x.db, snap, x.now), snap.power, x.ipHash ?? null, hold, x.now);
}

const sheet5 = arr(nullable(id), 5, 5);
const roomId = int(1, 2 ** 31);

export const ROOM_COMMANDS: Record<string, CmdDef> = {
  roomHome: {
    args: none, mayNoop: true,
    run: (p, _a, x) => { roomsExpire(x.db, x.now); return done(x, p, { ok: true }); },
  },
  roomFind: {
    args: obj({ code: freeText(12) }), mayNoop: true,
    run: (p, a: { code: string }, x) => {
      roomsExpire(x.db, x.now);
      if (!unlocked(p)) return no(`ห้องประลองเปิดเมื่อผ่านหอคอยชั้น ${ROOM.unlockFloor}`);
      const r = x.db.prepare("SELECT * FROM duel_rooms WHERE code = ? AND status = 'open'").get(a.code.trim().toUpperCase()) as RoomRow | undefined;
      if (!r) return no('ไม่พบห้องรหัสนี้ (อาจเต็มหรือปิดไปแล้ว)');
      return yes({ ok: true, card: cardOf(x.db, r, x.account) });
    },
  },
  roomCreate: {
    args: obj({ size: oneOf(...ROOM.sizes), cap: int(0, ROOM.cap.max), stake: int(0, ROOM.stake.max), open: bool, sheet: sheet5 }),
    run: (p, a: { size: number; cap: number; stake: number; open: boolean; sheet: Sheet }, x) => {
      roomsExpire(x.db, x.now);
      const bad = DR.roomRulesBlock(a);
      if (bad) return no(bad);
      const b = seatBlock(x, p, a, a.sheet, []);
      if ('why' in b) return no(b.why);
      const code = newCode(x.db);
      const rid = Number(x.db.prepare('INSERT INTO duel_rooms (code, public, size, cap, stake, owner, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(code, a.open ? 1 : 0, a.size, a.cap, a.stake, x.account, 'open', x.now, x.now + ROOM.ttlHours * 36e5).lastInsertRowid);
      const r = roomById(x.db, rid)!;
      sit(x, p, r, 'a', 0, b.snap);
      return done(x, p, { ok: true, msg: `เปิดห้อง ${sizeTh(a.size)} แล้ว • รหัสห้อง ${code}`, card: cardOf(x.db, r, x.account) }, `room ${rid} ${sizeTh(a.size)} cap ${a.cap} stake ${a.stake}`);
    },
  },
  roomJoin: {
    args: obj({ id: roomId, side: oneOf('a', 'b'), sheet: sheet5, code: nullable(freeText(12)) }),
    run: (p, a: { id: number; side: Side; sheet: Sheet; code: string | null }, x) => {
      roomsExpire(x.db, x.now);
      const r = roomById(x.db, a.id);
      if (!r || r.status !== 'open') return no('ห้องนี้เต็มหรือปิดไปแล้ว');
      if (!r.public && (a.code ?? '').trim().toUpperCase() !== r.code) return no('ห้องส่วนตัว: ต้องใช้รหัสห้อง');
      const seats = seatsOf(x.db, r.id);
      if (seats.some(s => s.account_id === x.account)) return no('คุณอยู่ในห้องนี้แล้ว');
      const taken = seats.filter(s => s.side === a.side).map(s => s.seat);
      const seat = Array.from({ length: r.size }, (_, i) => i).find(i => !taken.includes(i));
      if (seat === undefined) return no('ฝั่งนี้เต็มแล้ว');
      const b = seatBlock(x, p, r, a.sheet, seats.filter(s => s.side !== a.side));
      if ('why' in b) return no(b.why);
      sit(x, p, r, a.side, seat, b.snap);
      const all = seatsOf(x.db, r.id);
      if (all.length < r.size * 2) return done(x, p, { ok: true, msg: 'เข้าห้องแล้ว — รอผู้เล่นครบ', card: cardOf(x.db, r, x.account) }, `room ${r.id} seat ${a.side}${seat}`);
      const st = resolve(x, p, r, all);
      const fin = doneOf(x.db, roomById(x.db, r.id)!, x.account);
      const msg = st.winner === 'draw' ? 'ผลเสมอ — คืนเดิมพันทุกคน' : st.winner === a.side ? 'ฝั่งคุณชนะ!' : 'ฝั่งคุณแพ้';
      return done(x, p, { ok: true, msg, done: fin }, `room ${r.id} seat ${a.side}${seat} -> ${st.winner} ${st.fights.map(f => f.won).join('')}`);
    },
  },
  roomLeave: {
    args: obj({ id: roomId }),
    run: (p, a: { id: number }, x) => {
      roomsExpire(x.db, x.now);
      const r = roomById(x.db, a.id);
      if (!r || r.status !== 'open') return no('ห้องนี้ปิดไปแล้ว');
      const seats = seatsOf(x.db, r.id), me = seats.find(s => s.account_id === x.account);
      if (!me) return no('คุณไม่ได้อยู่ในห้องนี้');
      const actor = { account: x.account, p };
      if (r.owner === x.account) {
        refundAll(x, actor, r, seats, 'เจ้าของห้องปิดห้อง');
        x.db.prepare("UPDATE duel_rooms SET status = 'cancelled', closed_at = ? WHERE id = ?").run(x.now, r.id);
        return done(x, p, { ok: true, msg: r.stake > 0 ? `ปิดห้องแล้ว — คืนเดิมพัน ${fmt(r.stake)} Gold` : 'ปิดห้องแล้ว' }, `room ${r.id} closed`);
      }
      if (me.hold_id) { closeHold(x.db, me.hold_id, 'released', null, x.now); credit(p, gold(r.stake)); }
      x.db.prepare('DELETE FROM duel_room_seats WHERE room_id = ? AND account_id = ?').run(r.id, x.account);
      return done(x, p, { ok: true, msg: r.stake > 0 ? `ออกจากห้องแล้ว — คืนเดิมพัน ${fmt(r.stake)} Gold` : 'ออกจากห้องแล้ว' }, `room ${r.id} left`);
    },
  },
  roomWatch: {
    args: obj({ id: roomId, ix: int(0, 2) }), mayNoop: true,
    run: (_p, a: { id: number; ix: number }, x) => {
      const r = roomById(x.db, a.id);
      if (!r || r.status !== 'done' || !r.seed || a.ix >= r.size) return no('ไม่พบการต่อสู้นี้');
      const seats = seatsOf(x.db, r.id);
      if (!seats.some(s => s.account_id === x.account)) return no('ดูได้เฉพาะห้องที่คุณอยู่');
      const sa = seats.find(s => s.side === 'a' && s.seat === a.ix)!, sb = seats.find(s => s.side === 'b' && s.seat === a.ix)!;
      const ta = getSnap(x.db, sa.snap_hash), tb = getSnap(x.db, sb.snap_hash);
      if (!ta || !tb) return no('ภาพย้อนหลังของห้องนี้หมดอายุแล้ว');
      return yes({ ok: true, replay: { room: r.id, ix: a.ix, seed: r.seed, a: ta, b: tb, an: sa.name, bn: sb.name, of: r.size } });
    },
  },
};
