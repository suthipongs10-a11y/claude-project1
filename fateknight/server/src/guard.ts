/**
 * กันปั๊มทองหลายไอดี (docs/MARKET_TH.md): guards against one person making many accounts and funnelling their
 * starting / free gold and goods into a main account through the market, buy orders and the hire board.
 *
 * Enforced (the command is refused):
 *  - the trade gate: every value-moving action (list, buy, post an order, fill an order, post a job, accept a job)
 *    needs an account at least GUARD.gate.ageHours old, highest tower floor >= GUARD.gate.floor and at least
 *    GUARD.gate.battles tower battles finished on the server (counted in the ledger, so an imported or edited
 *    save does not count). Once passed it is remembered (econ_gate), so pruning the ledger never locks anyone out.
 *  - daily caps (rolling 24 h): Gold an account receives from other players <= GUARD.daily.goldIn, and trades / paid
 *    jobs between the same two accounts <= GUARD.daily.pairTrades
 *  - hire jobs between two accounts on the same IP (the request, the job's posting IP, or where either account was
 *    created) are refused (GUARD.hireRefuseSameIp)
 * Recorded only (signals for the admin page "ตลาด/จ้าง"): market trades on the same IP, a unit price far from the
 * recent median (GUARD.price), the same pair trading often (market.ts).
 */
import type { DB } from './db.js';

export const GUARD = {
  /** the trade gate: real progress first */
  gate: { ageHours: 24, floor: 10, battles: 20 },
  /** rolling 24 h caps per account: Gold received from other players, trades / paid jobs with one counter-party */
  daily: { goldIn: 20_000, pairTrades: 5 },
  /** hire jobs between accounts that share an IP hash are refused; market trades on one IP are only recorded */
  hireRefuseSameIp: true,
  /** price signal: a unit price this many times above (or below) the median of at least minSamples recent trades */
  price: { far: 10, minSamples: 5 },
} as const;

const H = 3_600_000, DAY = 86_400_000;
const fmt = (n: number) => n.toLocaleString('en-US');

export interface GateState { ok: boolean; missing: string[]; ageHours: number; floor: number; battles: number }
/** where the account stands against the trade gate (floor = the profile's highest floor, from the caller) */
export function gateState(db: DB, account: string, floor: number, now: number): GateState {
  const g = GUARD.gate;
  const passed = db.prepare('SELECT 1 FROM econ_gate WHERE account_id = ?').get(account);
  const created = (db.prepare('SELECT created_at FROM accounts WHERE id = ?').pluck().get(account) as number | undefined) ?? now;
  const ageHours = Math.floor((now - created) / H);
  const battles = (db.prepare("SELECT COUNT(*) AS n FROM (SELECT 1 FROM ledger WHERE account_id = ? AND cmd = 'battleFinish' AND ok = 1 LIMIT ?)")
    .get(account, g.battles) as { n: number }).n;
  if (passed) return { ok: true, missing: [], ageHours, floor, battles };
  const missing: string[] = [];
  if (ageHours < g.ageHours) missing.push(`บัญชีต้องมีอายุอย่างน้อย ${g.ageHours} ชม. (อีกประมาณ ${Math.max(1, g.ageHours - ageHours)} ชม.)`);
  if (floor < g.floor) missing.push(`ต้องผ่านหอคอยถึงชั้น ${g.floor} (ตอนนี้ชั้น ${floor})`);
  if (battles < g.battles) missing.push(`ต้องสู้ในหอคอยบนเซิร์ฟเวอร์ให้ครบ ${g.battles} ครั้ง (ตอนนี้ ${battles} ครั้ง)`);
  return { ok: !missing.length, missing, ageHours, floor, battles };
}
/** null when the account may move value; else the refusal (and the pass is remembered the first time it holds) */
export function gateRefusal(db: DB, account: string, floor: number, now: number): string | null {
  const s = gateState(db, account, floor, now);
  if (!s.ok) return `ยังใช้ตลาด/กระดานรับจ้างไม่ได้ — ${s.missing.join(' • ')}`;
  db.prepare('INSERT OR IGNORE INTO econ_gate (account_id, passed_at) VALUES (?, ?)').run(account, now);
  return null;
}

/** Gold an account received from other players in the last 24 h (market sales, filled orders, wages) */
export const goldIn24h = (db: DB, account: string, now: number) =>
  (db.prepare('SELECT COALESCE(SUM(gold), 0) AS g FROM econ_flows WHERE payee = ? AND ts > ?').get(account, now - DAY) as { g: number }).g;
/** trades / paid jobs between two accounts (either direction) in the last 24 h */
export const pair24h = (db: DB, a: string, b: string, now: number) =>
  (db.prepare('SELECT COUNT(*) AS n FROM econ_flows WHERE ts > ? AND ((payer = ? AND payee = ?) OR (payer = ? AND payee = ?))').get(now - DAY, a, b, b, a) as { n: number }).n;

/**
 * The daily caps for one transfer: `payee` receives `gold` (net) from `payer`. `meIs` says which side is the one
 * pressing the button, for the wording. null = allowed.
 */
export function capRefusal(db: DB, t: { payer: string; payee: string; gold: number; now: number; meIs: 'payer' | 'payee'; pending?: number }): string | null {
  const d = GUARD.daily;
  if (pair24h(db, t.payer, t.payee, t.now) + (t.pending ?? 0) >= d.pairTrades)
    return `ซื้อขาย/จ้างกับผู้เล่นคนเดียวกันได้ไม่เกิน ${d.pairTrades} ครั้งต่อ 24 ชม. ลองใหม่ภายหลัง`;
  const got = goldIn24h(db, t.payee, t.now);
  if (t.gold > 0 && got + t.gold > d.goldIn) {
    const room = Math.max(0, d.goldIn - got);
    return t.meIs === 'payee'
      ? `คุณรับ Gold จากผู้เล่นอื่นได้ไม่เกิน ${fmt(d.goldIn)} ต่อ 24 ชม. (เหลืออีก ${fmt(room)})`
      : `ผู้ขายรับ Gold จากผู้เล่นอื่นครบเพดานต่อ 24 ชม. แล้ว (รับได้อีก ${fmt(room)}) ลองใหม่ภายหลัง`;
  }
  return null;
}
/** record a player-to-player value move (counts toward the caps above) */
export function recordFlow(db: DB, f: { kind: 'listing' | 'order' | 'hire' | 'room'; ref: number; payer: string; payee: string; gold: number }, now: number) {
  db.prepare('INSERT INTO econ_flows (ts, kind, ref, payer, payee, gold) VALUES (?, ?, ?, ?, ?, ?)').run(now, f.kind, f.ref, f.payer, f.payee, f.gold);
}

const accIp = (db: DB, acc: string) => (db.prepare('SELECT ip_hash FROM accounts WHERE id = ?').pluck().get(acc) as string | null | undefined) ?? null;
/** do two accounts share an IP hash (the given request / posting IPs of each side, or where each account was created) */
export function sameIp(db: DB, a: string, aIps: (string | null | undefined)[], b: string, bIps: (string | null | undefined)[]): boolean {
  const as = new Set([...aIps, accIp(db, a)].filter(Boolean));
  return [...bIps, accIp(db, b)].filter(Boolean).some(ip => as.has(ip));
}

/** what the client shows: the gate and today's room under the caps */
export function guardView(db: DB, account: string, floor: number, now: number) {
  const s = gateState(db, account, floor, now);
  return { gate: { ok: s.ok, missing: s.missing, need: { ...GUARD.gate } }, goldIn: goldIn24h(db, account, now), goldInMax: GUARD.daily.goldIn, pairMax: GUARD.daily.pairTrades };
}
