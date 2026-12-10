/**
 * Saved teams and team power. A saved team is a named copy of the five formation slots; loading one puts
 * those knights back in the same slots (knights that died or were retired since are left out). Team power
 * is the same number the power bar uses (core/powerCheck.ts), read from the battle the team would start.
 */
import { ENCOUNTERS } from '../core/data';
import { unitPower } from '../core/powerCheck';
import { createBattle } from '../core/battle';
import { bonusFor, canFight, gearFxFor, item, knight, type KnightRec, type Profile, type Result } from './profile';
import { nodeBattle, type RunMember, type RunState } from './tower';

export interface SavedTeam { name: string; slots: (string | null)[] }
export const TEAM_MAX = 6;
export const TEAM_NAME_MAX = 16;
const SLOTS = 5;

const ok = (msg?: string): Result => ({ ok: true, msg });
const fail = (msg: string): Result => ({ ok: false, msg });

export const savedTeams = (p: Profile): SavedTeam[] => p.teams ?? [];
const store = (p: Profile): SavedTeam[] => (p.teams ??= []);

/** plain one-line name: control characters out, trimmed, cut to length; empty becomes "ทีม N" */
export function teamName(raw: unknown, idx: number): string {
  // eslint-disable-next-line no-control-regex
  const s = (typeof raw === 'string' ? raw : '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  return [...s].slice(0, TEAM_NAME_MAX).join('') || `ทีม ${idx + 1}`;
}

/** save the formation as it stands into slot `idx` (an existing slot is overwritten; idx = count adds one) */
export function teamSave(p: Profile, idx: number, name?: string): Result {
  const list = store(p);
  if (!Number.isInteger(idx) || idx < 0 || idx > list.length || idx >= TEAM_MAX) return fail(`บันทึกได้สูงสุด ${TEAM_MAX} ทีม`);
  if (!p.formation.some(Boolean)) return fail('ยังไม่มีอัศวินในทีม');
  const slots = Array.from({ length: SLOTS }, (_, i) => p.formation[i] ?? null);
  const nm = teamName(name ?? list[idx]?.name, idx);
  list[idx] = { name: nm, slots };
  return ok(`บันทึก "${nm}" แล้ว`);
}

/** put saved team `idx` into the formation; knights no longer on the roster leave their slot empty */
export function teamLoad(p: Profile, idx: number): Result {
  if (p.run) return fail('จัดทีมระหว่างปีนหอคอยไม่ได้');
  const t = savedTeams(p)[idx];
  if (!t) return fail('ไม่พบทีมนี้');
  const seen = new Set<string>();
  const slots = Array.from({ length: SLOTS }, (_, i) => {
    const u = t.slots[i];
    if (!u || seen.has(u) || !knight(p, u)) return null;
    seen.add(u);
    return u;
  });
  if (!slots.some(Boolean)) return fail('อัศวินในทีมนี้ไม่อยู่แล้วทั้งหมด');
  const gone = t.slots.filter(Boolean).length - slots.filter(Boolean).length;
  for (let i = 0; i < SLOTS; i++) p.formation[i] = slots[i];
  return ok(`ใช้ "${t.name}" แล้ว` + (gone ? ` (อัศวิน ${gone} คนไม่อยู่แล้ว ช่องว่างไว้)` : ''));
}

export function teamDelete(p: Profile, idx: number): Result {
  const list = store(p);
  if (!list[idx]) return fail('ไม่พบทีมนี้');
  const [t] = list.splice(idx, 1);
  return ok(`ลบ "${t.name}" แล้ว`);
}

/** which saved team the formation matches right now (-1: none) */
export function activeTeam(p: Profile): number {
  return savedTeams(p).findIndex(t => Array.from({ length: SLOTS }, (_, i) => (t.slots[i] ?? null) === (p.formation[i] ?? null)).every(Boolean));
}

export interface TeamPower { total: number; by: Record<string, number>; fighters: number }

/**
 * Power of the knights in `slots` as they would enter a fight at full HP, with gear, Fate, research and
 * the team's own synergies. Knights who cannot fight (badly hurt) count as 0. Nothing is stored or run.
 */
export function teamPower(p: Profile, slots: (string | null)[] = p.formation): TeamPower {
  const members: RunMember[] = [];
  const seen = new Set<string>();
  slots.slice(0, SLOTS).forEach((uuid, slot) => {
    const k = uuid && !seen.has(uuid) ? knight(p, uuid) : undefined;
    if (k && canFight(k)) { seen.add(k.uuid); members.push({ uuid: k.uuid, slot, ddUsed: false, fallen: false }); }
  });
  const by: Record<string, number> = {};
  if (!members.length) return { total: 0, by, fighters: 0 };
  const run = { seed: 'power', floor: 1, base: 0, map: [], members, loot: undefined as never, items: [], log: [], boons: [] } as unknown as RunState;
  const s = nodeBattle(p, run, { kind: 'battle', enc: ENCOUNTERS[0].id });
  let total = 0;
  for (const u of s.units) {
    if (u.side !== 'p' || u.minion || !u.knightUuid) continue;
    const v = Math.round(unitPower(u));
    by[u.knightUuid] = v;
    total += v;
  }
  return { total, by, fighters: members.length };
}

const soloCache = new Map<string, { sig: string; v: number }>();

/**
 * One knight's own power at full HP (level, rarity, gear, Fate, skills, research), without team bonuses:
 * the number on every knight card. An injured knight keeps its number. Cached until something about the
 * knight, its gear or the research changes.
 */
export function knightPower(p: Profile, k: KnightRec): number {
  const gear = Object.values(k.gear).map(id => (id ? JSON.stringify(item(p, id) ?? id) : '')).join('|');
  const sig = `${JSON.stringify(k)}#${gear}#${JSON.stringify(p.research)}`;
  const hit = soloCache.get(k.uuid);
  if (hit && hit.sig === sig) return hit.v;
  if (soloCache.size > 600) soloCache.clear();
  const s = createBattle([{ knight: { ...k, life: 'healthy' } as KnightRec, slot: 0, bonus: bonusFor(p, k), gearFx: gearFxFor(p, k) }], ENCOUNTERS[0], 1, 'power');
  const u = s.units.find(x => x.side === 'p' && !x.minion);
  const v = u ? Math.round(unitPower(u)) : 0;
  soloCache.set(k.uuid, { sig, v });
  return v;
}
