/**
 * Fate Tree (GDD ch.08) — the knight's skill-upgrade choices. P1 has 6 paths x 4 nodes:
 * two tier-1 nodes (1 pt), one tier-2 (2 pt, needs 2 pts in the path) and a capstone (3 pt, needs 4).
 * Points: 1 at Lv.1, +1 every 5 levels (GDD: 1 per 5 levels; the free first point is a P1 onboarding tweak).
 */
import type { Bonus } from './battle';

export type FatePath = 'war' | 'guardian' | 'shadow' | 'divinity' | 'arcane' | 'doom';

export interface FateNode {
  id: string;
  path: FatePath;
  tier: 1 | 2 | 3;
  cost: number;
  need: number; // points already invested in this path
  name: string;
  desc: string;
  apply: (b: Bonus) => void;
}

export const PATHS: { id: FatePath; name: string; color: string }[] = [
  { id: 'war', name: 'สงคราม', color: '#ff8a5a' },
  { id: 'guardian', name: 'ผู้พิทักษ์', color: '#7fb8ff' },
  { id: 'shadow', name: 'เงา', color: '#b98aff' },
  { id: 'divinity', name: 'ศักดิ์สิทธิ์', color: '#ffe08a' },
  { id: 'arcane', name: 'เวทมนตร์', color: '#7ff3ff' },
  { id: 'doom', name: 'มรณะ', color: '#ff5a7a' },
];

const st = (k: string, v: number) => (b: Bonus) => { (b.stats as Record<string, number>)[k] = ((b.stats as Record<string, number>)[k] ?? 0) + v; };
const add = (k: keyof Bonus, v: number) => (b: Bonus) => { (b[k] as number) += v; };

const N = (id: string, path: FatePath, tier: 1 | 2 | 3, name: string, desc: string, apply: (b: Bonus) => void): FateNode =>
  ({ id, path, tier, cost: tier, need: tier === 1 ? 0 : tier === 2 ? 2 : 4, name, desc, apply });

export const FATE_NODES: FateNode[] = [
  N('war1', 'war', 1, 'พละกำลัง', 'STR +4', st('STR', 4)),
  N('war2', 'war', 1, 'สายตานักรบ', 'DEX +4', st('DEX', 4)),
  N('war3', 'war', 2, 'คมดาบเดือด', 'พลังโจมตี +10%', add('atkPct', 0.1)),
  N('war4', 'war', 3, 'ทลายเกราะ', 'เจาะเกราะ 30%', add('armorPen', 0.3)),
  N('gua1', 'guardian', 1, 'กายเหล็ก', 'VIT +4', st('VIT', 4)),
  N('gua2', 'guardian', 1, 'โล่มั่น', 'DEF +4', st('DEF', 4)),
  N('gua3', 'guardian', 2, 'ป้อมปราการ', 'HP +12%', add('hpPct', 0.12)),
  N('gua4', 'guardian', 3, 'ด่านสุดท้าย', 'เริ่มศึกพร้อมโล่พลัง 20% HP', add('startBarrier', 0.2)),
  N('sha1', 'shadow', 1, 'ฝีเท้าเบา', 'AGI +4', st('AGI', 4)),
  N('sha2', 'shadow', 1, 'จุดตาย', 'คริติคอล +5%', add('critAdd', 0.05)),
  N('sha3', 'shadow', 2, 'ร่างเงา', 'หลบหลีก +10%', add('evade', 0.1)),
  N('sha4', 'shadow', 3, 'ก้าวมายา', 'ความแรงคริติคอล +50%', add('critDmg', 0.5)),
  N('div1', 'divinity', 1, 'ศรัทธา', 'WIS +4', st('WIS', 4)),
  N('div2', 'divinity', 1, 'พรคุ้มกัน', 'ต้านเวท +15%', add('resistPct', 0.15)),
  N('div3', 'divinity', 2, 'มือรักษา', 'การรักษา +20%', add('healPct', 0.2)),
  N('div4', 'divinity', 3, 'คำสาบานศักดิ์สิทธิ์', 'ฟื้น HP 1.5%/วินาที', add('regen', 0.015)),
  N('arc1', 'arcane', 1, 'ปัญญา', 'INT +4', st('INT', 4)),
  N('arc2', 'arcane', 1, 'สมาธิ', 'WIS +2, INT +2', b => { st('WIS', 2)(b); st('INT', 2)(b); }),
  N('arc3', 'arcane', 2, 'วงจรเร็ว', 'ลดคูลดาวน์สกิล 15%', add('cdr', 0.15)),
  N('arc4', 'arcane', 3, 'กระแสรูน', 'ชาร์จท่าไม้ตายเร็วขึ้น 35% และเจาะต้านเวท 20%', b => { b.energyGain += 0.35; b.resPen = (b.resPen ?? 0) + 0.2; }),
  N('doo1', 'doom', 1, 'เลือดเดือด', 'STR +2, VIT +2', b => { st('STR', 2)(b); st('VIT', 2)(b); }),
  N('doo2', 'doom', 1, 'จนตรอก', 'ดาเมจ +20% เมื่อ HP < 50%', add('lowHpDmg', 0.2)),
  N('doo3', 'doom', 2, 'ดูดวิญญาณ', 'ดูดเลือด 8% ของดาเมจ', add('lifesteal', 0.08)),
  N('doo4', 'doom', 3, 'สัญญามรณะ', 'ดาเมจ +30% เมื่อมีเพื่อนล้ม', add('vengeance', 0.3)),
];
/** no prototype: an id such as 'constructor' sent by a client finds nothing */
export const FATE_BY_ID: Record<string, FateNode> = Object.assign(Object.create(null), Object.fromEntries(FATE_NODES.map(n => [n.id, n])));

export const fatePoints = (level: number) => 1 + Math.floor(level / 5);
export const fateSpent = (owned: string[]) => owned.reduce((s, id) => s + (FATE_BY_ID[id]?.cost ?? 0), 0);
export const pathInvested = (owned: string[], path: FatePath) => owned.filter(id => FATE_BY_ID[id]?.path === path).reduce((s, id) => s + FATE_BY_ID[id].cost, 0);

export function canLearn(level: number, owned: string[], id: string): { ok: boolean; why?: string } {
  const n = FATE_BY_ID[id];
  if (!n) return { ok: false, why: 'ไม่มีโหนดนี้' };
  if (owned.includes(id)) return { ok: false, why: 'เรียนแล้ว' };
  if (pathInvested(owned, n.path) < n.need) return { ok: false, why: `ต้องลงสายนี้ก่อน ${n.need} แต้ม` };
  if (fatePoints(level) - fateSpent(owned) < n.cost) return { ok: false, why: `ต้องใช้ ${n.cost} แต้ม` };
  return { ok: true };
}

/** respec at the Citadel: first time free, then 100 + 20 x points spent (GDD) */
export const respecCost = (owned: string[], respecs: number) => (respecs === 0 ? 0 : 100 + 20 * fateSpent(owned));
