/**
 * Tester shortcuts (docs/TESTER_TH.md). Reached only through `if (__TESTER__)` in app.ts, so a player build
 * (`npx vite build` without VITE_TESTER=1) drops this module and the gift functions it calls from the bundle.
 *
 *  - URL gifts, taken off the address bar after use (so a refresh does not grant again):
 *    ?gift=soul10000 (+10,000 soul stones), ?gift=camp40 (barracks to 40 slots),
 *    ?gift=stones (2 family stones of every family), ?gift=rstones (1 of each of the 4 rarity stones, Epic..Divine),
 *    ?gift=quests (one empire writ + a fresh city board and today's accepts back),
 *    ?gift=escort (two iso escort writs คุ้มกัน แบบลาน in the file: one convoy, one hold, at the top city rank),
 *    ?gift=refine (gold, ores, blacksmith charms and three epic +5 items to try the risky refine levels),
 *    ?gift=arena (opens the arena whatever the floor, tickets, arena coins, five geared knights),
 *    ?gift=campfull (40 knights of every family and rarity, a few injured, to try the living camp),
 *    ?gift=tourney (งานประลองของราชา, offline: the tournament clock warped to 3 minutes before the royal sign-up closes,
 *    the arena gift's team if needed, a ⏩ button to jump round by round).
 *  - Hooks on `window.__app`: debugSummon(rarities, classIds?, stone?) (the summon cinematic with made-up results,
 *    never touches the save), tourneyWarp('next' | 'end' | 'off') (the offline tournament clock),
 *    debugSky({ season, weather, time, event } | { at } | null) (preview the tower sky).
 *  - Skill-signature gallery (ui/skillGallery.ts): ?gallery=skillfx[&fam=holy][&from=3], or
 *    __app.skillGallery(family?, from?), __app.galleryOne(classId, 'skill' | 'ult'), __app.stopGallery().
 *  - Summoner creature gallery (ui/creatureGallery.ts): ?gallery=creatures[&view=lane|iso][&tier=A|B|L|L2], or
 *    __app.creatureGallery(view, tier).
 *  - Effect bench (ui/fxBench.ts): __app.benchLane(idsA, idsB, seed?), __app.benchBrawl([ids...], seed?) (replays).
 *  Other tester entries guarded in place: ?mode=iso&floor=N&boss=1 (isoUi.ts isoFromLink, from app.ts start),
 *  ?sky= (towerSky.ts), ?safe=t,r,b,l (pwa.ts).
 */
import { CLASSES } from '../core/data';
import { heroName } from '../core/knight';
import { GIFT_ARENA, giftArena } from '../game/arena';
import { giftCamp } from '../game/campGift';
import { campExtraOf, GIFT_REFINE, giftRefine, saveProfile } from '../game/profile';
import { giftEscort, giftQuests, questNow } from '../game/quests';
import { addRarityStones, RSTONE_RARITIES } from '../game/rarityStones';
import { addStones, stoneFamilies } from '../game/stones';
import type { SummonPull } from '../scenes/SummonScene';
import type { App } from './app';
import { arenaEnter, setArenaForm } from './arenaUi';
import { campSkyChanged } from './camp';
import { setQuestMode } from './questUi';
import type { SkyOverride } from './skySchedule';
import { debugWarp, tourneyGift } from './tourneyUi';
import { towerSky } from './towerSky';
import { benchBrawl, benchDuel, benchIso, benchLane } from './fxBench';
import { galleryFromLink, galleryOne, skillGallery, stopGallery } from './skillGallery';
import { creatureGallery, creaturesFromLink, type GalleryTier } from './creatureGallery';
import type { PreviewWhich } from '../core/preview';
import { chooseNode, floorNodes, startRun } from '../game/tower';

/** what the tester code needs from App that App keeps private */
export interface TesterBits {
  openSmith(itemId: string | undefined): void;
  playMadeUp(pulls: SummonPull[]): Promise<void>;
}

export function installTester(app: App, bits: TesterBits) {
  testerGift(app, bits);
  galleryFromLink(app);
  creaturesFromLink(app);
  Object.assign(app, {
    /** summoner creatures / legends in a real fight scene (ui/creatureGallery.ts): view 'lane' | 'iso', tier 'A' | 'B' | 'L' | 'L2' */
    creatureGallery(view: 'lane' | 'iso' = 'lane', tier: GalleryTier = 'A') { creatureGallery(app, view, tier); },
    /** skill-signature gallery: every knight's skill and ultimate on the dummies, family by family */
    skillGallery(fam?: string, from = 0) { return skillGallery(app, fam, from); },
    galleryOne(classId: string, which: PreviewWhich = 'skill') { return galleryOne(app, classId, which); },
    stopGallery() { stopGallery(); },
    /** `__app.towerStage(floor, 'normal' | 'boss' | 'view')`: put the current formation on `floor` of a tower run with that node chosen (the battle is made, not shown:
     *  adjust `__app.p.run.battle.state`, then `__app.launchBattle()`). Returns 'ok' or the reason it could not */
    towerStage(floor: number, kind: 'normal' | 'boss' | 'view' = 'normal'): string {
      if (app.online) return 'ใช้ได้เฉพาะโหมดออฟไลน์';
      const p = app.p;
      p.run = undefined;
      p.stats.highestFloor = Math.max(p.stats.highestFloor, floor + 10);
      const base = Math.floor((floor - 1) / 10) * 10;
      const err = startRun(p, base);
      if (err) return err;
      p.run!.floor = floor;
      if (kind === 'view') return 'ok'; // the climb screen of that floor (boss preview and faces), no node chosen
      const i = floorNodes(p.run!).findIndex(n => (kind === 'boss' ? n.kind === 'boss' : n.kind === 'battle'));
      return chooseNode(p, i) ?? 'ok';
    },
    /** fights between named knights, as replays (ui/fxBench.ts) */
    benchLane(a: string[], b: string[], seed?: string) { benchLane(app, a, b, seed); },
    benchBrawl(teams: string[][], seed?: string) { benchBrawl(app, teams, seed); },
    benchDuel(a: string[], b: string[], seed?: string) { benchDuel(app, a, b, seed); },
    benchIso(floor: number, ids: string[], seed?: string, boss?: boolean) { benchIso(app, floor, ids, seed, boss); },
    /** `__app.debugSummon([7])` or `__app.debugSummon([0,1,2,3,4,5,6,7,1,0], ['K001', ...])`: never touches the save or its RNG */
    debugSummon(rarities: number[], classIds?: string[], stone?: string): Promise<void> {
      const ids = Object.keys(CLASSES);
      const pulls: SummonPull[] = rarities.map((r, i) => {
        const want = classIds?.[i];
        const cls = want && CLASSES[want] ? want : ids[i % ids.length];
        return { uuid: `debug-${i}`, classId: cls, sprite: CLASSES[cls].sprite, name: heroName(cls, 'X the Summoned'), rarity: Math.max(0, Math.min(7, r | 0)),
          growth: 'SABCD'[i % 5], pity: i === 0 && r === 4 ? 'legendary' : i === 1 && r === 3 ? 'epic' : undefined, real: false, stone };
      });
      return bits.playMadeUp(pulls);
    },
    /** งานประลองของราชา tester clock (offline): 'next' = the next lock / round / end, 'end' = past the end, 'off' = back to the real clock */
    tourneyWarp(step: 'next' | 'end' | 'off' = 'next') { return debugWarp(app, step); },
    /** `__app.debugSky({ season: 'winter', weather: 'snow', time: 'night', event: 'christmas' })`, `{ at: '2026-12-25T20:00' }` (Thai time), null = the calendar */
    debugSky(o: SkyOverride | null) { towerSky().debug(o); campSkyChanged(); return towerSky().state; },
  });
}

function testerGift(app: App, bits: TesterBits) {
  const u = new URL(location.href), g = u.searchParams.get('gift');
  if (!g) return;
  // an online profile belongs to the server: a gift link never touches it (the link is dropped, nothing is granted)
  if (app.online) {
    u.searchParams.delete('gift');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
    setTimeout(() => app.toast('ลิงก์ทดสอบใช้ได้เฉพาะโหมดออฟไลน์ (บัญชีออนไลน์เซิร์ฟเวอร์เป็นผู้เก็บข้อมูล)', true), 1200);
    return;
  }
  const p = app.p;
  let msg = '';
  if (g === 'soul10000') { p.res.shards += 10000; msg = 'ได้รับหินวิญญาณ 10,000 (ลิงก์ทดสอบ)'; }
  else if (g === 'campfull') { const ks = giftCamp(p); app.tab = 'barracks'; msg = `ได้รับอัศวินทดสอบ ${ks.length} คน หลายตระกูลหลายระดับ (บางคนบาดเจ็บ) ไว้ดูลานค่าย (ลิงก์ทดสอบ)`; }
  else if (g === 'camp40') { p.rosterCap = Math.max(p.rosterCap, 40 + campExtraOf(p)); msg = 'ขยายค่ายอัศวินเป็น 40 ช่อง (ลิงก์ทดสอบ)'; }
  else if (g === 'rstones') { for (const r of RSTONE_RARITIES) addRarityStones(p, r, 1); msg = 'ได้รับหินระดับทุกระดับ ระดับละ 1 ก้อน (ลิงก์ทดสอบ)'; }
  else if (g === 'stones') { for (const f of stoneFamilies()) addStones(p, f.id, 2); msg = 'ได้รับหินตระกูลทุกตระกูล ตระกูลละ 2 ก้อน (ลิงก์ทดสอบ)'; }
  else if (g === 'refine') {
    const its = giftRefine(p), G = GIFT_REFINE;
    bits.openSmith(its[0]?.id);
    msg = `ได้รับชุดทดสอบตีบวก: ${G.gold.toLocaleString('en-US')} Gold, แร่ ${G.ore}, แร่โอริเดียน ${G.oreRare}, แร่ดาวตก ${G.oreStar}, ยันต์ช่างตีเหล็ก ${G.smithCharm} และอุปกรณ์ +${G.plus} ${its.length} ชิ้น (ลิงก์ทดสอบ)`;
  } else if (g === 'arena') {
    const r = giftArena(p), G = GIFT_ARENA;
    app.tab = 'arena'; arenaEnter();
    msg = `เปิดอารีน่า (ลิงก์ทดสอบ): ตั๋ว ${G.tickets} ใบ, เหรียญอารีน่า ${G.coins}, อัศวิน ${r.knights.length} คน Lv.${G.level} พร้อมอุปกรณ์ ${r.items} ชิ้น`;
  } else if (g === 'tourney') {
    if (app.online) msg = 'ลิงก์ทดสอบงานประลองใช้ได้เฉพาะโหมดออฟไลน์';
    else { msg = tourneyGift(app); app.tab = 'arena'; arenaEnter(); setArenaForm('tourney'); }
  } else if (g === 'escort') {
    const ws = giftEscort(p, questNow());
    app.tab = 'quest'; setQuestMode('file');
    msg = `ได้รับใบภารกิจคุ้มกัน (แบบลาน) ${ws.length} ใบ: ${ws.map(w => `"${w.title}" (${w.rank})`).join(', ')} (ลิงก์ทดสอบ)`;
  } else if (g === 'quests') { const w = giftQuests(p, questNow()); app.tab = 'quest'; setQuestMode('file'); msg = `ได้รับใบภารกิจจักรวรรดิ${w ? ` "${w.title}" (${w.rank})` : ''} และกระดานเมืองใหม่ (ลิงก์ทดสอบ)`; }
  u.searchParams.delete('gift');
  history.replaceState(null, '', u.pathname + u.search + u.hash); // so a refresh does not grant it again
  if (msg) { saveProfile(p); setTimeout(() => app.toast(msg), 1200); }
}
