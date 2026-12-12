/**
 * One audit fight in detail (balance fix diagnostics): per knight damage dealt / taken / healed, when it fell, time
 * spent controlled, and the fight's end. `npm run audit-fight -- --a assassin --b balanced --stage max --mode duel --seeds 3`
 * (`--a` / `--b`: an audit team id or a class list such as "K012* K088* K003", `*` = on life-steal gear)
 */
import { team, MAX, LEG10, MID, NOW, applySets, type Stage } from './auditLib';
import { teamById } from './auditTeams';
import { createPvp, snapOf } from '../src/core/arena';
import { createIsoPvp } from '../src/core/isoPvp';
import { fieldTick } from '../src/core/field/field';
import { tick, DT, has, type BattleState, type BattleEvent } from '../src/core/battle';
import { CLASSES } from '../src/core/data';

const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10, mid30: MID, now: NOW };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
applySets(arg('set', ''), arg('rules', ''));
const A = arg('a', 'assassin'), B = arg('b', 'balanced'), st = STAGES[arg('stage', 'max')], mode = arg('mode', 'duel');
for (let seed = 0; seed < Number(arg('seeds', '1')); seed++) {
  // an audit team id, or a list of classes ("K012* K088 ..."; `*`: on life-steal gear)
  const parse = (x: string) => (/^K\d/.test(x) ? { ids: x.split(/\s+/).map(c => c.replace('*', '')), plans: x.split(/\s+/).map(c => (c.endsWith('*') ? 'bruiser' as const : undefined)) } : teamById(x));
  const ta = parse(A), tb = parse(B);
  const pa = team(ta.ids, st, ta.plans, 'a', A), pb = team(tb.ids, st, tb.plans, 'b', B);
  const sd = `audit|${mode}|${A}|${B}|${seed}`;
  const s: BattleState = mode === 'lane' ? createPvp(snapOf(pa), snapOf(pb), sd) : createIsoPvp(snapOf(pa), snapOf(pb), sd);
  const fell: Record<string, number> = {}, cc: Record<string, number> = {}, first: Record<string, number> = {};
  const atk: Record<string, number> = {}, tk: Record<string, number> = {}, bar: Record<string, number> = {}, casts: Record<string, number> = {};
  for (let i = 0; i < 110 / DT && s.phase !== 'done'; i++) {
    const ev: BattleEvent[] = mode === 'lane' ? tick(s) : fieldTick(s as never) as BattleEvent[];
    for (const e of ev) {
      if (e.t === 'death') fell[e.unit] = s.time;
      if (e.t === 'barrier') { bar[e.unit] = (bar[e.unit] ?? 0) + e.amount; }
      if (e.t === 'cast') { const k = e.unit + ':' + e.skill; casts[k] = (casts[k] ?? 0) + 1; }
      if (e.t === 'damage') {
        const tu = s.units.find(x => x.id === e.unit)!;
        const k = `${tu.side}:${tu.minion ? 'minion' : 'knight'}`;
        tk[k] = (tk[k] ?? 0) + e.amount; tk[k + ':abs'] = (tk[k + ':abs'] ?? 0) + e.absorbed;
      }
      if (e.t === 'damage' && !e.dot && !e.reflect) {
        if (first[e.source] === undefined) first[e.source] = s.time;
        atk[e.source] = (atk[e.source] ?? 0) + 1;
      }
    }
    for (const u of s.units) if (u.alive && (has(u, 'stun') || has(u, 'silence') || has(u, 'fear') || has(u, 'stagger'))) cc[u.id] = (cc[u.id] ?? 0) + DT;
  }
  console.log(`\n${A} (p) vs ${B} (e) ${mode} seed ${seed}: ${s.result} at ${s.time.toFixed(1)} s, end ${s.pvp?.end}, hp ${(s.pvp?.a ?? 0).toFixed(2)} / ${(s.pvp?.b ?? 0).toFixed(2)}${s.pvp?.by ? ` by ${s.pvp.by} ${s.pvp.da}/${s.pvp.db}` : ''}, sd ${s.sd ?? 0}`);
  console.log('  barrier gained:', Object.entries(bar).map(([k, v]) => `${k} ${Math.round(v)}`).join(', '));
  console.log('  casts:', Object.entries(casts).filter(([k]) => !/BASIC|CB_/.test(k)).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('  damage taken (hp / absorbed by barrier):', Object.entries(tk).map(([k, v]) => `${k} ${Math.round(v)}`).join(', '));
  for (const u of s.units.filter(x => !x.minion)) {
    console.log(`  ${u.id} ${u.defId} ${CLASSES[u.defId]?.role ?? ''} ${u.melee ? 'melee' : 'ranged'} hp ${u.maxHp} arm ${u.armor} res ${u.resist} | dmg ${Math.round(u.tally.dmg)} heal ${Math.round(u.tally.heal)} taken ${Math.round(u.tally.taken ?? 0)} | first hit ${first[u.id]?.toFixed(1) ?? '-'} hits ${atk[u.id] ?? 0} | cc ${(cc[u.id] ?? 0).toFixed(1)} s | ${fell[u.id] !== undefined ? 'fell ' + fell[u.id].toFixed(1) : 'up ' + Math.round(100 * u.hp / u.maxHp) + '%'}`);
  }
}
