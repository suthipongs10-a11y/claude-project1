/**
 * Summoner creature gallery (tester builds only: imported by tester.ts, which app.ts reaches only through `if (__TESTER__)`).
 * Shows every creature of a tier, or every legend, in a real fight scene: the lane battle or the iso field.
 *   ?gallery=creatures[&view=lane|iso][&tier=A|B|L|L2]
 *   __app.creatureGallery('lane' | 'iso', 'A' | 'B' | 'L' | 'L2')
 * A / B: all minions / great beasts called at once beside a Legendary Summoner Knight, walking up to training dummies
 * (lane) or into the first wave (iso). L / L2: two line-ups of Legendary summoners starting with a full ultimate, so
 * every legend appears (L2 brings a knight already down for the phoenix to raise). Nothing touches the save.
 * See docs/SUMMON_BEASTS_TH.md and docs/TESTER_TH.md.
 */
import type Phaser from 'phaser';
import { createBattle, summonNow, type BattleState, type PartyMember, type Unit } from '../core/battle';
import { CLASSES, ENEMIES, MINIONS, type EncounterDef } from '../core/data';
import { rollKnight } from '../core/knight';
import { Rng, seedState } from '../core/rng';
import { isoBattle } from '../game/isoTrial';
import type { App } from './app';

export type GalleryTier = 'A' | 'B' | 'L' | 'L2';
const LEGEND_TEAMS: Record<'L' | 'L2', string[]> = { L: ['K113', 'K116', 'K111', 'K112', 'K115'], L2: ['K001', 'K117', 'K114', 'K118', 'K120'] };
const DUMMIES: EncounterDef = { id: 'CREATURES', slots: ['E_DUMMY', 'E_DUMMY', 'E_DUMMY', 'E_DUMMY', 'E_DUMMY'] };

function party(ids: string[]): PartyMember[] {
  return ids.map((id, slot) => {
    const k = rollKnight(new Rng(seedState(`creatures-${id}`)), id, `creatures-${slot}-${id}`, 4, 40);
    return { knight: { ...k, name: CLASSES[id].hero ?? CLASSES[id].name }, slot };
  });
}
const tierDefs = (t: 'A' | 'B') => Object.values(MINIONS).filter(m => m.tier === t && m.id !== 'C_LEGIONARY_A');

/** creatures in a loose grid around the owner (world units of the mode), staying `sec` */
function callAll(s: BattleState, owner: Unit, t: 'A' | 'B', at: (i: number, n: number) => [number, number]) {
  const defs = tierDefs(t);
  defs.forEach((d, i) => {
    const m = summonNow(s, owner.id, d.id, 60, t === 'B' ? 0.8 : 0.5, 0.4);
    [m.x, m.y] = at(i, defs.length);
    m.homeX = m.x; m.homeY = m.y;
  });
}

/** legends: everyone starts with a full gauge, a little apart so the moves come one by one */
function primeLegends(s: BattleState, tier: 'L' | 'L2') {
  const ks = s.units.filter(u => u.side === 'p' && !u.minion);
  ks.forEach((u, i) => { u.energy = 100 - i * 12; });
  if (tier === 'L2') { const down = ks.find(u => u.defId === 'K001'); if (down) { down.alive = false; down.hp = 0; } }
}

export function creatureGallery(app: App, view: 'lane' | 'iso' = 'lane', tier: GalleryTier = 'A') {
  const host = app as unknown as { isoFight?: object; closeModal(): void; root: HTMLElement; switchScene(k: string, d: object): void; showHub(): void; game: Phaser.Game };
  const title = tier === 'A' ? 'สัตว์อัญเชิญ (ลูกสมุน)' : tier === 'B' ? 'สัตว์อัญเชิญใหญ่' : 'ตำนาน';
  host.closeModal();
  host.root.classList.add('hidden');
  if (view === 'lane') {
    const ids = tier === 'L' || tier === 'L2' ? LEGEND_TEAMS[tier] : ['K111'];
    const s = createBattle(party(ids), DUMMIES, 1, `creatures-${tier}`);
    for (const e of s.units.filter(u => u.side === 'e')) { e.dummy = true; e.maxHp = e.hp = 999999; e.agi = -1000; e.x = e.homeX = 430 + (e.slot % 2) * 40; e.face = -1; }
    if (tier === 'A' || tier === 'B') {
      const me = s.units[0];
      me.x = me.homeX = 110; me.atkCd = 99; me.energy = 0; me.cd[me.skills[0]] = 99;
      // great beasts are twice a minion's size: a wider grid, so each one reads on its own before they close in
      const dx = tier === 'B' ? 64 : 46, dy = tier === 'B' ? 54 : 40;
      callAll(s, me, tier, (i, n) => [150 + (i % 4) * dx + (Math.floor(i / 4) % 2) * (dx / 2), 244 + Math.floor(i / 4) * dy + (i % 2) * 14 - (n > 4 ? 6 : 0)]);
    } else primeLegends(s, tier);
    const done = () => { host.game.events.off('preview-done', done); host.showHub(); };
    host.game.events.on('preview-done', done);
    host.switchScene('battle', { state: s, title: `แกลเลอรี${title}`, sub: 'ทดสอบ • ไม่มีผลกับเซฟ', banner: false, safe: true, bg: 'battle_hall',
      preview: { unit: '-', skill: '-', until: tier === 'A' || tier === 'B' ? 14 : 16 } });
    return;
  }
  const ids = tier === 'L' || tier === 'L2' ? LEGEND_TEAMS[tier] : ['K111'];
  const st = isoBattle(party(ids), 3, `creatures-iso-${tier}`, { boss: false });
  if (tier === 'A' || tier === 'B') {
    const me = st.units[0];
    const rr = tier === 'B' ? 110 : 70;
    callAll(st, me, tier, (i, n) => { const a = (i / n) * Math.PI * 2; return [me.x + Math.cos(a) * rr, me.y + Math.sin(a) * rr]; });
  } else primeLegends(st, tier);
  host.isoFight = { st, floor: 3, boss: false };
  host.switchScene('iso', { state: st, sheets: [...new Set(st.field.waves.flatMap(w => w.groups.flatMap(g => g.ids.map(id => ENEMIES[id].sprite))))],
    title: `แกลเลอรี${title} (ลาน)`, sub: 'ทดสอบ • ไม่มีผลกับเซฟ' });
}

/** `?gallery=creatures[&view=iso][&tier=B]` */
export function creaturesFromLink(app: App) {
  const u = new URL(location.href);
  if (u.searchParams.get('gallery') !== 'creatures') return;
  const view = u.searchParams.get('view') === 'iso' ? 'iso' : 'lane';
  const t = (u.searchParams.get('tier') ?? 'A').toUpperCase();
  const tier: GalleryTier = t === 'B' || t === 'L' || t === 'L2' ? t : 'A';
  setTimeout(() => creatureGallery(app, view, tier), 1500);
}
