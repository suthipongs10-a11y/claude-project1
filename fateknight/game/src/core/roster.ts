/**
 * The owner's 60 painted creatures as game content (HANDOFF 9.14): 30 big bosses, 14 mini bosses and 16 floor chiefs, and
 * the retinue minions made from the same art. Everything here is built from the table in rosterNames.ts by a handful
 * of move forms and eight big-boss kit templates; core/data.ts merges the result into ENEMIES / SKILLS / MINIONS /
 * ENCOUNTERS / CHIEFS. Pure data, no randomness, nothing here reads the clock or the renderer.
 */
import type { Effect, Element, EncounterDef, EnemyDef, MinionDef, SkillDef } from './data';
import { BIG_ORDER, CHIEF_RING, CREATURES, MINI_ORDER, type Creature } from './rosterNames';
import { PW } from './rosterTune';

export { BIG_ORDER, CHIEF_RING, MINI_ORDER };
export const creature = (n: number): Creature => CREATURES.find(c => c.n === n)!;
const nn = (n: number) => String(n).padStart(2, '0');
export const rosterSprite = (n: number) => `b_new${nn(n)}`;
export const bigId = (n: number) => `B_N${nn(n)}`;
export const chiefId = (n: number) => `CH_N${nn(n)}`;
export const minionId = (n: number) => `M_N${nn(n)}`;
export const bigEnc = (n: number) => `N${nn(n)}_BIG`;
export const miniEnc = (n: number) => `N${nn(n)}_MINI`;

// ---------------------------------------------------------------- elements
interface Rider { fx: SkillDef['fx']; dot: Effect[]; sig: Effect[]; th: string }
const st = (status: Extract<Effect, { kind: 'status' }>['status'], turns: number, more: Partial<Extract<Effect, { kind: 'status' }>> = {}): Effect => ({ kind: 'status', status, turns, ...more });
export const RIDERS: Record<Element, Rider> = {
  fire: { fx: 'heavy', dot: [st('burn', 2, { stacks: 1, coef: 0.45 })], sig: [st('burn', 2, { stacks: 1, coef: 0.45 })], th: 'ติดไฟ' },
  ice: { fx: 'rune', dot: [st('chill', 1, { stacks: 1 })], sig: [st('chill', 1, { stacks: 1 }), st('freeze', 0.34, { chance: 0.3 })], th: 'เยือกแข็ง' },
  wind: { fx: 'slash', dot: [st('slow', 2)], sig: [{ kind: 'push', px: 30 }], th: 'ถูกลมพัดกระเด็น' },
  water: { fx: 'poison', dot: [st('slow', 2)], sig: [st('weaken', 2)], th: 'อ่อนแรง' },
  lightning: { fx: 'holy', dot: [st('stun', 0.34, { chance: 0.3 })], sig: [st('slow', 2)], th: 'ช็อต' },
  earth: { fx: 'heavy', dot: [st('sunder', 3)], sig: [{ kind: 'push', px: 24 }], th: 'เกราะแตก' },
  dark: { fx: 'dark', dot: [st('curse', 2)], sig: [st('curse', 3)], th: 'ถูกสาป' },
  nature: { fx: 'poison', dot: [st('poison', 3, { stacks: 1 })], sig: [st('poison', 3, { stacks: 1 }), st('slow', 2)], th: 'ติดพิษ' },
};
type Skill = Omit<SkillDef, 'id' | 'name'>;
const phys = (coef: number, more: Partial<Extract<Effect, { kind: 'damage' }>> = {}): Effect => ({ kind: 'damage', coef, type: 'physical', ...more });
const mag = (coef: number, more: Partial<Extract<Effect, { kind: 'damage' }>> = {}): Effect => ({ kind: 'damage', coef, type: 'magic', ...more });
const STUN = st('stun', 0.34);
interface Ctx { r: Rider; ret: string[]; id: string; n: number }

// ---------------------------------------------------------------- move forms
const FORMS: Record<string, (c: Ctx) => Skill> = {
  cleave: c => ({ target: 'enemy_front', cooldown: 0, anim: 'attack', fx: 'slash', effects: [phys(1.1), ...c.r.dot] }),
  bolt: c => ({ target: 'enemy_front', cooldown: 0, anim: 'cast', fx: c.r.fx, effects: [mag(1.15), ...c.r.dot] }),
  rend: c => ({ target: 'enemy_front', cooldown: 0, anim: 'leap', fx: 'heavy', dash: true, effects: [phys(1.5), st('weaken', 2), ...c.r.dot.slice(0, 0)] }),
  rowF: c => ({ target: 'enemy_row_front', cooldown: 0, anim: 'cast', fx: c.r.fx, anyRange: true, tele: 1.4, effects: [phys(1.3), ...c.r.dot] }),
  rowB: c => ({ target: 'enemy_row_back', cooldown: 0, anim: 'cast', fx: c.r.fx, anyRange: true, tele: 1.4, effects: [mag(1.25), ...c.r.dot] }),
  lance: c => ({ target: 'enemy_back', cooldown: 0, anim: 'cast', fx: c.r.fx, anyRange: true, tele: 1.3, effects: [phys(1.6), ...c.r.dot] }),
  quake: c => ({ target: 'enemy_around', radius: 100, cooldown: 0, anim: 'power', fx: 'heavy', anyRange: true, tele: 1.3, pose: 'stomp',
    effects: [phys(1.1), STUN, { kind: 'push', px: 26 }, ...c.r.dot.slice(0, 1)] }),
  slam: c => ({ target: 'enemy_around', radius: 115, cooldown: 0, anim: 'power', fx: c.r.fx, anyRange: true, tele: 1.6, pose: 'stomp',
    effects: [mag(1.0), STUN, ...c.r.sig] }),
  slamS: c => ({ target: 'enemy_around', radius: 100, cooldown: 0, anim: 'power', fx: c.r.fx, anyRange: true, tele: 1.3, pose: 'stomp',
    effects: [mag(0.9), STUN, ...c.r.sig] }),
  spell: c => ({ target: 'enemy_all', cooldown: 0, anim: 'cast', fx: c.r.fx, anyRange: true, tele: 1.8, pose: 'roar',
    effects: [mag(0.7), ...c.r.dot, st('stun', 0.34, { chance: 0.35 })] }),
  phase: c => ({ target: 'enemy_all', cooldown: 0, anim: 'cast', fx: c.r.fx, anyRange: true, tele: 1.8, pose: 'roar',
    effects: [mag(0.9), ...c.r.dot, ...c.r.sig.filter(e => e.kind !== 'push')] }),
  dive: c => ({ target: 'enemy_back', cooldown: 0, anim: 'leap', fx: 'bite', leapTo: true, effects: [phys(1.3), st('weaken', 2), ...c.r.dot.slice(0, 0)] }),
  hook: () => ({ target: 'enemy_back', cooldown: 0, anim: 'cast', fx: 'heavy', anyRange: true, tele: 1.2, effects: [phys(0.8), { kind: 'pull' }] }),
  hunt: c => ({ target: 'enemy_any_lowest', cooldown: 0, anim: 'cast', fx: c.r.fx, anyRange: true, tele: 1.5, pose: 'roar', chain: { n: 3, gap: 0.3 },
    effects: [mag(0.85), ...c.r.dot.slice(0, 1)] }),
  strip: () => ({ target: 'enemy_front', cooldown: 0, anim: 'power', fx: 'heavy', tele: 1.2, effects: [phys(1.3), { kind: 'strip' }] }),
  drain: () => ({ target: 'enemy_any_lowest', cooldown: 0, anim: 'leap', fx: 'bite', leapTo: true, effects: [phys(1.4, { drain: 0.5 })] }),
  curse: () => ({ target: 'enemy_any_lowest', cooldown: 0, anim: 'cast', fx: 'dark', anyRange: true, tele: 1.4, effects: [mag(0.8), st('doom', 4, { coef: 1.0 })] }),
  gag: () => ({ target: 'enemy_row_back', cooldown: 0, anim: 'cast', fx: 'rune', anyRange: true, tele: 1.3, effects: [mag(0.7), st('silence', 2)] }),
  summon: c => ({ target: 'self', cooldown: 0, anim: 'cast', fx: 'dark', tele: 1.2, pose: 'roar',
    effects: c.ret.flatMap(m => [{ kind: 'summon', minion: m, hpPct: 0.04, atkPct: 0.3, sec: 40 } as Effect]) }),
  ward: () => ({ target: 'self', cooldown: 0, anim: 'guard', fx: 'shield', tele: 1.1, effects: [{ kind: 'barrier', pctMaxHp: 0.05 }, { kind: 'buff', buff: 'guard', pct: 0.2, turns: 2 }] }),
  mirror: () => ({ target: 'self', cooldown: 0, anim: 'guard', fx: 'shield', tele: 1.1, effects: [{ kind: 'buff', buff: 'reflect', pct: 0.35, turns: 4 }, { kind: 'barrier', pctMaxHp: 0.04 }] }),
  rally: () => ({ target: 'self', cooldown: 0, anim: 'cast', fx: 'rune', tele: 1.1, pose: 'roar', effects: [{ kind: 'rally', per: 0.07, max: 0.35, turns: 4 }] }),
  pledge: c => ({ target: 'self', cooldown: 0, anim: 'cast', fx: 'dark', tele: 1.2, effects: [{ kind: 'pledge', pctMaxHp: 0.1, sec: 10, penalty: `${c.id}_F`, heal: 0.06 }] }),
  pledgeF: () => ({ target: 'enemy_all', cooldown: 0, anim: 'power', fx: 'dark', anyRange: true, tele: 1.6, effects: [mag(1.0), st('curse', 3)] }),
  enrAround: c => ({ target: 'enemy_around', radius: 140, cooldown: 0, anim: 'power', fx: c.r.fx, anyRange: true, tele: 1.8, pose: 'stomp',
    effects: [phys(1.6), STUN, { kind: 'push', px: 30 }, ...c.r.dot] }),
  enrChain: c => ({ target: 'enemy_any_lowest', cooldown: 0, anim: 'cast', fx: c.r.fx, anyRange: true, tele: 2.0, pose: 'roar', chain: { n: 5, gap: 0.3 },
    effects: [mag(1.0), st('stun', 0.34, { chance: 0.5 })] }),
  enrAll: c => ({ target: 'enemy_all', cooldown: 0, anim: 'cast', fx: c.r.fx, anyRange: true, tele: 2.0, pose: 'roar',
    effects: [mag(1.1), ...c.r.dot, ...c.r.sig.filter(e => e.kind !== 'push'), st('stun', 0.34, { chance: 0.4 })] }),
};

// ---------------------------------------------------------------- big boss templates
interface Arch { hp: number; atk: number; armor: number; resist: number; speed: number; agi: number; every: number;
  slots: [string, string, string, [string, string], [string, string]]; enr: string; leech?: number; hasten: number;
  /** what the climb screen tells the player to do */
  counter: string }
export const ARCH: Record<string, Arch> = {
  A: { hp: 760, atk: 96, armor: 30, resist: 24, speed: 58, agi: 8, every: 3.2, hasten: 0.88, slots: ['cleave', 'rowF', 'slam', ['strip', 'lance'], ['quake', 'hunt']], enr: 'enrAround',
    counter: 'ตัวหนักที่เน้นทุบ: ขยับออกจากวงแดงตอนมันง้างค้อน แล้วรีบอัดตอนมันหยุดหายใจ — ยืนชิดกันจะโดนทั้งทีม' },
  B: { hp: 600, atk: 82, armor: 20, speed: 70, resist: 22, agi: 14, every: 2.3, hasten: 0.9, slots: ['rend', 'dive', 'slam', ['hook', 'drain'], ['hunt', 'rowB']], enr: 'enrChain',
    counter: 'นักโฉบที่ตีถี่: โจมตีแนวหลังเป็นหลัก — แนวหน้าต้องมีโล่ดูดดาเมจ และอย่าปล่อยให้คนเลือดน้อยโดดเดี่ยว' },
  C: { hp: 720, atk: 54, armor: 24, resist: 26, speed: 56, agi: 8, every: 3.2, hasten: 0.88, slots: ['cleave', 'summon', 'slam', ['ward', 'rally'], ['lance', 'hunt']], enr: 'enrAll',
    counter: 'ผู้เรียกบริวาร: ตัวมันเองตีไม่แรง แต่บริวารที่ถูกเรียกออกมาเยอะมาก — เก็บบริวารก่อนหรือใช้สกิลกวาดพื้นที่' },
  D: { hp: 640, atk: 76, armor: 22, speed: 62, resist: 30, agi: 10, every: 3.0, hasten: 0.88, slots: ['cleave', 'mirror', 'slam', ['lance', 'rowB'], ['spell', 'hunt']], enr: 'enrAround',
    counter: 'ตัวสะท้อน: ตอนมันยกกระจกอย่าอัดแรง ๆ — ดาเมจจะสะท้อนกลับ รอให้โล่หมดเวลาแล้วค่อยระเบิดสกิล' },
  E: { hp: 720, atk: 78, armor: 28, speed: 56, resist: 24, agi: 8, every: 3.2, hasten: 0.88, slots: ['cleave', 'spell', 'slam', ['rowF', 'strip'], ['quake', 'lance']], enr: 'enrAround',
    counter: 'จังหวะระฆัง: มันตีทั้งทีมเป็นจังหวะ — เตรียมฮีลและโล่ล่วงหน้า แล้วพุ่งเข้าตีตอนมันง้างท่าใหญ่' },
  F: { hp: 650, atk: 80, armor: 22, speed: 62, resist: 28, agi: 10, every: 3.0, hasten: 0.88, slots: ['cleave', 'drain', 'slam', ['curse', 'gag'], ['lance', 'hunt']], enr: 'enrAll', leech: 0.15,
    counter: 'ผู้สาปและดูดเลือด: ยิ่งปล่อยนานมันยิ่งฟื้น — ต้องรวมดาเมจให้ไว และเอาคำสาป doom ออกก่อนเวลาหมด' },
  G: { hp: 780, atk: 70, armor: 34, speed: 54, resist: 30, agi: 8, every: 3.3, hasten: 0.88, slots: ['cleave', 'ward', 'slam', ['pledge', 'mirror'], ['rowF', 'rally']], enr: 'enrAll',
    counter: 'ผู้พิทักษ์เกราะหนา: ตีธรรมดาแทบไม่เข้า — ใช้สกิลเจาะเกราะ และทุบโล่ที่มันยกก่อนหมดเวลา' },
  H: { hp: 600, atk: 74, armor: 18, speed: 60, resist: 42, agi: 10, every: 3.0, hasten: 0.88, slots: ['bolt', 'spell', 'slam', ['hunt', 'lance'], ['rowB', 'curse']], enr: 'enrChain',
    counter: 'จอมเวทต้านเวท: เวทมนตร์แทบไม่เข้า — ใช้ดาเมจกายภาพ และหลบวงแดงตอนมันร่ายท่าใหญ่' },
};
export const ARCH_TH: Record<string, string> = { A: 'ตัวทุบ', B: 'นักโฉบ', C: 'ผู้เรียกบริวาร', D: 'ตัวสะท้อน', E: 'จังหวะระฆัง', F: 'ผู้สาป', G: 'ผู้พิทักษ์', H: 'จอมเวท' };

const split = (s: string) => { const [th, en] = s.split('|'); return { th, en }; };
const full = (c: Creature) => ({ th: `${c.kTh} ${c.pTh}`, en: `${c.pEn}, the ${c.kEn}` });

/** the retinue minion of a creature: a guard that draws blows when it stands first in a retinue, a ranged one for the rest */
const RANGED = new Set([18, 22, 60, 52, 19, 31, 53, 37, 57, 51, 10]);
const GUARD = new Set(CREATURES.filter(c => c.role === 'big').map(c => c.ret![0]));
function minionOf(c: Creature): MinionDef {
  const ranged = RANGED.has(c.n);
  const w = Math.round(c.w * 0.3 * 0.2);
  return { id: minionId(c.n), name: c.kEn, nameTh: c.kTh, sprite: rosterSprite(c.n), basic: ranged ? 'E_BACKSHOT' : 'BASIC_MELEE', speed: ranged ? 60 : 62, agi: ranged ? 9 : 10,
    bodyW: Math.max(9, w + 7), max: 6, teamMax: 6, byBoss: true, ...(ranged ? { reach: 210 } : {}), ...(GUARD.has(c.n) ? { taunt: true, tough: 1 } : {}),
    look: { scale: 0.3 } };
}

export interface Roster {
  enemies: Record<string, EnemyDef>;
  skills: Record<string, SkillDef>;
  minions: Record<string, MinionDef>;
  encounters: EncounterDef[];
  skillTh: Record<string, string>;
  /** chiefs for the CHIEFS table (core/data.ts) */
  chiefs: { id: string; n: number; name: string; nameTh: string; scale: number; skills: string[] }[];
  /** per creature: element and the kit's move ids, for the previews and the effects */
  kits: Record<number, string[]>;
}
const PW1 = { hp: 1, atk: 1 };
const rankOf = (n: number) => BIG_ORDER.indexOf(n);

export function buildRoster(enrageAt: number): Roster {
  const enemies: Record<string, EnemyDef> = {}, skills: Record<string, SkillDef> = {}, minions: Record<string, MinionDef> = {};
  const encounters: EncounterDef[] = [], skillTh: Record<string, string> = {}, kits: Record<number, string[]> = {};
  const chiefs: Roster['chiefs'] = [];
  const add = (id: string, nameStr: string, s: Skill) => {
    const { th, en } = split(nameStr);
    skills[id] = { id, name: en, ...s };
    skillTh[id] = th;
  };
  // a minion exists only for a creature that stands in a retinue or is called (the others are bosses / chiefs in their own right)
  const USED = new Set(CREATURES.flatMap(c => c.ret ?? []));
  for (const c of CREATURES) if (USED.has(c.n)) minions[minionId(c.n)] = minionOf(c);
  for (const c of CREATURES) {
    const r = RIDERS[c.el];
    const f = full(c);
    const pw = PW[c.n] ?? PW1;
    if (c.role === 'big') {
      const a = ARCH[c.arch];
      const ret = c.ret!.map(minionId);
      const ctx = (i: number): Ctx => ({ r, ret, id: `N${nn(c.n)}_${i}`, n: c.n });
      const forms = [a.slots[0], a.slots[1], a.slots[2], a.slots[3][(c.v ?? 0) & 1], a.slots[4][((c.v ?? 0) >> 1) & 1], 'phase', a.enr];
      const ids = forms.map((_, i) => `N${nn(c.n)}_${i}`);
      forms.forEach((fm, i) => add(ids[i], c.sk[i], FORMS[fm](ctx(i))));
      if (forms.includes('pledge')) add(`N${nn(c.n)}_${forms.indexOf('pledge')}_F`, `ริบวิญญาณ|Forfeit`, FORMS.pledgeF(ctx(0)));
      kits[c.n] = ids;
      const call = (m: string) => ({ minion: m, n: 2, hp: 0.05, atk: 0.35, sec: 40 });
      enemies[bigId(c.n)] = {
        id: bigId(c.n), name: f.en, nameTh: f.th, hp: a.hp, atk: a.atk, armor: a.armor, speed: a.speed, dex: 13, agi: a.agi, resist: a.resist,
        range: 'melee', skills: [], basic: 'BASIC_MELEE', sprite: rosterSprite(c.n), boss: true, bodyW: 20, element: c.el,
        pattern: { skill: ids[0], every: a.every, first: 3, cycle: [ids[0], ids[1], ids[2], ids[3], ids[4]] },
        retinue: [{ minion: ret[0], hp: 0.04, atk: 0.12 }, { minion: ret[1], hp: 0.025, atk: 0.16 }],
        phases: [
          { at: 0.6, skill: ids[5], hasten: a.hasten, name: split(c.sk[5]).th, ...(a.leech ? { leech: a.leech } : {}), call: call(ret[0]) },
          { at: enrageAt, skill: ids[6], hasten: Math.min(0.95, a.hasten + 0.04), name: split(c.sk[6]).th, enrage: 0.3, leech: 0.3, call: call(ret[1]),
            cycle: [ids[0], ids[1], ids[2], ids[3], ids[4], ids[6]] },
        ],
        look: { scale: +(0.64 + 0.22 * Math.max(0, rankOf(c.n)) / 29).toFixed(3) },
        pw: { ...pw },
      };
      enemies[bigId(c.n)].bodyW = Math.min(36, Math.max(16, Math.round(c.w * enemies[bigId(c.n)].look!.scale * 0.2)));
      encounters.push({ id: bigEnc(c.n), slots: [bigId(c.n), null, null, null, null] });
    } else if (c.role === 'mini') {
      const sty = c.arch as 'B' | 'C' | 'T';
      const s1 = sty === 'B' ? 'rowF' : sty === 'C' ? 'lance' : 'dive';
      const forms = [sty === 'C' ? 'bolt' : 'cleave', s1, 'slamS', 'phase'];
      const ids = forms.map((_, i) => `N${nn(c.n)}_${i}`);
      forms.forEach((fm, i) => add(ids[i], c.sk[i], FORMS[fm]({ r, ret: [], id: ids[i], n: c.n })));
      kits[c.n] = ids;
      const m = c.ret!.map(minionId);
      enemies[bigId(c.n)] = {
        id: bigId(c.n), name: f.en, nameTh: f.th, hp: sty === 'B' ? 600 : sty === 'C' ? 520 : 540, atk: sty === 'B' ? 62 : sty === 'C' ? 66 : 60,
        armor: 22, speed: sty === 'T' ? 70 : 62, dex: 12, agi: 10, resist: 20, range: 'melee', skills: [], basic: 'BASIC_MELEE', sprite: rosterSprite(c.n),
        boss: true, element: c.el, bodyW: Math.round(c.w * 0.6 * 0.2),
        pattern: { skill: ids[0], every: 3, first: 3, cycle: [ids[0], ids[1], ids[2], ids[0], ids[1], ids[2]] },
        phases: [{ at: 0.5, skill: ids[3], hasten: 0.9, name: split(c.sk[3]).th, call: { minion: m[0], n: 2, hp: 0.05, atk: 0.3, sec: 40 } }],
        look: { scale: 0.6 }, pw: { ...pw },
      };
      encounters.push({ id: miniEnc(c.n), slots: [bigId(c.n), null, null, null, null] });
    } else {
      const g = c.arch;
      const base = g === 'G' ? { hp: 200, atk: 22, armor: 28, resist: 14, speed: 50, agi: 6, dex: 9 }
        : g === 'B' ? { hp: 100, atk: 30, armor: 8, resist: 6, speed: 74, agi: 14, dex: 12 }
          : { hp: 90, atk: 22, armor: 6, resist: 14, speed: 60, agi: 9, dex: 12 };
      const ids = [`CH_N${nn(c.n)}_0`, `CH_N${nn(c.n)}_1`];
      if (g === 'G') {
        add(ids[0], c.sk[0], { target: 'enemy_around', radius: 90, cooldown: 7, windup: 0.8, anim: 'power', fx: r.fx, anyRange: true, effects: [phys(1.0), STUN, { kind: 'push', px: 20 }, ...r.dot.slice(0, 1)] });
        add(ids[1], c.sk[1], { target: 'self', cooldown: 14, anim: 'guard', fx: 'shield', windup: 0.5, effects: [{ kind: 'barrier', pctMaxHp: 0.04 }] });
      } else if (g === 'B') {
        add(ids[0], c.sk[0], { target: 'enemy_front', cooldown: 3, windup: 0.35, anim: 'attack', fx: 'slash', effects: [phys(1.3), ...r.dot] });
        add(ids[1], c.sk[1], { target: 'self', cooldown: 10, anim: 'cast', fx: 'rune', windup: 0.6, effects: [{ kind: 'rally', per: 0.05, max: 0.2, turns: 4 }] });
      } else {
        add(ids[0], c.sk[0], { target: 'enemy_any_lowest', cooldown: 5, windup: 0.5, anim: 'cast', fx: r.fx, anyRange: true, effects: [mag(1.3), ...r.dot] });
        add(ids[1], c.sk[1], { target: 'enemy_all', cooldown: 9, windup: 0.8, anim: 'cast', fx: r.fx, anyRange: true, effects: [mag(0.5), st('slow', 2)] });
      }
      const sc = 0.5;
      enemies[chiefId(c.n)] = {
        id: chiefId(c.n), name: `Chief ${c.kEn}`, nameTh: `หัวหน้า${c.kTh}`, ...base, range: g === 'R' ? 'ranged' : 'melee', skills: ids,
        basic: g === 'R' ? 'E_BACKSHOT' : 'BASIC_MELEE', sprite: rosterSprite(c.n), chief: true, element: c.el, look: { scale: sc },
        bodyW: Math.round(c.w * sc * 0.11 * 2),
      };
      chiefs.push({ id: chiefId(c.n), n: c.n, name: `Chief ${c.kEn}`, nameTh: `หัวหน้า${c.kTh}`, scale: sc, skills: ids });
    }
  }
  return { enemies, skills, minions, encounters, skillTh, chiefs, kits };
}
