// The rules of a fight that page and server have in common: what the auto mode may do, when life comes back, what a crowd is worth, and how much of him the great ones
// feel of somebody who has not learned a trade yet. Rules only; combat.js, mobs.js, auto.js and server/wild.mjs go by them.

/** the auto mode, a little less able than hands are: so often it steps out of a red circle, and of those it has seen it rolls out of so many when stepping would be too late */
export const DODGE = 0.65, ROLL = 0.65;
/** s without a blow given or taken until life begins to come back by itself. Whoever fights lives on what he has with him */
export const CALM = 8;
/** the auto mode sits down to rest below the first share of life, when nobody is after it, and gets up at the second */
export const REST = [0.4, 0.9];
/** a traveller without a trade against bosses and mini-bosses: so much of a blow of his (and of whoever he has with him) arrives, and so much harder he is hit. Nobody asks for a level: he simply is too weak */
export const GREEN = { give: 0.12, take: 1.6 };
/** foes of the ordinary kind that are after the same one, within r metres: for each of the others a blow counts so much more (hit), comes so much sooner (soon), and one is safe for so much shorter a
 *  moment after it (safe, s, down to least). No more than `most` of them count, and those below level `from` hardly do */
export const GANG = { from: 8, r: 8, most: 5, hit: 0.25, soon: 0.1, safe: 0.15, least: 0.25, thin: 0.05 /* and armour does not cover every side: from the third foe on each takes this share of its worth, as in Ragnarok */ };
/** the share of his defence that is left to somebody with so many others about him besides the one that strikes */
export const covered = others => 1 - GANG.thin * Math.max(0, others - 1);
/** how much faster bosses and mini-bosses are on their feet, with their hands and between two moves, and how much harder they hit */
export const SWIFT = 1.9, FORCE = 1.25;
/** a great move of theirs, one that shows red, strikes so much harder than a plain blow; and whoever was hit by one of them is safe for this many s only, not for the 0.9 all others leave him */
export const HEAVY = 1.5, AFTER = 0.55;
/** and between two moves they breathe for this share of the time only */
export const BREATH = 0.25;
/** near the end a great one loses its temper (MAD in beasts.js). from: below this share of its life, a boss and a mini-boss; quick: so much faster every move, run: so much faster on its feet, rest: so much shorter it
 *  stands between two moves, cool: so much sooner each skill is there again, its guards too; turn: every so many s it goes for somebody else of those who fight it, unless somebody has taunted it */
export const FRENZY = { from: { boss: 0.35, mini: 0.3 }, quick: 1.4, run: 1.5, rest: 2.8, cool: 2, turn: 5, near: 22 };
/** the guards of a great one come again and again for as long as it fights. boss, mini: s between two times, ease: so much longer below level EASE (beasts.js); most: so many helpers about it at once at the most, wild: when
 *  it has lost its temper; crowd: from so many who fight it on comes one more each time */
export const WAVE = { boss: 14, mini: 22, ease: 1.8, most: 5, wild: 7, crowd: 4 };
/** whoever comes to a boss without anybody beside him (for near m around it, the fallen count too) is hit so much harder by it. Those who bring others meet it as it is */
export const LONE = { hit: 1.4, near: 35 };
/** and they are the best of their kind: as strong as their master less so many levels, and with so much more life, from level `from` on with more still: there a party sweeps them away at a stroke. Those of the great ones below EASE are as they always were */
export const GUARD = { below: 3, life: 1.6, from: 50, more: 3.2 };
/** so many helpers of one master teach something, those that come later do not */
export const WELL = 15;
/** but however angry it is: so many s are left at the least between the first sign and the blow, of a plain one and of a great one. Hard to get away from, never impossible */
export const NOTICE = [0.34, 0.5];
/** a great one does not strike where somebody stood, but where he is: while it draws back its arm it turns and steps after him, run = metres a second, turn = radians a second, and what it has drawn goes along,
 *  the circles within arm's length (near, m) also right down to its feet: whoever hugs it is not safe there. Only for the last lock s, of a plain blow and of a great one, the place is fixed: that is the moment to get out */
/** the auto mode by itself lets a great one be that is not so many levels below, unless there are at least two real friends beside whoever plays: it would only die there. The mild golem is for everybody of its level. Whoever names one gets it all the same */
export const SHY = 16, dares = (lv, mine, mates = 0, mild = false) => lv <= mine - (mates > 1 || mild ? 0 : SHY);
export const HUNT = { run: 5, turn: 7, near: 3.4, lock: [0.2, 0.36] };
/** the heart of a great one goes on beating: so much of its life comes back every second for as long as somebody fights it. One alone of its level hardly gets ahead of that, three or five do (Zenith: god.js, HEART) */
export const PULSE = { boss: 0.0035, mini: 0.0045 };
/** cold and mud: at what pace somebody slowed down goes on, an ordinary one and a great one */
export const MUD = [0.45, 0.7];
/** quick feet (flee) against the level of the foe, as in Ragnarok: what is written on his sheet holds for foes of his own level. Each level the foe is above him takes `below` of it, each one it is under him gives `above`, but no more
 *  than `most`, and nothing against great ones. The luck of LUK (grace) is a roll of its own that neither levels nor numbers touch, only a great move does not care for it */
export const FEET = { below: 0.02, above: 0.015, most: 0.8 };
/** gap = his level less that of the foe. Every foe beyond the second takes a tenth of it, and a great move of a great one can be slipped only half as often */
export const slip = (flee, foes, hard, gap = 0, great = false) => (gap < 0 ? Math.max(0, flee + FEET.below * gap) : great ? flee : Math.max(flee, Math.min(FEET.most, flee + FEET.above * gap))) * Math.max(0, 1 - 0.1 * Math.max(0, foes - 2)) * (hard ? 0.5 : 1);
/** life that comes back by itself: this share of the whole bar every 3.5 s for whoever stands, more for whoever sits (player.js). A share and not hearts: else whoever has the most of it would wait the longest */
export const REPAIR = 0.028;
/** whoever rolls through a blow of a great one at the last moment finds it open: so much more each blow does to it, for so many seconds */
export const OPEN = { k: 0.3, t: 2.5, wait: 0.9 };
/** the level somebody must have before the golem wakes near him */
export const WAKE = 10;
/** SP of a traveller: he has to house-keep with it, as in Ragnarok. base + lv for every level = the bar (without gear), cost = how much dearer every skill is than its table says; and what comes back by itself, in
 *  shares of the whole bar a second: in a fight, after `calm` s without a skill or a blow of his, and so many times that for whoever sits (INT adds the same whether he fights or stands). hit = what a plain blow that lands earns, kill = what a fall earns.
 *  Everything else comes out of fruit, herbs and bottles (brew.js). Made-up companions and whoever only tries the classes out have no bag: for them it stays as it was */
export const MANA = { base: 40, wit: 0.01 /* of the pool for a point of INT */, flow: 0.02 /* SP a second for a point of INT */, cost: 1.35, first: 0.6 /* what the first rank of a skill costs of the price of the last */, fight: 0.004, rest: 0.006, calm: 4, sit: 2, hit: 0.5, kill: 2, sip: 6 /* s from one thing that gives SP to the next */, dose: 0.01 /* so much more out of it for a point of INT */ };
/** and from one thing that gives life to the next, s. Dishes have nothing to do with it */
export const GULP = 3;
/** and from one thing that gives half or all of both bars to the next, s: nobody holds out alone against a great one with a bag full of them */
export const BALM = 30;
/** what somebody gets out of what he eats or drinks: E = what is written on it { hp, sp, full: share of both bars }, hp and sp = his bars, G = his stats(): VIT makes more of what heals (dose), INT of what gives SP, as in Ragnarok */
export const doseOf = (E, hp, sp, G) => ({ hp: Math.round((E.hp || 0) * (1 + (G?.dose || 0)) + (E.full || 0) * hp), sp: Math.round((E.sp || 0) * (1 + MANA.dose * (G?.wit || 0)) + (E.full || 0) * sp) });
/** the pool, as in Ragnarok: so much for a level, by the class (`mind`, BODY in attr.js), INT makes all of that larger, and what is worn comes on top */
export const manaOf = (lv, mind = 1, wit = 0) => (MANA.base + mind * lv) * (1 + MANA.wit * wit);
/** what comes back by itself in a second: fighting (0), standing still (1) */
export const flowOf = (max, wit = 0, calm = 0) => max * (calm ? MANA.rest : MANA.fight) + wit * MANA.flow;
export const priceOf = sp => Math.round(sp * MANA.cost);
/** the better one is at a skill, the stronger it is and the more it takes, as in Ragnarok: sp = its price at the last rank */
export const priceAt = (sp, r, max = 10) => Math.round(sp * (MANA.first + (1 - MANA.first) * Math.min(1, Math.max(0, r - 1) / Math.max(1, max - 1))));
/** HIT against FLEE, as in Ragnarok: hundred, and one per cent less for every point that is missing, but never less than `least`. A level is worth `level` points, a point of DEX one, three of LUK one, and a good weapon has some of its own
 *  (stats() in items.js). `free` = so many levels above him a foe may be before anything goes past. Great foes are harder to hit, nimble ones too; the god of all bosses asks nobody for it, nor does the mild one for beginners */
export const REACH = { base: 100, level: 7, free: 4, agi: 0.2 /* the higher a foe, the quicker: so much for each of its levels, as those who fight it have more DEX */, least: 0.05, great: 10, nimble: 15, plus: 2 /* for every plus of the weapon */, grade: 5 /* for every grade above the first */,
  far: [12, 25] /* so many levels above him no gear makes up for it any more: from the first on ever fewer can land at all, at the second only `least` */ };
export const hitOf = (lv, more = 0) => Math.floor(REACH.base + REACH.level * lv + more);
/** what one needs to land every blow on a creature. K = its entry in KINDS (beasts.js), quick = is it nimble (kinds.js) */
export const asks = (K, lv, quick = false) => K?.god ? 0 : REACH.base + REACH.level * (lv - REACH.free) + Math.min(REACH.level * REACH.free /* at his own level nobody misses, whatever he has on */, Math.round(REACH.agi * lv) + ((K?.boss || K?.mini) && !K.mild ? REACH.great : quick ? REACH.nimble : 0));
export const lands = (hit, need, gap = 0) => Math.max(REACH.least, Math.min(1, 1 + (hit - need) / 100, 1 - (1 - REACH.least) * (gap - REACH.far[0]) / (REACH.far[1] - REACH.far[0])));
/** the share of his blows that land: one of level `lv` with that much HIT, on a creature of level `up` */
export const sure = (hit, lv, K, up, quick = false) => { const need = asks(K, up, quick); return need ? lands(hit, need, up - lv) : 1; };
