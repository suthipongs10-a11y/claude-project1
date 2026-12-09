/**
 * Family synergy (GDD ch.12): count living party members per primary family; thresholds 2 / 3 / 5.
 * 2 = small bonus, 3 = a mechanic, 5 = a further (capped) bonus. Applied to every member at battle start.
 * P2 note: recomputed per battle (deaths between battles change it; mid-battle deaths do not).
 */
import type { Bonus } from './battle';
import { CLASSES } from './data';

export interface SynTier { n: number; text: string; apply: (b: Bonus) => void }
export interface SynergyDef { family: string; name: string; icon: string; tiers: SynTier[] }

export const SYNERGIES: SynergyDef[] = [
  { family: 'martial', name: 'วิถีดาบ', icon: '⚔', tiers: [
    { n: 2, text: 'ATK +6%', apply: b => { b.atkPct += 0.06; } },
    { n: 3, text: 'คริติคอล +6%', apply: b => { b.critAdd += 0.06; } },
    { n: 5, text: 'ATK +8% เพิ่ม', apply: b => { b.atkPct += 0.08; } }] },
  { family: 'guardian', name: 'ปราการเหล็ก', icon: '🛡', tiers: [
    { n: 2, text: 'เกราะ +10%', apply: b => { b.armorPct += 0.10; } },
    { n: 3, text: 'เริ่มรบมีโล่ 6% HP', apply: b => { b.startBarrier += 0.06; } },
    { n: 5, text: 'HP +10%', apply: b => { b.hpPct += 0.10; } }] },
  { family: 'ranged', name: 'พรานเงา', icon: '➶', tiers: [
    { n: 2, text: 'คริติคอล +5%', apply: b => { b.critAdd += 0.05; } },
    { n: 3, text: 'เจาะเกราะ 15%', apply: b => { b.armorPen += 0.15; } },
    { n: 5, text: 'ดาเมจคริ +25%', apply: b => { b.critDmg += 0.25; } }] },
  { family: 'holy', name: 'แสงศักดิ์สิทธิ์', icon: '✚', tiers: [
    { n: 2, text: 'ฮีล +10%', apply: b => { b.healPct += 0.10; } },
    { n: 3, text: 'ฟื้น HP 0.6%/วิ', apply: b => { b.regen += 0.006; } },
    { n: 5, text: 'ต้านเวท +15%', apply: b => { b.resistPct += 0.15; } }] },
  { family: 'arcane', name: 'ปราชญ์รูน', icon: '✦', tiers: [
    { n: 2, text: 'ชาร์จพลัง +10%', apply: b => { b.energyGain += 0.10; } },
    { n: 3, text: 'คูลดาวน์ -10%', apply: b => { b.cdr += 0.10; } },
    { n: 5, text: 'ชาร์จพลัง +15% เพิ่ม', apply: b => { b.energyGain += 0.15; } }] },
  { family: 'dark', name: 'พันธะโลหิต', icon: '☠', tiers: [
    { n: 2, text: 'ดูดเลือด 4%', apply: b => { b.lifesteal += 0.04; } },
    { n: 3, text: 'ดูดเลือด +4% และแรงขึ้นเมื่อ HP ต่ำ', apply: b => { b.lifesteal += 0.04; b.lowHpDmg += 0.10; } },
    { n: 5, text: 'ATK +10%', apply: b => { b.atkPct += 0.10; } }] },
  // GDD ch.12: elemental 3 = elemental damage +10%; here the elements share fire, piercing frost and quicker casts
  { family: 'elemental', name: 'สี่ธาตุ', icon: '♨', tiers: [
    { n: 2, text: 'ATK +5%', apply: b => { b.atkPct += 0.05; } },
    { n: 3, text: 'ไฟลุกแรงขึ้น 15% และเจาะเกราะ 8%', apply: b => { b.burnDmg += 0.15; b.armorPen += 0.08; } },
    { n: 5, text: 'คูลดาวน์ -10%', apply: b => { b.cdr += 0.10; } }] },
  // GDD ch.12: assassin 3 = crit +8%
  { family: 'assassin', name: 'เงามรณะ', icon: '🗡', tiers: [
    { n: 2, text: 'หลบหลีก +4%', apply: b => { b.evade += 0.04; } },
    { n: 3, text: 'คริติคอล +8%', apply: b => { b.critAdd += 0.08; } },
    { n: 5, text: 'ดาเมจคริ +20%', apply: b => { b.critDmg += 0.20; } }] },
  // beast: the wild instinct (no GDD number given): sturdier, then fiercer, then sharper
  { family: 'beast', name: 'สัญชาตญาณป่า', icon: '🐾', tiers: [
    { n: 2, text: 'HP +6%', apply: b => { b.hpPct += 0.06; } },
    { n: 3, text: 'ATK +6%', apply: b => { b.atkPct += 0.06; } },
    { n: 5, text: 'คริติคอล +6%', apply: b => { b.critAdd += 0.06; } }] },
  // spirit: the restless dead (no GDD number given): harder to put down, then hungrier for the ultimate
  { family: 'spirit', name: 'วิญญาณไม่สงบ', icon: '👻', tiers: [
    { n: 2, text: 'เกราะและต้านเวท +6%', apply: b => { b.armorPct += 0.06; b.resistPct += 0.06; } },
    { n: 3, text: 'ชาร์จท่าไม้ตายเร็วขึ้น 10%', apply: b => { b.energyGain += 0.10; } },
    { n: 5, text: 'HP +8%', apply: b => { b.hpPct += 0.08; } }] },
  // summoner: the bound host (no GDD number given): a steadier caller, then faster calls, then a stronger pact
  { family: 'summoner', name: 'พันธะผู้อัญเชิญ', icon: '🔮', tiers: [
    { n: 2, text: 'HP +5%', apply: b => { b.hpPct += 0.05; } },
    { n: 3, text: 'คูลดาวน์ -8%', apply: b => { b.cdr += 0.08; } },
    { n: 5, text: 'ATK +8%', apply: b => { b.atkPct += 0.08; } }] },
  // mounted: the cavalry line (no GDD number given): harder hitters, then sturdier, then crushing crits
  { family: 'mounted', name: 'ทัพม้าศึก', icon: '🐎', tiers: [
    { n: 2, text: 'ATK +4%', apply: b => { b.atkPct += 0.04; } },
    { n: 3, text: 'HP +6%', apply: b => { b.hpPct += 0.06; } },
    { n: 5, text: 'ดาเมจคริ +15%', apply: b => { b.critDmg += 0.15; } }] },
  // eastern: the way of the blade (no GDD number given): keener edges, faster forms, then stronger arms
  { family: 'eastern', name: 'วิถีตะวันออก', icon: '⛩', tiers: [
    { n: 2, text: 'คริติคอล +4%', apply: b => { b.critAdd += 0.04; } },
    { n: 3, text: 'คูลดาวน์ -6%', apply: b => { b.cdr += 0.06; } },
    { n: 5, text: 'ATK +8%', apply: b => { b.atkPct += 0.08; } }] },
  // mechanical: war machines (no GDD number given): riveted plate first, then a hotter engine, then raw power
  { family: 'mechanical', name: 'เครื่องจักรสงคราม', icon: '⚙', tiers: [
    { n: 2, text: 'เกราะ +8%', apply: b => { b.armorPct += 0.08; } },
    { n: 3, text: 'ชาร์จพลัง +10%', apply: b => { b.energyGain += 0.10; } },
    { n: 5, text: 'ATK +8%', apply: b => { b.atkPct += 0.08; } }] },
  // cosmic: guiding stars (no GDD number given): starlight wards, sharper alignments, then fiercer criticals
  { family: 'cosmic', name: 'กลุ่มดาวนำทาง', icon: '✦', tiers: [
    { n: 2, text: 'ต้านเวท +8%', apply: b => { b.resistPct += 0.08; } },
    { n: 3, text: 'คริติคอล +4%', apply: b => { b.critAdd += 0.04; } },
    { n: 5, text: 'ดาเมจคริ +20%', apply: b => { b.critDmg += 0.20; } }] },
  // strategic: the war council (no GDD number given): a drilled company, a quicker plan, then a hardened army
  { family: 'strategic', name: 'สภาสงคราม', icon: '♜', tiers: [
    { n: 2, text: 'HP +6%', apply: b => { b.hpPct += 0.06; } },
    { n: 3, text: 'ชาร์จพลัง +8%', apply: b => { b.energyGain += 0.08; } },
    { n: 5, text: 'ATK และเกราะ +6%', apply: b => { b.atkPct += 0.06; b.armorPct += 0.06; } }] },
  // mythical: living legends (no GDD number given): sharper might, sturdier forms, then a legend's full fury
  { family: 'mythical', name: 'ตำนานมีชีวิต', icon: '✧', tiers: [
    { n: 2, text: 'ATK +5%', apply: b => { b.atkPct += 0.05; } },
    { n: 3, text: 'HP +6%', apply: b => { b.hpPct += 0.06; } },
    { n: 5, text: 'ดาเมจคริ +15% และชาร์จพลัง +10%', apply: b => { b.critDmg += 0.15; b.energyGain += 0.10; } }] },
  // GDD ch.12: dragon 3 = damage vs bosses (+12% in the GDD; trimmed to +5%, burn tiers 20/25 -> 10/15, after balance sims)
  { family: 'dragon', name: 'สายเลือดมังกร', icon: '🐉', tiers: [
    { n: 2, text: 'ATK +3% และไฟลุกแรงขึ้น 10%', apply: b => { b.atkPct += 0.03; b.burnDmg += 0.10; } },
    { n: 3, text: 'ดาเมจใส่บอส +5%', apply: b => { b.bossDmg += 0.05; } },
    { n: 5, text: 'ไฟลุกแรงขึ้นอีก 15%', apply: b => { b.burnDmg += 0.15; } }] },
];

export interface ActiveSynergy { def: SynergyDef; count: number; tiers: SynTier[]; next?: SynTier }

export function activeSynergies(classIds: string[]): ActiveSynergy[] {
  const counts = new Map<string, number>();
  for (const c of classIds) { const f = CLASSES[c]?.family; if (f) counts.set(f, (counts.get(f) ?? 0) + 1); }
  return SYNERGIES.filter(d => (counts.get(d.family) ?? 0) > 0).map(def => {
    const count = counts.get(def.family)!;
    return { def, count, tiers: def.tiers.filter(t => count >= t.n), next: def.tiers.find(t => count < t.n) };
  }).sort((a, b) => b.tiers.length - a.tiers.length || b.count - a.count);
}

export function applySynergies(b: Bonus, classIds: string[]) {
  for (const a of activeSynergies(classIds)) for (const t of a.tiers) t.apply(b);
}
