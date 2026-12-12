/**
 * The team rosters the balance audit fields (docs/BALANCE_AUDIT_TH.md): the owner's "immortal bruiser" (tanky knights
 * with life-steal gear) in a few forms, and one team per archetype the owner asked about. Classes were chosen from
 * `npm run audit-facts -- counters` (which classes carry which tools). `plans` = the gear plan per member (undefined =
 * by role: tank / dps / caster / support, scripts/auditLib.ts planFor).
 */
import type { Plan } from './auditLib';

export interface TeamDef { id: string; th: string; ids: string[]; plans?: (Plan | undefined)[] }
const all = (p: Plan) => [p, p, p, p, p];

export const BRUISERS: TeamDef[] = [
  // the five highest VIT+DEF classes that are not the same family twice too often, all on life-steal gear
  { id: 'bruiserTank', th: 'แทงก์เลือดหนา 5 ตัว + ดูดเลือด', ids: ['K012', 'K088', 'K003', 'K175', 'K020'], plans: all('bruiser') },
  // dark family: life steal from the 2/3-piece synergy (+8%) and skill drain, on top of the gear
  { id: 'bruiserDark', th: 'สายมืด 5 ตัว + ดูดเลือด', ids: ['K043', 'K042', 'K044', 'K041', 'K050'], plans: all('bruiser') },
  // two life-steal tanks in front, three dark drainers
  { id: 'bruiserMix', th: 'แทงก์ 2 + สายมืดดูดเลือด 3', ids: ['K012', 'K088', 'K043', 'K044', 'K042'], plans: all('bruiser') },
  // guardian 5: the family synergy at 5 (armour, start barrier, HP)
  { id: 'bruiserGuard', th: 'ผู้พิทักษ์ 5 ตัว + ดูดเลือด', ids: ['K012', 'K003', 'K020', 'K011', 'K017'], plans: all('bruiser') },
];

export const ARCHETYPES: TeamDef[] = [
  { id: 'burst', th: 'ดาเมจระเบิด (กายภาพ)', ids: ['K177', 'K176', 'K002', 'K004', 'K132'] },
  { id: 'assassin', th: 'นักฆ่าเจาะแนวหลัง', ids: ['K071', 'K072', 'K079', 'K074', 'K093'] },
  { id: 'mageAoe', th: 'เวทหมู่', ids: ['K064', 'K035', 'K046', 'K155', 'K062'] },
  { id: 'control', th: 'ควบคุม/สตัน', ids: ['K065', 'K067', 'K056', 'K143', 'K164'] },
  { id: 'dot', th: 'พิษ/ไฟ (DoT)', ids: ['K076', 'K096', 'K098', 'K165', 'K051'] },
  { id: 'summoner', th: 'อัญเชิญ', ids: ['K111', 'K113', 'K114', 'K116', 'K120'] },
  { id: 'support', th: 'ซัพพอร์ต/ฮีล (ศักดิ์สิทธิ์)', ids: ['K031', 'K038', 'K034', 'K037', 'K039'] },
  { id: 'ranged', th: 'สายยิง', ids: ['K021', 'K022', 'K023', 'K025', 'K030'] },
  // the counter-kit team: every anti-heal / strip / armour-break class that fits in five
  { id: 'antiheal', th: 'ทีมตัดฮีล+ทลายเกราะ', ids: ['K065', 'K049', 'K106', 'K087', 'K177'] },
  // a "natural" balanced team: tank, bruiser, two damage, one healer
  { id: 'balanced', th: 'ทีมสมดุล (แทงก์-ดาเมจ-ฮีล)', ids: ['K003', 'K001', 'K021', 'K064', 'K031'] },
];

export const ALL_TEAMS = [...BRUISERS, ...ARCHETYPES];

/** the bruiserTank five with parts of the sustain taken away (what does the life steal itself add?) */
export const ABLATIONS: TeamDef[] = [
  { id: 'tankNoLs', th: 'แทงก์ 5 ตัวเดิม ไม่มีดูดเลือดเลย', ids: ['K012', 'K088', 'K003', 'K175', 'K020'], plans: all('noLs') },
  { id: 'darkDps', th: 'สายมืด 5 ตัวเดิม ใส่ของสายดาเมจ', ids: ['K043', 'K042', 'K044', 'K041', 'K050'] },
  { id: 'darkNoLs', th: 'สายมืด 5 ตัวเดิม ของถึกไม่มีดูดเลือด', ids: ['K043', 'K042', 'K044', 'K041', 'K050'], plans: all('noLs') },
  { id: 'martialLs', th: 'นักรบประชิด 5 ตัว (ไม่ใช่สายมืด) + ดูดเลือด', ids: ['K001', 'K004', 'K002', 'K177', 'K176'], plans: all('bruiser') },
  { id: 'tankNoSustain', th: 'แทงก์ 5 ตัวเดิม ไม่มีดูดเลือดและไม่มีฟื้น HP', ids: ['K012', 'K088', 'K003', 'K175', 'K020'], plans: all('noSustain') },
];
/** the summoner five with one knight swapped for a knight of the same role from another family (what carries it?) */
const SUMM = ['K111', 'K113', 'K114', 'K116', 'K120'];
const SWAP: Record<string, string> = { K111: 'K064', K113: 'K001', K114: 'K046', K116: 'K003', K120: 'K031' };
export const SUMMON_SWAPS: TeamDef[] = SUMM.map(k => ({ id: `summ-${k}`, th: `อัญเชิญ เปลี่ยน ${k} เป็น ${SWAP[k]}`, ids: SUMM.map(c => (c === k ? SWAP[k] : c)) }));
export const teamById = (id: string) => [...ALL_TEAMS, ...ABLATIONS, ...SUMMON_SWAPS].find(t => t.id === id)!;
