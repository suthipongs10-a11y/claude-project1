/**
 * Balance audit, part A (facts read from the live code, no fights): docs/BALANCE_AUDIT_TH.md.
 *
 *   npm run audit-facts -- [classes|counters|bosses|knight|all]
 *
 *   classes   every class: family, role, range, base stats, and what its skills carry (heal, life steal, anti-heal,
 *             armour break, execute, %HP, stun, taunt, barrier, summon...)
 *   counters  per family / per tag: which classes carry each counter tool (anti-heal, barrier strip, sunder...)
 *   bosses    boss HP / attack / armour by floor 10..200 (foeUnit at that floor, repeat multipliers included)
 *   knight    one knight's stats at every stage (naked / +0 / +10 legendary / +10 divine) and the bruiser's sustain sums
 */
import { CLASSES, SKILLS, ENCOUNTERS, ENEMIES, type Effect } from '../src/core/data';
import { foeUnit, knightUnit, enemyStatFactor, refHp, TUNE } from '../src/core/battle';
import { stretchOf } from '../src/game/stretches';
import { applySynergies } from '../src/core/synergy';
import { unitPower } from '../src/core/powerCheck';
import { buildKnight, LEG10, MAX, MID, NOW, classEffects, type Stage } from './auditLib';

const mode = process.argv[2] ?? 'all';

function tags(c: string): string[] {
  const cl = CLASSES[c];
  const out = new Set<string>();
  const sks = [...cl.skills, ...(cl.ultX ? [cl.ultX] : [])].map(id => SKILLS[id]).filter(Boolean);
  for (const sk of sks) {
    if (sk.target === 'enemy_back') out.add('backline');
    if (sk.target === 'enemy_all') out.add('aoe-all');
    if (sk.leapTo) out.add('leap');
    for (const e of sk.effects as Effect[]) {
      switch (e.kind) {
        case 'damage':
          if (e.drain) out.add(`drain${Math.round(e.drain * 100)}`);
          if (e.execute) out.add('execute');
          if (e.ignoreArmor) out.add(`pierce${Math.round(e.ignoreArmor * 100)}`);
          if (e.ghost) out.add('ghost');
          if (e.gravity) out.add('gravity(%HP-full)');
          if (e.type === 'magic') out.add('magic');
          break;
        case 'status': out.add(e.status === 'curse' || e.status === 'rot' ? `ANTIHEAL:${e.status}` : e.status); break;
        case 'heal': out.add('heal'); break;
        case 'barrier': out.add('barrier'); break;
        case 'buff': out.add(`buff:${e.buff}`); break;
        case 'strip': out.add('STRIP'); break;
        case 'stagger': out.add('stagger'); break;
        case 'taunt': out.add('taunt'); break;
        case 'summon': out.add('summon'); break;
        case 'pull': out.add('pull'); break;
        case 'guard': out.add('guard'); break;
        case 'cleanse': out.add('cleanse'); break;
        case 'legend': out.add(`legend:${e.legend}`); break;
        case 'energy': out.add('energy'); break;
        case 'haste': out.add('haste'); break;
        case 'push': out.add('push'); break;
        case 'selfCost': out.add('selfcost'); break;
        default: out.add(e.kind);
      }
    }
  }
  return [...out];
}

if (mode === 'classes' || mode === 'all') {
  console.log('## Classes\n\n| id | family | role | range | STR/VIT/DEF/AGI/INT/WIS/DEX | tags |\n|---|---|---|---|---|---|');
  for (const c of Object.keys(CLASSES).sort()) {
    const cl = CLASSES[c], b = cl.base;
    console.log(`| ${c} ${cl.name} | ${cl.family} | ${cl.role} | ${cl.range} | ${[b.STR, b.VIT, b.DEF, b.AGI, b.INT, b.WIS, b.DEX].join('/')} | ${tags(c).join(' ')} |`);
  }
}

if (mode === 'counters' || mode === 'all') {
  const ids = Object.keys(CLASSES);
  const want: [string, (t: string) => boolean][] = [
    ['anti-heal (curse / rot)', t => t.startsWith('ANTIHEAL')],
    ['barrier/guard strip', t => t === 'STRIP'],
    ['armour break (sunder status)', t => t === 'sunder'],
    ['armour pierce on a skill', t => t.startsWith('pierce')],
    ['execute (missing-HP bonus)', t => t === 'execute'],
    ['gravity (full-HP bonus)', t => t.startsWith('gravity')],
    ['ghost (ignores barrier/guard)', t => t === 'ghost'],
    ['life steal on a skill (drain)', t => t.startsWith('drain')],
    ['heal', t => t === 'heal'],
    ['regen buff', t => t === 'buff:regen'],
    ['undying buff', t => t === 'buff:undying'],
    ['stun', t => t === 'stun'], ['silence', t => t === 'silence'], ['fear', t => t === 'fear'],
    ['taunt', t => t === 'taunt'], ['back-line skill', t => t === 'backline'],
    ['poison', t => t === 'poison'], ['burn', t => t === 'burn'], ['doom', t => t === 'doom'],
    ['weaken', t => t === 'weaken'], ['blind', t => t === 'blind'], ['mark', t => t === 'mark'],
    ['summon', t => t === 'summon'], ['cleanse', t => t === 'cleanse'],
  ];
  console.log('\n## Counter tools by class (plain level-1 skills; skill-tree branches can add more)\n');
  for (const [name, f] of want) {
    const has = ids.filter(c => tags(c).some(f));
    const fams = new Map<string, number>();
    for (const c of has) fams.set(CLASSES[c].family, (fams.get(CLASSES[c].family) ?? 0) + 1);
    console.log(`- **${name}**: ${has.length} classes — ${[...fams].map(([f, n]) => `${f} ${n}`).join(', ')} — ${has.join(' ')}`);
  }
  // family counts
  const fam = new Map<string, string[]>();
  for (const c of ids) { const f = CLASSES[c].family; fam.set(f, [...(fam.get(f) ?? []), c]); }
  console.log('\n## Families\n');
  for (const [f, cs] of fam) {
    const roles = new Map<string, number>();
    for (const c of cs) roles.set(CLASSES[c].role, (roles.get(CLASSES[c].role) ?? 0) + 1);
    const mel = cs.filter(c => CLASSES[c].range === 'melee').length;
    console.log(`- ${f} (${cs.length}): ${[...roles].map(([r, n]) => `${r} ${n}`).join(', ')}; melee ${mel}, ranged ${cs.length - mel}`);
  }
}

if (mode === 'bosses' || mode === 'all') {
  console.log('\n## Bosses by floor (foeUnit at the floor; big boss of the stretch)\n\n| floor | boss | floor factor | HP | ATK | armour | resist | hit cap (one blow) |\n|---|---|---|---|---|---|---|---|');
  for (const f of [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160, 200]) {
    const st = stretchOf(f);
    const enc = ENCOUNTERS.find(e => e.id === st.bigBoss)!;
    const bid = enc.slots.find(x => x && ENEMIES[x].boss)!;
    const u = foeUnit(bid, 0, f);
    console.log(`| ${f} | ${bid} | ${enemyStatFactor(f).toFixed(2)} | ${u.maxHp} | ${u.patk} | ${u.armor} | ${u.resist} | ${u.hitCap} (refHp ${refHp(f)}) |`);
  }
  console.log(`\nTUNE ${JSON.stringify(TUNE)}`);
}

if (mode === 'knight' || mode === 'all') {
  const NAKED: Stage = { ...MAX, name: 'max-naked', gear: undefined };
  const PLUS0: Stage = { ...MAX, name: 'max-div+0', gear: { tier: 8, quality: 5, plus: 0, sets: true } };
  const LEGP: Stage = { ...MAX, name: 'max-leg+10', gear: { tier: 8, quality: 4, plus: 10, sets: true } };
  const T5: Stage = { ...MAX, name: 'max-midgear', gear: { tier: 4, quality: 2, plus: 5, sets: false } };
  console.log('\n## One knight per stage (unit stats in battle; synergy of a lone knight not applied)\n');
  console.log('| class | stage | plan | maxHp | patk | matk | armor | resist | crit | critDmg | evade | lifesteal | regen/s | barrier | power |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const c of ['K003', 'K042', 'K043', 'K012', 'K017', 'K001', 'K064', 'K031']) {
    for (const st of [NOW, MID, NAKED, T5, PLUS0, LEGP, LEG10, MAX]) {
      const { knight, bonus, plan } = buildKnight(c, st, { plan: ['K042', 'K043'].includes(c) || CLASSES[c].role === 'Tank' ? 'bruiser' : undefined });
      const u = knightUnit({ knight, slot: 0, bonus });
      console.log(`| ${c} | ${st.name} | ${plan} | ${u.maxHp} | ${u.patk} | ${u.matk} | ${u.armor} | ${u.resist} | ${(u.crit * 100).toFixed(0)}% | ${(u.mod.critDmg * 100).toFixed(0)}% | ${(u.mod.evade * 100).toFixed(1)}% | ${(u.mod.lifesteal * 100).toFixed(1)}% | ${(u.mod.regen * 100).toFixed(2)}% | ${u.barrier} | ${Math.round(unitPower(u))} |`);
    }
  }
  // bruiser team sums (with dark synergy)
  const ids = ['K042', 'K043', 'K041', 'K044', 'K045'];
  const party = ids.map((c, i) => { const b = buildKnight(c, MAX, { plan: 'bruiser' }); return { knight: b.knight, slot: i, bonus: b.bonus }; });
  for (const m of party) applySynergies(m.bonus, ids);
  console.log('\n5-dark bruiser team (max): ' + party.map(m => { const u = knightUnit(m); return `${m.knight.classId} hp ${u.maxHp} ls ${(u.mod.lifesteal * 100).toFixed(1)}% regen ${(u.mod.regen * 100).toFixed(2)}%/s barrier ${u.barrier}`; }).join(' ; '));
}
