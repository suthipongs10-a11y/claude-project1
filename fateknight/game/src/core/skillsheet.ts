/**
 * Skill sheet (หน้าสกิล): what a knight's skill and ultimate do, with the real numbers.
 *
 * Every number is computed from a battle Unit built by the normal createBattle path (the same stats,
 * gear, Fate, awakening and rarity power the fight uses) and from the same SkillDef the engine reads
 * (core/battle.ts skillOf), with the engine's own formulas: so the page cannot drift from the sim.
 * Damage is shown before the target's armour / resist (it depends on who is hit).
 */
import { COOLDOWN_SEC, createBattle, skillOf, STATUS_SEC, type PartyMember, type Unit } from './battle';
import { MINIONS, type Effect, type EncounterDef, type SkillDef } from './data';
import { effectText, TARGET_TH } from './guide';
import { SKILL_TH } from '../scenes/barks';

const NO_FOES: EncounterDef = { id: 'SHEET', slots: [null, null, null, null, null] };

/** the knight as the engine would field it (slot 0, alone: no team synergy) */
export function sheetUnit(m: PartyMember): Unit {
  return createBattle([{ ...m, slot: 0 }], NO_FOES, 1, 'sheet').units[0];
}

export interface SheetLine { text: string; num?: string }
export interface SkillSheet {
  def: SkillDef;
  /** Thai name (and the English one under it) */
  nameTh: string;
  ultimate: boolean;
  target: string;
  /** cooldown / energy, when it is used */
  timing: string[];
  lines: SheetLine[];
}

const n = (x: number) => Math.round(x).toLocaleString('en-US');
/** one decimal, without a trailing .0 */
const f1 = (x: number) => String(Math.round(x * 10) / 10);
/** the shared multiplier a skill (not a basic) gets from rarity, plus awakening on ultimates (battle.ts hit / heal / barrier) */
function skillMul(u: Unit, def: SkillDef) {
  return (1 + (u.mod.skill ?? 0)) * (def.ultimate && u.mod.ult ? 1 + u.mod.ult : 1);
}

/** the numbers behind one effect line (undefined when the effect has none worth showing) */
export function effectNumbers(u: Unit, def: SkillDef, e: Effect): string | undefined {
  const mul = skillMul(u, def);
  switch (e.kind) {
    case 'damage': {
      const atk = e.type === 'magic' ? u.matk : u.patk;
      // battle.ts hit(): atk x coef x crit x mods, mods = rng 0.95..1.05 x skill power (x awakening on ultimates)
      const lo = Math.max(1, Math.floor(atk * e.coef * 0.95 * mul)), hi = Math.max(1, Math.floor(atk * e.coef * 1.05 * mul));
      const crit = 1.5 + u.mod.critDmg;
      const hits = e.hits && e.hits > 1 ? ` x${e.hits} ครั้ง` : '';
      return `≈ ${n(lo)}–${n(hi)}${hits} ต่อเป้า (คริ ${n(lo * crit)}–${n(hi * crit)}) ก่อนหักเกราะ`;
    }
    case 'heal': {
      const amt = Math.floor((u.healer ? u.matk * 1.6 : 10 + 2 * u.wis) * e.coef * (1 + u.mod.heal) * mul);
      return `ฟื้น ≈ ${n(amt)} HP ต่อคน`;
    }
    case 'barrier':
      if (e.ofCaster) return `โล่ ≈ ${n(Math.floor(u.maxHp * e.pctMaxHp * mul))} ต่อคน`;
      return mul !== 1 ? `รวมพลังสกิล: ${(e.pctMaxHp * mul * 100).toFixed(1)}% ของ HP สูงสุดของผู้รับ` : undefined;
    case 'status': {
      if (e.status === 'doom') return `≈ ${n(Math.floor(u.patk * (e.coef ?? 1)))} ก่อนหักเกราะ`;
      if (e.status === 'burn' || e.status === 'poison') {
        const pow = Math.floor(u.patk * 0.25 * (e.status === 'burn' ? 1 + (u.mod.burnDmg ?? 0) : 1));
        const st = e.stacks ?? 1;
        return `≈ ${n(Math.max(1, Math.floor(pow * st / 2)))} ต่อวินาที (ทับได้ 3 ชั้น)`;
      }
      return undefined;
    }
    case 'buff':
      if (e.buff === 'vigil' || e.buff === 'riposte') return `สวนกลับ ≈ ${n(Math.floor(u.patk * e.pct))} ก่อนหักเกราะ`;
      if (e.buff === 'regen') return `≈ ${n(Math.floor(u.maxHp * e.pct))} HP ต่อวินาที บนตัวเอง${(e.to ?? def.target) === 'self' ? '' : ' (คนอื่นคิดจาก HP สูงสุดของเขาเอง)'}`;
      return undefined;
    case 'energy': return `+${Math.round(e.amount * (1 + (u.mod.skill ?? 0)))} พลัง`;
    case 'summon': {
      const m = MINIONS[e.minion];
      return `${m?.nameTh ?? 'ลูกสมุน'}: HP ≈ ${n(Math.floor(u.maxHp * e.hpPct))} • โจมตี ≈ ${n(Math.floor(Math.max(u.patk, u.matk) * e.atkPct))}`;
    }
    case 'selfCost': return `เสีย ≈ ${n(Math.floor(u.maxHp * e.pctMaxHp))} HP`;
    case 'legend': {
      // a legend's blow is the caster's own best attack (battle.ts legendMove)
      if (e.legend === 'bone_king') return `โครงกระดูก: HP ≈ ${n(Math.floor(u.maxHp * (e.pct ?? 0.22)))} • โจมตี ≈ ${n(Math.floor(Math.max(u.patk, u.matk) * (e.coef ?? 0.45)))} ตัวละ`;
      if (e.legend === 'shadow_self') return `เงาตีแรง ${Math.round((e.coef ?? 1) * 100)}% ของสกิลปกติ${e.pct ? ` · โล่ ${Math.round(e.pct * 100)}%` : ''}`;
      if (!e.coef) return undefined;
      const atk = Math.max(u.patk, u.matk), lo = Math.floor(atk * e.coef * 0.95 * mul), hi = Math.floor(atk * e.coef * 1.05 * mul);
      return `≈ ${n(lo)}–${n(hi)} ต่อเป้า ก่อนหักเกราะ`;
    }
    case 'detonate': return `≈ ${n(Math.floor(u.matk * e.coef * mul))} ต่อเป้า ก่อนหักต้านเวท`;
    default: return undefined;
  }
}

/** the sheet of one skill as `u` would cast it (`def` defaults to the engine's own: its skill-tree variant if any) */
export function skillSheet(u: Unit, id: string, def: SkillDef = skillOf(u, id)): SkillSheet {
  const timing: string[] = [];
  if (def.ultimate) {
    const g = 1 + u.mod.energy;
    timing.push('ท่าไม้ตาย • ใช้เมื่อพลังเต็ม 100');
    timing.push(`ชาร์จ +${f1(3 * g)}/วิ • +${f1(10 * g)} ต่อการโจมตีปกติ • +${f1(4 * g)} เมื่อโดนตี` + (u.energy ? ` • เริ่มศึกที่ ${u.energy}` : ''));
  } else {
    const cd = def.cooldown * COOLDOWN_SEC * (1 - u.mod.cdr);
    timing.push(`คูลดาวน์ ${cd.toFixed(1)} วิ`);
    if (def.when === 'ally_hurt') timing.push('ใช้เมื่อมีเพื่อน HP ต่ำกว่า 70%');
    if (def.when === 'no_minion') timing.push('ใช้เมื่อยังไม่มีลูกสมุนของตัวเอง (สัตว์ใหญ่จากท่าไม้ตายไม่นับ)');
  }
  return {
    def,
    nameTh: def.nameTh ?? SKILL_TH[id] ?? def.name,
    ultimate: !!def.ultimate,
    target: TARGET_TH[def.target],
    timing,
    lines: def.effects.map(e => ({ text: effectText(e), num: effectNumbers(u, def, e) })),
  };
}

/** status / buff durations in seconds (for tests and the branch cards) */
export const turnsSec = (turns: number) => turns * STATUS_SEC;
