/**
 * กระดานรับจ้าง (docs/QUESTS_HIRE_DESIGN_TH.md, docs/MARKET_TH.md): a writ's owner pays another player to fight it.
 *
 *   hirePost {writId, wage}   the writ leaves the owner's folder into hire_jobs, the wage (Gold only) into a hold
 *   hireCancel {id}           the owner, while nobody has taken it: wage and writ straight back
 *   hireTake {id}             a mercenary takes it: a deposit (5%, at least 1 Gold) into a hold, HIRE.minutes to fight
 *   hireAbandon {id}          the mercenary gives up before fighting: the deposit goes to the owner, the job re-opens
 *   hireStart {id, sheet}     the fight starts on the MERCENARY's profile with the mercenary's own team, through the
 *                             normal quest battle (game/quests.ts startQuest; server seed); the mercenary only ever sees
 *                             the writ without its reward (publicWrit), with the owner's secret seed replaced by the
 *                             owner's public alias
 *   questFinish / questDrop   settle a hired fight with the server's own run of it (engine.ts verify), never the client's:
 *     win   -> wage - 5% to the mercenary (mail), the fee to the 'hire_fee' sink, the deposit back to the mercenary,
 *              the writ (now done, its sealed reward inside) back to the OWNER by mail: only the owner can open it
 *     loss  -> the writ loses an attempt and goes back to the owner by mail, the wage back to the owner (mail), the
 *              deposit back to the mercenary. No wage of any kind reaches the mercenary.
 *   housekeeping              taken but not started within HIRE.minutes -> like abandon (deposit to the owner, re-open);
 *                             a fight left unfinished HIRE.graceMinutes past that -> abandoned: the fight is closed on the
 *                             mercenary's profile (injuries only), deposit to the owner, wage and the untouched writ back
 *                             to the owner; the writ's own time ran out while open / taken -> wage and writ back to the
 *                             owner, the deposit back to the mercenary
 *
 * The wage reaches the mercenary on exactly one path: a server-verified win (hireSettle with won = true).
 * Every command touches only the acting account's profile; the other party is reached by mail.
 */
import type { FastifyInstance } from 'fastify';
import type { DB } from './db.js';
import type { CmdCtx, CmdDef, Outcome } from './commands.js';
import { credit, insertHold, takeAssets } from './escrow.js';
import { feeOf, FEE, gold, isBanned, toSink } from './econ.js';
import { sendMail } from './mail.js';
import { signal, snap, writeLedger } from './ledger.js';
import { arr, id, int, nullable, obj } from './schema.js';
import { Q } from './shared.js';
import type { Profile, PublicWrit, QuestReport, Writ } from './shared.js';
import { nameOf } from './social.js';
import { capRefusal, gateRefusal, guardView, recordFlow, sameIp, GUARD } from './guard.js';
import { closeHold, floorOf, heldAssets } from './market.js';
import { aliasOf } from './view.js';
import { loadRow, saveProfile } from './store.js';
import { runToEnd } from './verify.js';

export const HIRE = {
  /** open posts (open / taken / fighting) one owner may have */
  maxPosts: 5,
  /** minutes a mercenary has, from taking the job, to start the fight */
  minutes: 30,
  /** a started fight left unfinished this long past that is settled by the server */
  graceMinutes: 30,
  maxWage: 10_000_000,
  /** the deposit: the same rule as the fee (5%, at least 1 Gold) */
  depositPct: FEE.pct,
} as const;
const MIN = 60_000;
const fmt = (n: number) => n.toLocaleString('en-US');
export const depositOf = (wage: number) => feeOf(wage);

export type JobStatus = 'open' | 'taken' | 'fighting' | 'won' | 'lost' | 'cancelled' | 'expired';
export interface JobRow {
  id: number; owner: string; writ_id: string; writ: string; pub: string; title: string; rank: string; tier: string;
  wage: number; wage_hold: string; deposit: number; deposit_hold: string | null; fighter: string | null; status: JobStatus;
  created_at: number; taken_at: number | null; deadline: number | null; expires_at: number; closed_at: number | null; updated_at: number;
  owner_ip: string | null; fighter_ip: string | null; result: string | null;
}
const job = (db: DB, jid: number) => db.prepare('SELECT * FROM hire_jobs WHERE id = ?').get(jid) as JobRow | undefined;
const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } });
const yes = (msg: string, note: string, extra: Record<string, unknown> = {}): Outcome => ({ ok: true, ret: { ok: true, msg, ...extra }, note });
const swapAll = (s: string, from: string, to: string) => (from && s.includes(from) ? s.split(from).join(to) : s);

/** the writ as anyone but its owner may see it: no reward, the owner's secret seed replaced by the owner's alias */
export function pubOf(w: Writ, ownerSeed: string, ownerAccount: string): PublicWrit {
  return JSON.parse(swapAll(JSON.stringify(Q.publicWrit(w)), ownerSeed, aliasOf(ownerAccount))) as PublicWrit;
}

// ------------------------------------------------------------------ stats + views
export interface MercCard { name: string; ok: number; fail: number; abandoned: number; rate: number }
export function mercCard(db: DB, account: string): MercCard {
  const r = db.prepare('SELECT ok, fail, abandoned FROM hire_stats WHERE account_id = ?').get(account) as { ok: number; fail: number; abandoned: number } | undefined;
  const ok = r?.ok ?? 0, fail = r?.fail ?? 0;
  return { name: nameOf(db, account), ok, fail, abandoned: r?.abandoned ?? 0, rate: ok + fail ? ok / (ok + fail) : 0 };
}
function bumpStat(db: DB, account: string, col: 'ok' | 'fail' | 'abandoned') {
  db.prepare(`INSERT INTO hire_stats (account_id, ${col}) VALUES (?, 1) ON CONFLICT(account_id) DO UPDATE SET ${col} = ${col} + 1`).run(account);
}
export interface JobView {
  id: number; title: string; rank: string; tier: string; wage: number; deposit: number; net: number; status: JobStatus;
  owner: string; mine: boolean; taker: MercCard | null; myJob: boolean; deadline: number | null; expiresAt: number; createdAt: number;
  writ: PublicWrit; result: string | null;
}
export function jobView(db: DB, r: JobRow, viewer: string): JobView {
  return {
    id: r.id, title: r.title, rank: r.rank, tier: r.tier, wage: r.wage, deposit: r.deposit, net: r.wage - feeOf(r.wage), status: r.status,
    owner: nameOf(db, r.owner), mine: r.owner === viewer, taker: r.fighter && (r.owner === viewer || r.fighter === viewer) ? mercCard(db, r.fighter) : null,
    myJob: r.fighter === viewer && (r.status === 'taken' || r.status === 'fighting'), deadline: r.deadline, expiresAt: r.expires_at, createdAt: r.created_at,
    writ: JSON.parse(r.pub) as PublicWrit, result: r.result,
  };
}

// ------------------------------------------------------------------ settling
const setStatus = (db: DB, r: JobRow, from: JobStatus, to: JobStatus, now: number, extra = '', args: unknown[] = []) => {
  const done = ['won', 'lost', 'cancelled', 'expired'].includes(to);
  if (db.prepare(`UPDATE hire_jobs SET status = ?, updated_at = ?${done ? ', closed_at = ?' : ''}${extra} WHERE id = ? AND status = ?`)
    .run(to, now, ...(done ? [now] : []), ...args, r.id, from).changes !== 1) throw new Error(`hire job #${r.id} is not ${from}`);
};
/** wage (and writ) back to the owner by mail */
function refundOwner(db: DB, r: JobRow, w: Writ, why: string, now: number) {
  const a = heldAssets(db, r.wage_hold);
  closeHold(db, r.wage_hold, 'released', null, now);
  sendMail(db, r.owner, { kind: 'hire_refund', title: `คืนค่าจ้าง + ใบภารกิจ: ${r.title}`, body: why, assets: a, writ: w, ref: `hire:${r.id}` }, now);
  writeLedger(db, { account: r.owner, cmd: 'hire_refund', ok: true, ref: r.wage_hold, ts: now, note: `hire #${r.id} wage ${r.wage} + writ ${r.writ_id} back by mail: ${why}` });
}
/** the deposit back to the mercenary by mail (not their fault: expiry, the team's cancel) */
function depositBackByMail(db: DB, r: JobRow, why: string, now: number) {
  if (!r.deposit_hold || !r.fighter) return;
  const a = heldAssets(db, r.deposit_hold);
  closeHold(db, r.deposit_hold, 'released', null, now);
  sendMail(db, r.fighter, { kind: 'hire_deposit', title: `คืนเงินมัดจำ: ${r.title}`, body: why, assets: a, ref: `hire:${r.id}` }, now);
  writeLedger(db, { account: r.fighter, cmd: 'hire_deposit_back', ok: true, ref: r.deposit_hold, ts: now, note: `hire #${r.id} deposit ${r.deposit} back by mail: ${why}` });
}
/** the deposit forfeited to the owner (abandon, time-out before the fight) */
function depositToOwner(db: DB, r: JobRow, why: string, now: number) {
  if (!r.deposit_hold) return;
  const a = heldAssets(db, r.deposit_hold);
  closeHold(db, r.deposit_hold, 'transferred', r.owner, now);
  sendMail(db, r.owner, { kind: 'hire_deposit', title: `ได้รับเงินมัดจำ: ${r.title}`, body: why, assets: a, ref: `hire:${r.id}` }, now);
  writeLedger(db, { account: r.owner, cmd: 'hire_deposit_in', ok: true, ref: r.deposit_hold, ts: now, note: `hire #${r.id} deposit ${r.deposit} from ${r.fighter} by mail: ${why}` });
}
/** an untaken-again job: back to the board (the deposit is already dealt with) */
function reopen(db: DB, r: JobRow, now: number) {
  setStatus(db, r, r.status, 'open', now, ', fighter = NULL, fighter_ip = NULL, deposit_hold = NULL, taken_at = NULL, deadline = NULL');
}

/**
 * Settle a finished hired fight on the mercenary's profile `p` (its quest battle already holds the server's final
 * state). Writes the job, the holds, the mail, the sinks; the caller saves `p`. Returns the mercenary's report.
 */
export function hireSettle(db: DB, account: string, p: Profile, now: number, timeout = false): QuestReport | undefined {
  const q = Q.questSave(p);
  const b = q.battle;
  if (!b?.hire || b.state.phase !== 'done') return undefined;
  const r = job(db, b.hire);
  const pub = b.pub!;
  const done = b.state.quest.done ?? { won: b.state.result === 'win', why: '' };
  // a fight left unfinished past the time-out counts as abandoned whatever the run says: no wage, no points, no EXP
  const won = !!done.won && !timeout;
  // the mercenary's side, exactly as an own quest: injuries, EXP, mercenary points (the writ without its reward)
  const f = Q.settleFighter(p, pub as Writ, won);
  q.log.unshift({ title: pub.title, rank: pub.rank, tier: pub.tier, won, why: done.why, at: pub.issuedAt });
  q.log.length = Math.min(q.log.length, 20);
  q.battle = undefined;
  if (!r || r.status !== 'fighting' || r.fighter !== account) {
    // the job is gone (should not happen: nothing closes a fighting job but this): the fight counts, nothing is paid
    writeLedger(db, { account, cmd: 'hire_orphan', ok: true, ts: now, note: `hire fight for job #${b.hire} settled with no open job` });
    return { ...f, writ: pub, tier: pub.tier, why: done.why, attemptsLeft: pub.attemptsLeft, claimable: false, hire: { wage: 0, fee: 0, net: 0, deposit: 0 } };
  }
  const w = JSON.parse(r.writ) as Writ;
  if (timeout) {
    // the owner gets the wage, the deposit and the writ back untouched (no attempt lost); the mercenary gets nothing
    depositToOwner(db, r, `${nameOf(db, account)} ไม่ดูผลการต่อสู้ให้จบภายในเวลา — นับเป็นการสละงาน เงินมัดจำเป็นของคุณ`, now);
    refundOwner(db, r, w, 'นักรับจ้างไม่จบการต่อสู้ภายในเวลา — ค่าจ้างและใบภารกิจ (ไม่เสียโอกาส) คืนให้คุณ', now);
    bumpStat(db, account, 'abandoned');
    db.prepare("UPDATE hire_jobs SET result = 'timeout' WHERE id = ?").run(r.id);
    setStatus(db, r, 'fighting', 'lost', now);
    return { ...f, writ: pub, tier: pub.tier, why: 'หมดเวลา', attemptsLeft: pub.attemptsLeft, claimable: false, hire: { wage: 0, fee: 0, net: 0, deposit: 0 } };
  }
  Q.settleOwner(p, w, won, q, done.left); // the owner's side on the real writ (attempts, done / failed, escort bonus)
  // the deposit always comes back to a mercenary who fought
  const dep = r.deposit_hold ? heldAssets(db, r.deposit_hold) : gold(0);
  if (r.deposit_hold) { closeHold(db, r.deposit_hold, 'released', null, now); credit(p, dep); }
  const fee = feeOf(r.wage), net = r.wage - fee;
  if (won) {
    const wage = heldAssets(db, r.wage_hold);
    if ((wage.res.gold ?? 0) !== r.wage) throw new Error(`hire #${r.id} wage hold holds ${wage.res.gold}, not ${r.wage}`);
    closeHold(db, r.wage_hold, 'transferred', account, now, gold(fee));
    toSink(db, 'hire_fee', gold(fee));
    sendMail(db, account, { kind: 'hire_paid', title: `ค่าจ้าง: ${r.title}`, body: `ทำภารกิจสำเร็จ (ผลตรวจจากเซิร์ฟเวอร์) — ค่าจ้าง ${fmt(r.wage)} Gold − ค่าธรรมเนียม ${Math.round(FEE.pct * 100)}% (${fmt(fee)}) = ${fmt(net)} Gold`, assets: gold(net), ref: `hire:${r.id}` }, now);
    sendMail(db, r.owner, { kind: 'hire_done', title: `นักรับจ้างทำสำเร็จ: ${r.title}`, body: `${nameOf(db, account)} ทำภารกิจของคุณสำเร็จ — รับใบภารกิจนี้แล้วเปิดผนึกในแฟ้มภารกิจเพื่อรับรางวัล (รางวัลเป็นของคุณคนเดียว นักรับจ้างไม่เห็น)`, writ: w, ref: `hire:${r.id}` }, now);
    recordFlow(db, { kind: 'hire', ref: r.id, payer: r.owner, payee: account, gold: net }, now);
    bumpStat(db, account, 'ok');
    writeLedger(db, { account: r.owner, cmd: 'hire_won', ok: true, ref: r.wage_hold, ts: now, note: `hire #${r.id} won by ${account}: wage ${r.wage} fee ${fee} net ${net} to them by mail; writ ${r.writ_id} done, back by mail` });
  } else {
    refundOwner(db, r, w, `${nameOf(db, account)} สู้ไม่สำเร็จ${done.why ? ` (${done.why})` : ''} — ค่าจ้างคืนให้คุณ ใบภารกิจเหลือโอกาส ${w.attemptsLeft} ครั้ง`, now);
    recordFlow(db, { kind: 'hire', ref: r.id, payer: r.owner, payee: account, gold: 0 }, now);
    bumpStat(db, account, 'fail');
  }
  db.prepare('UPDATE hire_jobs SET writ = ?, result = ? WHERE id = ?').run(JSON.stringify(w), won ? 'won' : `lost${done.why ? `: ${done.why}` : ''}`, r.id);
  setStatus(db, r, 'fighting', won ? 'won' : 'lost', now);
  return {
    ...f, writ: { ...pub, attemptsLeft: w.attemptsLeft, status: w.status }, tier: pub.tier, why: done.why, attemptsLeft: w.attemptsLeft, claimable: false,
    hire: { wage: won ? r.wage : 0, fee: won ? fee : 0, net: won ? net : 0, deposit: dep.res.gold ?? 0 },
  };
}

// ------------------------------------------------------------------ commands
const activeOf = (db: DB, merc: string) => db.prepare("SELECT * FROM hire_jobs WHERE fighter = ? AND status IN ('taken', 'fighting')").get(merc) as JobRow | undefined;
const sheet5 = arr(nullable(id), 5, 5);

export const HIRE_COMMANDS: Record<string, CmdDef> = {
  hirePost: {
    args: obj({ writId: id, wage: int(1, HIRE.maxWage) }),
    run: (p: Profile, a: { writId: string; wage: number }, x) => {
      const { db, now } = x;
      const gate = gateRefusal(db, x.account, p.stats.highestFloor, now);
      if (gate) return no(gate);
      const posts = (db.prepare("SELECT COUNT(*) AS n FROM hire_jobs WHERE owner = ? AND status IN ('open', 'taken', 'fighting')").get(x.account) as { n: number }).n;
      if (posts >= HIRE.maxPosts) return no(`ประกาศจ้างพร้อมกันได้ไม่เกิน ${HIRE.maxPosts} งาน`);
      Q.refreshQuests(p, now);
      const q = Q.questSave(p);
      const w = q.held.find(h => h.id === a.writId);
      if (!w) return no('ไม่พบใบภารกิจนี้ในแฟ้ม');
      if (w.owner !== p.seed || !Q.hasReward(w)) return no('จ้างได้เฉพาะใบภารกิจของคุณเอง');
      if (w.status !== 'accepted') return no(w.status === 'done' ? 'ทำสำเร็จแล้ว — รับรางวัลได้เลย' : 'ใบภารกิจนี้ใช้ไม่ได้แล้ว');
      if (q.battle?.writ === w.id) return no('กำลังสู้ภารกิจนี้อยู่');
      if (w.attemptsLeft <= 0) return no('ไม่เหลือโอกาสแล้ว');
      if (now + HIRE.minutes * MIN >= w.expiresAt) return no(`ใบภารกิจเหลือเวลาน้อยกว่า ${HIRE.minutes} นาที จ้างไม่ทันแล้ว`);
      const t = takeAssets(p, { res: { gold: a.wage } });
      if (!t.ok) return no(`Gold ไม่พอ (ต้องกันค่าจ้าง ${fmt(a.wage)} Gold ไว้)`);
      const holdId = insertHold(db, x.account, 'hire:wage', t.a, now);
      q.held = q.held.filter(h => h.id !== w.id);
      const pub = pubOf(w, p.seed, x.account);
      const info = db.prepare(`INSERT INTO hire_jobs (owner, writ_id, writ, pub, title, rank, tier, wage, wage_hold, deposit, status, created_at, expires_at, updated_at, owner_ip)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)`).run(x.account, w.id, JSON.stringify(w), JSON.stringify(pub), w.title, w.rank, w.tier, a.wage, holdId, depositOf(a.wage), now, w.expiresAt, now, x.ipHash ?? null);
      const jid = Number(info.lastInsertRowid);
      db.prepare('UPDATE holds SET ref = ? WHERE id = ?').run(`hire:wage:${jid}`, holdId);
      return yes(`ประกาศจ้าง "${w.title}" แล้ว ค่าจ้าง ${fmt(a.wage)} Gold (กันไว้แล้ว) — จ่ายเมื่อนักรับจ้างทำสำเร็จเท่านั้น`, `hire post #${jid} writ ${w.id} ${w.rank} wage ${a.wage} hold=${holdId}`, { job: jid });
    },
  },
  hireCancel: {
    args: obj({ id: int(1, Number.MAX_SAFE_INTEGER) }),
    run: (p: Profile, a: { id: number }, x) => {
      const { db, now } = x;
      const r = job(db, a.id);
      if (!r || r.owner !== x.account) return no('ไม่พบประกาศจ้างของคุณ');
      if (r.status !== 'open') return no(r.status === 'taken' || r.status === 'fighting' ? 'มีนักรับจ้างรับงานแล้ว ยกเลิกไม่ได้' : 'ประกาศนี้ปิดไปแล้ว');
      const wage = heldAssets(db, r.wage_hold);
      setStatus(db, r, 'open', 'cancelled', now);
      closeHold(db, r.wage_hold, 'released', null, now);
      credit(p, wage);
      const w = JSON.parse(r.writ) as Writ;
      const q = Q.questSave(p);
      if (!q.held.some(h => h.id === w.id)) q.held.push(w);
      return yes(`ยกเลิกประกาศจ้างแล้ว — ค่าจ้าง ${fmt(r.wage)} Gold และใบภารกิจกลับมาแล้ว`, `hire cancel #${r.id} wage ${r.wage} + writ ${r.writ_id} back to profile`);
    },
  },
  hireTake: {
    args: obj({ id: int(1, Number.MAX_SAFE_INTEGER) }),
    run: (p: Profile, a: { id: number }, x) => {
      const { db, now } = x;
      const r = job(db, a.id);
      if (!r || r.status !== 'open') return no('งานนี้มีคนรับไปแล้วหรือปิดแล้ว');
      if (r.owner === x.account) return no('รับงานของตัวเองไม่ได้');
      if (now + HIRE.minutes * MIN >= r.expires_at) return no('ใบภารกิจนี้ใกล้หมดเวลาแล้ว');
      if (isBanned(db, r.owner)) return no('ผู้ว่าจ้างถูกระงับบัญชี');
      const gate = gateRefusal(db, x.account, p.stats.highestFloor, now);
      if (gate) return no(gate);
      if (activeOf(db, x.account)) return no('รับงานได้ทีละงาน — ทำงานที่รับไว้ให้เสร็จก่อน');
      // refused, not just recorded (a refusal's own writes are rolled back, so the ledger row of the refused command is the record)
      if (GUARD.hireRefuseSameIp && sameIp(db, r.owner, [r.owner_ip], x.account, [x.ipHash])) {
        return no('รับงานจากบัญชีที่ใช้เครือข่ายเดียวกันไม่ได้ (กันการโอนทองระหว่างบัญชีของคนเดียวกัน)');
      }
      const cap = capRefusal(db, { payer: r.owner, payee: x.account, gold: r.wage - feeOf(r.wage), now, meIs: 'payee' });
      if (cap) return no(cap);
      const t = takeAssets(p, { res: { gold: r.deposit } });
      if (!t.ok) return no(`ต้องวางเงินมัดจำ ${fmt(r.deposit)} Gold`);
      const holdId = insertHold(db, x.account, `hire:deposit:${r.id}`, t.a, now);
      setStatus(db, r, 'open', 'taken', now, ', fighter = ?, fighter_ip = ?, deposit_hold = ?, taken_at = ?, deadline = ?', [x.account, x.ipHash ?? null, holdId, now, now + HIRE.minutes * MIN]);
      // the same two accounts hiring each other again and again (recorded)
      const n = (db.prepare("SELECT COUNT(*) AS n FROM hire_jobs WHERE owner = ? AND fighter = ? AND created_at > ?").get(r.owner, x.account, now - 7 * 86_400_000) as { n: number }).n;
      if (n >= 3) for (const acc of [r.owner, x.account]) signal(db, 'hire_pair', { account: acc, detail: { job: r.id, owner: r.owner, fighter: x.account, jobs7d: n } });
      return yes(`รับงาน "${r.title}" แล้ว (มัดจำ ${fmt(r.deposit)} Gold) — เริ่มสู้ภายใน ${HIRE.minutes} นาที ไม่อย่างนั้นเสียมัดจำ`, `hire take #${r.id} deposit ${r.deposit} hold=${holdId} owner=${r.owner}`, { job: r.id });
    },
  },
  hireAbandon: {
    args: obj({ id: int(1, Number.MAX_SAFE_INTEGER) }),
    run: (_p: Profile, a: { id: number }, x) => {
      const { db, now } = x;
      const r = job(db, a.id);
      if (!r || r.fighter !== x.account || (r.status !== 'taken' && r.status !== 'fighting')) return no('ไม่พบงานที่คุณรับไว้');
      if (r.status === 'fighting') return no('เริ่มสู้แล้ว — ดูผลการต่อสู้ให้จบ');
      depositToOwner(db, r, `${nameOf(db, x.account)} สละงานก่อนเริ่มสู้ — เงินมัดจำเป็นของคุณ งานกลับขึ้นกระดานแล้ว`, now);
      bumpStat(db, x.account, 'abandoned');
      reopen(db, r, now);
      return yes(`สละงานแล้ว — เสียเงินมัดจำ ${fmt(r.deposit)} Gold`, `hire abandon #${r.id} deposit ${r.deposit} to owner ${r.owner}`);
    },
  },
  hireStart: {
    args: obj({ id: int(1, Number.MAX_SAFE_INTEGER), sheet: sheet5 }),
    run: (p: Profile, a: { id: number; sheet: (string | null)[] }, x) => {
      const { db, now } = x;
      const r = job(db, a.id);
      if (!r || r.fighter !== x.account || r.status !== 'taken') return no('ไม่พบงานที่คุณรับไว้');
      if (now >= (r.deadline ?? 0)) return no('หมดเวลาเริ่มสู้แล้ว');
      const pub = JSON.parse(r.pub) as PublicWrit;
      // the owner side of startQuest is a stand-in holding only the public writ: the reward never touches this profile
      const stand = { ...p, quests: { ...Q.newQuestSave(), held: [JSON.parse(r.pub)] } } as Profile;
      const s = Q.startQuest(stand, p, pub.id, now, a.sheet);
      if (!s.ok) return no(s.msg ?? 'เริ่มไม่ได้');
      const q = Q.questSave(p);
      q.battle!.hire = r.id;
      q.battle!.pub = pub;
      q.team = [...a.sheet];
      setStatus(db, r, 'taken', 'fighting', now);
      return yes(`เริ่มภารกิจ "${r.title}" ให้ ${nameOf(db, r.owner)}`, `hire start #${r.id} writ ${r.writ_id} sheet ${a.sheet.filter(Boolean).length}`);
    },
  },
};

// ------------------------------------------------------------------ housekeeping + the team's tools
/** settle a fight the mercenary left unfinished: the server's own run of it, saved with a revision check */
function settleAbandonedFight(db: DB, r: JobRow, now: number): boolean {
  if (!r.fighter) return false;
  const row = loadRow(db, r.fighter);
  if (!row) return false;
  const p = JSON.parse(row.data) as Profile;
  const b = p.quests?.battle;
  if (!b || b.hire !== r.id) return false;
  const before = snap(p);
  b.state = runToEnd(b.state) as never;
  const rep = hireSettle(db, r.fighter, p, now, true);
  if (!rep) return false;
  const rev = saveProfile(db, r.fighter, row.rev, p, now);
  db.prepare("DELETE FROM battles WHERE account_id = ? AND kind = 'quest'").run(r.fighter);
  writeLedger(db, { account: r.fighter, cmd: 'hire_timeout_settle', ok: true, revBefore: row.rev, revAfter: rev, before, after: snap(p), ts: now,
    note: `hire #${r.id} fight left unfinished past the time-out: abandoned (no wage), deposit to owner` });
  return true;
}
export function hireHousekeeping(db: DB, now: number): number {
  let n = 0;
  const rows = db.prepare("SELECT * FROM hire_jobs WHERE status IN ('open', 'taken', 'fighting') AND (expires_at <= ? OR (deadline IS NOT NULL AND deadline <= ?)) LIMIT 200").all(now, now) as JobRow[];
  for (const r0 of rows) {
    try {
      db.transaction(() => {
        const r = job(db, r0.id)!;
        if (r.status === 'fighting') {
          if (now >= (r.deadline ?? 0) + HIRE.graceMinutes * MIN && settleAbandonedFight(db, r, now)) n++;
          return;
        }
        const w = JSON.parse(r.writ) as Writ;
        if (now >= r.expires_at) {
          depositBackByMail(db, r, 'ใบภารกิจหมดเวลาก่อนได้สู้ — เงินมัดจำคืนให้คุณ', now);
          refundOwner(db, r, w, 'ใบภารกิจหมดเวลาก่อนมีนักรับจ้างทำสำเร็จ — ค่าจ้างคืนให้คุณ', now);
          setStatus(db, r, r.status, 'expired', now);
          n++;
        } else if (r.status === 'taken' && now >= (r.deadline ?? 0)) {
          depositToOwner(db, r, `นักรับจ้างไม่เริ่มสู้ภายใน ${HIRE.minutes} นาที — เงินมัดจำเป็นของคุณ งานกลับขึ้นกระดานแล้ว`, now);
          if (r.fighter) bumpStat(db, r.fighter, 'abandoned');
          reopen(db, r, now);
          n++;
        }
      })();
    } catch (e) {
      // a revision conflict (the mercenary is acting right now): try again next round
      if (!String((e as Error).message).includes('rev')) throw e;
    }
  }
  return n;
}
export function adminCancelJob(db: DB, jid: number, reason: string, now = Date.now()) {
  return db.transaction(() => {
    const r = job(db, jid);
    if (!r) throw new Error('no such job');
    if (r.status === 'fighting') throw new Error('the fight has started: it settles with the server\'s result (or by itself after the time-out)');
    if (r.status !== 'open' && r.status !== 'taken') throw new Error(`job is ${r.status}`);
    const why = `ทีมงานยกเลิกงานจ้างนี้${reason ? `: ${reason}` : ''}`;
    depositBackByMail(db, r, `${why} — เงินมัดจำคืนให้คุณ`, now);
    refundOwner(db, r, JSON.parse(r.writ) as Writ, `${why} — ค่าจ้างและใบภารกิจคืนให้คุณ`, now);
    setStatus(db, r, r.status, 'cancelled', now);
    return { id: jid, cancelled: true };
  })();
}

/** the settle step questFinish / questDrop run for a hired fight (commands.ts) */
export const hireFinish = (p: Profile, x: CmdCtx) => hireSettle(x.db, x.account, p, x.now);

// ------------------------------------------------------------------ routes (reads)
export const hireInfo = () => ({ fee: { ...FEE }, depositPct: HIRE.depositPct, minutes: HIRE.minutes, maxPosts: HIRE.maxPosts, maxWage: HIRE.maxWage });
export function registerHire(app: FastifyInstance, db: DB, housekeeping: (now: number) => void) {
  app.get('/api/v1/hire', { preHandler: app.requireAccount }, async (req, reply) => {
    const me = req.account!.id;
    reply.header('cache-control', 'no-store');
    if (!db.prepare('SELECT 1 FROM profiles WHERE account_id = ?').get(me)) return reply.code(409).send({ error: 'no_profile', message: 'กระดานรับจ้างใช้ได้กับบัญชีที่เล่นออนไลน์บนเซิร์ฟเวอร์เท่านั้น' });
    const now = Date.now();
    housekeeping(now);
    const open = db.prepare(`SELECT j.* FROM hire_jobs j JOIN accounts a ON a.id = j.owner WHERE j.status = 'open' AND j.expires_at > ? AND a.banned = 0 AND j.owner != ?
      ORDER BY j.wage DESC, j.id ASC LIMIT 50`).all(now + HIRE.minutes * MIN, me) as JobRow[];
    const mine = db.prepare("SELECT * FROM hire_jobs WHERE owner = ? AND (status IN ('open', 'taken', 'fighting') OR closed_at > ?) ORDER BY id DESC LIMIT 20").all(me, now - 3 * 86_400_000) as JobRow[];
    const active = activeOf(db, me);
    return { now, open: open.map(r => jobView(db, r, me)), mine: mine.map(r => jobView(db, r, me)), active: active ? jobView(db, active, me) : null, me: mercCard(db, me), info: hireInfo(), guard: guardView(db, me, floorOf(db, me), now) };
  });
}
