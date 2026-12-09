/**
 * Awakening (profile side): a knight absorbs a duplicate of its own class to gain one star.
 *
 * Rules (shown in the knight's awakening tab):
 * - the material must be the same class; any rarity counts (a same-class duplicate is already
 *   rare: about 1 summon in 12 or more per class, and matching rarity too would leave high-rarity
 *   knights with no realistic way to awaken);
 * - the material must not be locked, the target must be below ★5, and no climb may be in progress;
 * - the next star's Gold (and from ★3 Fate Stones) is paid;
 * - the material leaves the roster for good: its gear goes back to the stash, its level and EXP are
 *   lost, it is taken out of the formation and the training sheets. It does not go to the crypt and
 *   gives no Legacy Soul (it was not lost in battle).
 */
import { CLASSES } from '../core/data';
import { AWAKEN_MAX, awakenOf, nextAwaken } from '../core/awakening';
import { knight, type KnightRec, type Profile, type Result } from './profile';

const fail = (msg: string): Result => ({ ok: false, msg });

/** same-class knights that could be absorbed into `uuid` (cheapest first: lowest rarity, then level) */
export function awakenMaterials(p: Profile, uuid: string): KnightRec[] {
  const k = knight(p, uuid);
  if (!k) return [];
  return p.roster.filter(m => m.uuid !== k.uuid && m.classId === k.classId)
    .sort((a, b) => a.rarity - b.rarity || a.level - b.level || awakenOf(a) - awakenOf(b) || a.uuid.localeCompare(b.uuid));
}

/** why `uuid` cannot absorb `mat` right now (mat omitted: why it cannot awaken at all); undefined = it can */
export function awakenBlock(p: Profile, uuid: string, mat?: string): string | undefined {
  const k = knight(p, uuid);
  if (!k) return 'ไม่พบอัศวิน';
  if (awakenOf(k) >= AWAKEN_MAX) return `ตื่นพลังครบ ${AWAKEN_MAX} ดาวแล้ว`;
  if (p.run) return 'ตื่นพลังระหว่างปีนหอคอยไม่ได้';
  if (p.train.battle) return 'มีการต่อสู้ในลานฝึกค้างอยู่';
  const step = nextAwaken(k)!;
  if (mat !== undefined) {
    const m = knight(p, mat);
    if (!m || m.uuid === k.uuid) return 'เลือกอัศวินที่จะดูดซับ';
    if (m.classId !== k.classId) return `ต้องเป็น${CLASSES[k.classId].nameTh}เหมือนกัน`;
    if (m.locked) return `${m.name} ถูกล็อกไว้ — ปลดล็อกก่อน`;
  } else if (!awakenMaterials(p, uuid).length) return `ยังไม่มี${CLASSES[k.classId].nameTh}ตัวซ้ำ — อัญเชิญเพิ่มเพื่อใช้ตื่นพลัง`;
  if (p.res.gold < step.gold) return `Gold ไม่พอ (มี ${p.res.gold} ต้องใช้ ${step.gold})`;
  if (p.res.fateStones < step.fateStones) return `Fate Stone ไม่พอ (มี ${p.res.fateStones} ต้องใช้ ${step.fateStones}) — ได้จากบอสครั้งแรกและทดสอบประจำตระกูล`;
  return undefined;
}

export function awaken(p: Profile, uuid: string, mat: string): Result {
  const why = awakenBlock(p, uuid, mat);
  if (why) return fail(why);
  const k = knight(p, uuid)!, m = knight(p, mat)!;
  const step = nextAwaken(k)!;
  p.res.gold -= step.gold;
  p.res.fateStones -= step.fateStones;
  const gear = Object.values(m.gear).filter(Boolean).length;
  m.gear = {}; // the items stay in p.items: back in the stash, unequipped
  p.roster = p.roster.filter(x => x.uuid !== m.uuid);
  p.formation = p.formation.map(f => (f === m.uuid ? null : f));
  const t = p.train;
  t.sparA = t.sparA.map(u => (u === m.uuid ? null : u));
  t.sparB = t.sparB.map(u => (u === m.uuid ? null : u));
  t.trialTeam = t.trialTeam.map(u => (u === m.uuid ? null : u));
  k.awaken = awakenOf(k) + 1;
  return { ok: true, msg: `${k.name} ตื่นพลัง ✦${k.awaken}: ${step.text}${gear ? ` • อุปกรณ์ของ ${m.name} ${gear} ชิ้นกลับเข้าคลัง` : ''}` };
}
