// The foes of all lands, one and the same for everybody: where they are born, how much life they have, who took it, and what everybody gets for it. The
// server owns every foe; how it moves and strikes is played by exactly one page (its OWNER: the page of the fighter it is after, else the nearest one).
//
// THE WORDS BETWEEN PAGE AND SERVER (all of them are one JSON text; l = land id, i = number of a foe, never used twice; peers are the 8 letters of the hall;
// places in metres and life rounded to 0.01, headings to 0.001). Changes of this list: S/r28/WIRE.md.
//
//  a FOE   [i, kind, lv, hp, max, x, z, h, owner, target, flags, hx, hz, home]
//            owner, target: peer or 0 (target 0 = after nobody). (hx, hz) = where it belongs and walks back to. home = where it comes from: number of the camp in
//            wildOf(l).camps, 'L' + number of the lair in wildOf(l).lairs, 'G' the golem, 'M' + i of the foe that called it.
//            flags: 1 minion, 2 has risen once (skeletons), 4 great one that is met or angry (somebody has hit it), 8 held for catching, 16 newly put down by the
//            server (nobody has said yet where exactly: the owner looks for good ground near x, z, seeded by i, and tells it with `wo`; until then all show it there)
//
//  server -> page
//   { t: 'wl', l, m: [FOE...], n: { kind: ms until it is back, 0 = here or due }, at: { kind: [x, z] }, now }      everything in this land; also after a broken line: it
//            replaces all the page knew. n and at: the great ones only (lairs and golem); at = where it is at home right now (minis change places)
//   { t: 'wk', n?: {...}, at?: {...} }                       only what is different now of the two above
//   { t: 'wb', m: [FOE...] }                                 born, to all of the land
//   { t: 'wm', m: [[i, x, z, h], ...] }                      10/s, moved; within 73 m; never to the owner
//   { t: 'wh', n, m: [[i, hp, max], ...] }                   10/s, life that changed, within 73 m, the hitter himself included. n = the running number of the last `wd` of
//            THIS page that is counted in it: hp to show = hp here - own blows sent with a greater n. A `wh` with m: [] may come only to tell n
//   { t: 'ws', i, s, h, x, z, g: target or 0, d?: [numbers] }   its owner has begun skill s; to the others within 73 m
//   { t: 'wp', i, p: peer who did it, v?: [x, y, z], u?: seconds dizzy, f?: [[effect, k, seconds], ...] }   somebody else's blow threw / slowed / cracked it: to the owner all of it, to the others only f
//   { t: 'wn', i, p: owner, g: target or 0 }                 new owner, or a new target chosen by the server; to all of the land
//   { t: 'wf', i, f: flags }                                 flags have changed (met, held, let go)
//   { t: 'wr', i, hp, max }                                  it stands up once more
//   { t: 'wx', i, p: peer who felled it or 0, x, z, k: kind, r?: [rows], back?: ms }    it fell, to all of the land. Great ones: r = the list, best first, at most 12 rows
//            { id: peer, peer, name, lv, bot (gone before it fell), rank, mvp, share, part, dmg, heal, guard }; back = ms until the next one
//   { t: 'wv', m: [i, ...] }                                 gone without a fall (nobody is near, given up, its master fell, caught)
//   { t: 'wz', i, x, z }                                     put back there at once (told places nobody can reach); to all within 73 m, the owner too
//   { t: 'wj', i, k: 1 broken into its big move, 2 rolled through its blow, 3 the last blow while it lies there, p: peer who did it, r: 1 it counts, 2 and it falls, 3 a friend was faster, v: how full the bar is, n: its falls }
//            to all within 73 m; r 0 = it did not count, w = ms until it can be broken into again: only to him
//   reward, in `ev` of a 'd' message, after T has it:
//   { t: 'won', i, kind, lv, x, z, exp, loot: [[key, n], ...] (money as ['gold', n]), part (1 = all, 0 = only learned from it), best (MVP of a boss), minion?, learn? (exp the MVP
//            learned on top, already in exp), present?: [[key, n]...] (part of loot), pocket?: [[key, n]...] (part of loot: what the imp found), share? (party friend: only learned),
//            full? (keys that went to the store because the bag is full), L: [what the errands say, as STORIES give it] }
//
//  page -> server
//   { t: 'wo', m: [[i, x, z, h, target 0/1], ...] }          the owner: where my foes are and whether they are after one of MY fighters. Up to 8/s, only what moved, each at least once
//            a second (more than 1.5 s without a word and somebody else gets it). At most 60 rows
//   { t: 'ws', i, s, h, x, z, d?: [at most 6 numbers] }      my foe begins skill s (0...31 = index in KINDS[kind].skills; 32...63 moves of slime, shade, golem as the page likes)
//   { t: 'wj', i, k: 1, 2 or 3 }                              what I did by hand against a great one: see above
//   { t: 'wc', i, k: kind, n }                               my foe calls helpers (answer: `wb`)
//   { t: 'wu', i, k }                                        my foe has given itself back the share k of its life (bat .25, manticore-likes .17 at most; others: nothing)
//   { t: 'wd', n, m: [[i, damage, by, how, vx, vy, vz, stun], ...], f?: [[i, effect, k, seconds], ...] }      my blows of the last ~100 ms, n counts up from 1 for each page.
//            by: 0 me, 4 pet or mount (1...3 were made-up companions; there are none, and such a row is not counted).  how: 0 plain or skill, 1 dot, 2 env (damage = share of max: .22 wall, fall, 1 = drowned; only the owner says it, it
//            is counted for whoever pushed last), 3 finish (its last bit).  The last four may be left out.  At most 80 rows; the same foe may be there several times, or summed up.
//            effect: a word of a...z, at most 8 letters ('chill', 'crack', 'weak', 'bound', 'lure', 'burn' ...), k and seconds numbers; at most 24
//   { t: 'wg', m: [[i, 'heal' | 'guard', amount], ...] }     deeds beside a great foe, as Arena.deed counts them: heal = whole lives given to others, guard = whole lives taken by me from it
//   { t: 'wt', i, s }                                        taunt: it is after me for s seconds
//   { t: 'wy', p: [peers of my party, without me] }     when it changes, and every 20 s. Counted only if the other says it, too
//   { t: 'wq' }                                              everything again, please (`wl`); at most one in 2 s
//  Unknown numbers are not answered. Nothing here is refused aloud; what is not possible simply does not change the life.
import { KINDS, CREW as GUARDS, lifeOf, worth } from '../src/beasts.js';
import { WILD, wildOf, isLand, quietSpot } from '../src/places.js';
import { REALMS } from '../src/realms.js';
import { AWAY, placeOf } from '../src/minis.js';
import { PLAY } from '../src/lessons.js';
import { Deeds, LEAST, LEARN, LIFE, MORE, present } from '../src/deeds.js';
import { lesson, lapse } from '../src/acts.js';
import { pockets } from '../src/acts_pets.js';
import { toil } from '../src/jobs.js';
import { stats, roll, beaten, item } from '../src/items.js';
import { coins, boxShare } from '../src/bestiary.js';
import { pocket } from '../src/trade.js';
import { ease, thrift } from '../src/orders.js';
import { FOIL, Poise, shaky, sign } from '../src/poise.js';
import { earn } from '../src/wares.js';
import { mark } from '../src/ledger.js';
import { UNHOLY, BLESS } from '../src/ways.js';
import { SIZE, NEAR, SHARE, BONUS } from '../src/social.js';
import { FEED } from '../src/god.js';
import { lift } from '../src/tonic.js';
import { tutor } from '../src/welcome.js';
import { NIMBLE } from '../src/kinds.js';
import { SWIFT, WAKE, hitOf, sure } from '../src/bout.js';
import { powersOn } from '../src/soulpowers.js';
import { HELM_POWERS } from '../src/trophies.js';
import { Might } from './might.mjs';
import { frame } from './ws.mjs';
import { Tale } from './saga.mjs';

export const WIRE = 1;
const FAR_OFF = 6 /* m the places of page and server may differ in the middle of a fight */, GIFT = 0.5 /* of all he can do at once: for the last blow on one that lies there */;
const TICK = 100, CARE = 500 /* ms between two looks at who is where */, SEE = 73, REACH = 28 /* m a blow may come from, and the size of the foe on top */, TALK = 1500 /* ms an owner may be silent */, KEEP = 64 /* m: further away nobody is hunted, and nobody leads it */, HOME = 60, PACE = 14, LEAP = 26 /* m a second, and at once: a jump of a boss, a hard push */,
  REST = 4000 /* ms without a blow until it mends */, CREW = 10000, DOWN = 20000 /* ms somebody who has fallen still counts */, LAG = 131072, HELP = 5, LENT = 0.35, BACK = 300000 /* ms somebody who has gone is remembered */, HELD = 5000 /* ms of a line that stood still which may be made up for at once */, CROWD = [1.5, 1.8] /* so many times what one foe can get, at once and a second, all foes together: skills that roll over a crowd hit now this one, now that one */, TOUCH = 5000 /* ms a blow goes on throwing it about */, ENDS = 16 /* foes one last stroke fells */, WORD = 1200 /* ms a word of somebody who has just lost the lead may still be on its way */,
  /** where an ordinary foe may be that nobody has struck: in its camp (a slime hops about in a wider one), or after somebody. At once: a charge or a leap (18), or a few steps round a stone (6). Measured on
   *  honest pages (S/r28/fin): never 7.1 m from home without a target, never more than 3.3 m at once */
  YARD = [7, 10], HUNT = 28 /* m to its owner: the page gives up at 17, his companions stand beside him, and from here his blows reach it anyway */, RUSH = 3000 /* ms: a charge goes on when he is gone already */, SPRING = [6, 18], STRAY = [0.2, 2] /* and so much further off, a second and at once, whatever the reason */,
  /** what one traveller is paid for: at once, and a second; what is far below his level (price) counts less, down to 0.4. Ordinary ones: 28 in a minute was the most ever seen on an honest page, on foot from camp to camp
   *  without a pause it could be 0.78 a second, on the fastest animal among foes that fall at a touch 1.6; since every one of a camp comes back by itself, 46 in a minute was seen on the auto mode (S/r68), and since six stand in the camps of the high lands 75 (S/r86), 1.25 a second. Great ones: the best geared four who ride from one to the next all over the world would need 4.4 at once and one
   *  every 12 s (S/r28/fin/round.mjs, tour.mjs). Whoever is quicker does not walk */
  GEMMED = { judge: { arbiter: [0.1, 0.1] }, frail: { scarecrow: [0.15, 0.08], mummy: [0.08, 0.04], wormhelm: HELM_POWERS.wormhelm.k, wormrise: HELM_POWERS.wormrise.k } } /* marks that only these crystals and hats leave, and how much at most on ordinary and on great ones (soulpowers.js) */, marks = (t, e, great) => { const on = powersOn(t); return Math.max(0, ...Object.keys(GEMMED[e]).filter(k => on.has(k)).map(k => GEMMED[e][k][+!!great])); }, WAGE = [45, 1.8], PRIZE = [10, 1 / 12], price = (lv, foe) => Math.min(1, Math.max(0.4, 1 - (lv - foe - 5) * 0.025)),
  /** ms a place he has left is still good for a blow: a shot, a wound, a companion who stayed behind. Longer for who can put something down that fights by itself: a turret, a guardian, a trap */
  TRAIL = 12000, TOWER = 24000, TOWERS = { merchant: 'x14', mage: 'x45', archer: 'x24' },
  /** who may call whom, and how many at once */
  CALLS = { king: ['slime', 3], treant: ['shroom', 3], worm: ['scorpion', 2], mammoth: ['wolf', 2], lich: ['skeleton', 3], warlock: ['skeleton', 1], golem: ['shade', 3], darkboar: ['boar', 2], alpha: ['wolf', 2], maneater: ['moth', 2], tiger: ['tigerling', 2], emperor: ['cobra', 2], boneking: ['dread', 1, 'bonebow', 2, 'bonehound', 3], arachne: ['brood', 4], zenith: ['warden', 1, 'legion', 2], warden: ['legion', 2] },
  /** who heals itself by what it does: [at most at once, ms in between, at most in one life]. The soldiers of the fallen heaven are healed by the song of the seraph who stands among them */
  MENDS = { bat: [0.25, 1200, 1e9], phoenix: [0.17, 0, 0.18], ...Object.fromEntries(['legion', 'skyspear', 'skybow', 'seraph', 'warden'].map(k => [k, [0.12, 5000, 0.36]])), /* the siren of the drowned city, and whoever stands with her on that floor */ ...Object.fromEntries(['siren', 'lobster', 'triton', 'hermit', 'pirate', 'angler', 'shark'].map(k => [k, [0.1, 5000, 0.3]])), /* the smoke of the orc seer */ ...Object.fromEntries(['orcaxe', 'orcbow', 'orcseer', 'orcbrute'].map(k => [k, [0.18, 5000, 0.36]])) },
  /** who can make a foe look at him and at nobody else, by which skill and for how many seconds (arts_knight.js; arts_mage_b.js: there it is his golem) */
  TAUNTS = { knight: [['x22', 5], ['x23', 6]], mage: [['x45', 2.5]] }, HEALS = ['s2', 'x12', 'x15', 'x16'] /* what a priest gives others life with */,
  /** the moves of those who have no table of skills: number on the wire -> [seconds it keeps them busy, seconds until the same one may come again]; the golem roars when it is hurt so far */
  MOVES = { slime: { 39: [0.7, 0.7] }, shade: { 32: [1, 1.5], 33: [1.3, 1.7], 34: [0.4, 5], 35: [0, 5] }, golem: { 36: [1.9, 2.4], 37: [1.5, 2], 38: { hp: [0.68, 0.33], w: 1.5 } } },
  NIGH = 30 /* m from home: no further is a great one led by somebody who has not really fought it */, REAL = 0.02 /* of its life: that is really */, STILL = 5000 /* ms in which those who fight it cannot get at it */, SHUT = 60000 /* ms after their last blow in which they would still like to */, BARRED = 30000, AGAIN = 15000, SENT = 12000 /* ms between two times its guards are sent to somebody it cannot get at */, WELL = 15 /* so many helpers of one master teach something */;
for (const k in GUARDS) CALLS[k] = [...(CALLS[k] || []), ...GUARDS[k]]; /* and the guards every great one has */
const isNum = v => typeof v === 'number' && v > -1e9 && v < 1e9, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clip = (v, m) => isNum(v) ? Math.max(-m, Math.min(m, v)) : 0, rows = (L, n) => Array.isArray(L) ? L.slice(0, n).filter(Array.isArray) : [], buf = o => frame(typeof o === 'string' ? o : JSON.stringify(o));
/** a small purse that fills with the clock of the fights */
const purse = (rate, cap, now) => ({ rate, cap, v: cap, t: now }), draw = (b, n, now) => { b.v = Math.min(b.cap, b.v + (now - b.t) / 1000 * b.rate); b.t = now; if (b.v < n) return false; b.v -= n; return true; };
/** how often a skill comes at the most (Mob.begin: its cd less a seventh, and the seconds of warning), and whether this kind lets one skill call the next */
const often = (s, K) => Math.max(0.3, 0.85 * (s.cd || 0) / quick(K) + (s.w || 0)), quick = K => (K.boss || K.mini) && !K.mild ? SWIFT : 1, chains = K => K.chains ??= !!K.skills?.some(s => s.next !== undefined || [s.hit, s.run, s.end].some(f => f && /queue\(/.test(String(f))));
/** metres a second a great one makes at the most: angry, on its feet, and with every leap and charge it has. All others may be thrown about by blows */
/** m it may be further at once than where it was last seen: one kind steps through the air to whoever runs from it */
const leapOf = K => K.leap || LEAP;
const paceOf = K => K.pace ??= !(K.boss || K.mini) || !K.skills ? PACE : Math.max(6, Math.min(PACE, (K.v || 0) * 1.8 + K.skills.reduce((a, s) => a + (s.run && !s.hp && !s.siege /* seldom, and never further than a leap at once */ ? (Math.min(20, s.r?.[1] ?? 9) + 2) / often(s, K) * (chains(K) ? 3 : 1) : 0), 0)));

export class Wild {
  /** game: hero.mjs. o: { now(): ms, rnd(): 0..1, still: no clock of its own (tests) } */
  constructor(game, o = {}) { this.game = game; this.now = o.now || Date.now; this.rnd = o.rnd || Math.random; this.lands = new Map(); this.peers = new Map(); this.last = new Map() /* account, and account/traveller -> who fought for it last */; this.lastT = 0; this.seq = Math.floor(Date.now() / 1000) % 36000 * 1000 /* no number of the server that ran before this one: pages still hold on to those */; this.took = 0 /* ms the last beat took */; this.log = s => game.o?.log?.(s); this.said = new Map() /* error -> when it was last written down */; if (!o.still) { this.timer = setInterval(() => this.safe(() => this.tick()), TICK); this.timer.unref?.(); } }
  close() { clearInterval(this.timer); for (const L of this.lands.values()) for (const f of L.all.values()) if (f.tale) { f.tale.cut = true; this.told(L, f, false); } }
  land(id) { let L = this.lands.get(id); if (L) return L; const w = wildOf(id), now = this.now(); L = { id, all: new Map(), men: new Set(), mail: [], hot: new Set(), moved: new Set(), key: '', careT: 0, kills: 0, camps: w.camps.map(([kind, x, z, n, lv], no) => ({ no, kind, x, z, n, lv: lv || KINDS[kind].lv, live: new Set(), back: [] /* when those who fell return, each in its own time */ })), lairs: w.lairs.map((l, no) => ({ no, kind: l.kind, mini: !!l.mini, at: l.at || [[l.x, l.z]], x: l.x, z: l.z, lv: l.lv || KINDS[l.kind].lv, f: null, due: 0 })), golem: w.golemAt ? { at: w.golemAt, due: now + WILD.first * 1000, need: WILD.kills0, f: null } : null }; for (const l of L.lairs) this.settle(l, now); this.lands.set(id, L); return L; }
  settle(l, now) { if (l.mini) [l.x, l.z] = l.at[placeOf(l.kind, now)]; }

  // ---- who is there
  /** a traveller is in this land from now on, or has a new line: he is told everything */
  came(h) {
    if (!h.p || !isLand(h.land)) return; const now = this.now(); let s = h.wild; const own = `${h.id}/${h.t.id}`, kin = this.last.get(h.id); /* the traveller of the account who fought last */ if (!s && (s = this.last.get(own))) { /* he was away for a moment: what he has done and what he has spent is still his */ s.h = h; h.wild = s; s.might = new Might(); s.down = 0; } if (s && (s.L || s.peer !== h.p.peer)) this.out(h, h.land === s.L?.id); if (!s) s = h.wild = { h, L: null, key: `${h.p.peer}:${h.t.id}` /* of his lines in the lists of deeds, whatever his page is called later */, peer: '', n: 0, told: 0, party: new Set(), might: new Might(), rows: purse(400, 900, now), env: purse(0.05, 3, now) /* whole lives */, end: { t: 0, n: 0 }, heal: purse(1, 8, now), guard: purse(0.3, 3, now), taunt: purse(1, 12, now), says: purse(30, 60, now), near: new Set(), trail: [], down: 0, askT: 0, cut: 0, lag: false }; /* what one account may do in a time is not more because it has several travellers; what one of them has done is not the deed of another */ if (kin && kin !== s && kin.key !== s.key && kin.h.t.id !== h.t.id) for (const k of ['rows', 'env', 'end', 'heal', 'guard', 'taunt', 'says', 'wage', 'prize']) if (kin[k]) s[k] = kin[k]; this.last.set(h.id, s); this.last.set(own, s); s.goneT = 0;
    if (s.peer && s.peer !== h.p.peer) for (const f of this.land(h.land).all.values()) for (const b of ['p', 'b']) if (f.who.get(b + s.key) === s) f.deeds.rows.get(b + s.key).peer = h.p.peer; s.peer = h.p.peer; s.told = s.n; const L = s.L = this.land(h.land); L.men.add(s); this.peers.set(s.peer, s); this.all(s); }
  /** he is gone, or in another land. What he led goes to somebody else at once */
  out(h, stay) { const s = h.wild, L = s?.L; if (!L) return; L.men.delete(s); if (this.peers.get(s.peer) === s) this.peers.delete(s.peer); s.L = null; s.near.clear(); if (!stay) s.trail = []; const now = s.goneT = this.now(); if (now - this.lastT > 60000) { this.lastT = now; for (const [k, q] of this.last) if (!q.L && now - q.goneT > BACK) this.last.delete(k); } if (stay) return; for (const f of L.all.values()) { if (f.held?.s === s) this.loose(L, f); if (f.tg === s) f.tg = null; if (f.owner === s || f.lure?.s === s) { if (f.lure?.s === s) f.lure = null; if (f.owner === s) f.owner = null; this.lead(L, f, now); } } }
  /** the whole of a land */
  all(s) { const L = s.L, now = this.now(); this.post(L); s.lag = false; const [n, at] = this.great(L, now); s.near = new Set([...L.all.values()].filter(f => dist(f, s.h) < SEE)); this.push(s, buf(`{"t":"wl","l":"${L.id}","m":[${[...L.all.values()].map(f => this.text(f)).join()}],"n":${JSON.stringify(n)},"at":${JSON.stringify(at)},"now":${now}}`)); }
  text(f) { return JSON.stringify([f.i, f.kind, f.lv, r2(f.hp), r2(f.max), r2(f.x), r2(f.z), r3(f.h), f.owner?.peer || 0, f.tg?.peer || 0, f.fl, r2(f.hx), r2(f.hz), f.home]); }
  /** when the great ones are back, and where they are at home */
  great(L, now) { const n = {}, at = {}; for (const l of L.lairs) { n[l.kind] = l.f ? 0 : Math.max(0, l.due - now); at[l.kind] = [l.x, l.z]; } const g = L.golem; if (g) { n.golem = g.f ? 0 : Math.max(0, g.due - now); at.golem = g.f ? [g.f.hx, g.f.hz] : g.at[0]; } return [n, at]; }

  // ---- sending. Nothing leaves by itself: it goes into the box of the page (hall.mjs), and everything of one beat is one packet
  push(s, b) { const p = s.h.p; if (!p?.line) return; if (s.lag || p.line.wire?.waiting > LAG) { s.lag = true; return; } p.box.push(b); }
  /** to everybody in this land, with the next beat */
  mail(L, o) { L.mail.push(buf(o)); }
  post(L) { if (!L.mail.length) return; const b = L.mail.length > 1 ? Buffer.concat(L.mail) : L.mail[0]; L.mail = []; for (const s of L.men) this.push(s, b); }
  /** to those who can see this place */
  around(L, f, b, not) { for (const s of L.men) if (s !== not && dist(s.h, f) <= SEE) this.push(s, b); }

  // ---- foes come and go
  born(L, kind, lv, x, z, home, o) { const K = KINDS[kind], now = this.now(), base = lifeOf(K, lv), f = { i: ++this.seq, kind, K, lv, base, max: base, hp: base, x, z, h: r3(this.rnd() * 6.283), hx: x, hz: z, home, owner: null, tg: null, fl: 16, great: !!(K.boss || K.mini), size: K.size || 0.5, deeds: new Deeds(), who: new Map(), hits: new Map(), hurtT: 0, turnT: 0, tgT: 0, calmT: 0, ownT: now, talk: now, go: leapOf(K), goT: now, sentT: now, told: 0, mended: 0, mendT: 0, callT: 0, ...o }; if (f.minion) f.fl |= 1; L.all.set(f.i, f); this.lead(L, f, now, true); (L.new ||= []).push(f); return f; }
  spot(x, z, r) { const a = this.rnd() * 6.2832, d = Math.sqrt(this.rnd()) * r; return [r2(x + Math.sin(a) * d), r2(z + Math.cos(a) * d)]; }
  drop(L, f) { if (f.tale) this.told(L, f, false); L.all.delete(f.i); L.hot.delete(f); L.moved.delete(f); f.gone = true; f.camp?.live.delete(f); if (f.lair?.f === f) f.lair.f = null; if (L.golem?.f === f) L.golem.f = null; if (L.new) L.new = L.new.filter(q => q !== f); }
  vanish(L, L1) { if (!L1.length) return; for (const f of L1) this.drop(L, f); this.mail(L, { t: 'wv', m: L1.map(f => f.i) }); }
  /** somebody has lost the last HP: once for each time he falls. Whoever goes to another land, or begins to play again where he lies, has paid already (hero.mjs) */
  lapse(h) { h.fell = true; h.w.f = 1; /* so that he lies there, too, if his page is gone before it says so */ const e = lapse(h.lv, h.exp); if (!e) return; h.exp -= e; h.dirty = true; h.push(); }
  /** twice a second: who comes, who goes, who leads whom, who mends */
  care(L, now) {
    const men = [...L.men], P = men.map(s => s.h), gone = []; for (const s of men) { const was = s.down; s.down = s.h.p?.m?.[5] === 0 ? s.down || now : 0; if (s.h.p?.m?.[5] > 0) s.h.fell = false; else if (s.down && !s.h.fell) this.lapse(s.h); if (s.down && !was) { this.game.o.count?.add('dead'); this.feed(L, s, now); for (const f of L.all.values()) if (f.tale && dist(f, s.h) < 64) f.tale.fell(s, now); } this.walked(s, now); } const near = (x, z) => { let b = 1e9; for (const h of P) { const d = (h.x - x) ** 2 + (h.z - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
    for (const c of L.camps) { const d = near(c.x, c.z), rare = KINDS[c.kind].rare; if (d > WILD.lose) { if (c.live.size) for (const f of [...c.live]) if (!f.tg && !f.held) gone.push(f); continue; /* what fell here comes back in its own time, wherever its hunter goes meanwhile */ } if (c.back.length) c.back = c.back.filter(t => t > now); if (d > WILD.see) continue; while (c.live.size + c.back.length < c.n) c.live.add(this.born(L, c.kind, c.lv, ...quietSpot(() => this.spot(c.x, c.z, 3.2), near), c.no, { camp: c })); }
    for (const l of L.lairs) { if (l.f) { const f = l.f, d = near(f.x, f.z); if (!f.tg && !f.held && (d > WILD.loseGreat || (l.mini && d > 50 && (([x, z]) => x !== l.x || z !== l.z)(l.at[placeOf(l.kind, now)])))) gone.push(f); continue; } let d = near(l.x, l.z); if (l.mini && d > 50) { this.settle(l, now); d = near(l.x, l.z); } if (d < WILD.seeGreat && now >= l.due + (l.mini && d < 14 ? 20000 : 0)) { l.f = this.born(L, l.kind, l.lv, l.x, l.z, 'L' + l.no, { lair: l }); if (KINDS[l.kind].god && !l.told) { l.told = true; const s = [...L.men].reduce((a, b) => !a || dist(l, b.h) < dist(l, a.h) ? b : a, null); s?.h.world.cry('woke', l.kind); } } }
    const g = L.golem; if (g?.f) { if (near(g.f.x, g.f.z) > 75 && !g.f.tg) { gone.push(g.f); g.due = now + 45000; } } else if (g && (now >= g.due || L.kills >= g.need)) { /* it wakes where somebody is who can stand up to it, and never beside a beginner */ let b = null, bd = 75; for (const a of g.at) { let d = 1e9, no = false; for (const h of P) { const q = Math.hypot(h.x - a[0], h.z - a[1]); if (h.lv < WAKE || !(h.t?.quest?.[0] >= PLAY)) { if (q < 30) no = true; } else d = Math.min(d, q); } if (!no && d < bd) { bd = d; b = a; } } if (b) g.f = this.born(L, 'golem', KINDS.golem.lv, ...this.spot(...b, 2), 'G', { fl: 20 }); }
    /* the helpers go when their master gives up */ if (![...L.all.values()].some(f => f.great && f.tg)) for (const f of L.all.values()) if (f.minion && !f.tg && now - f.ownT > 4000) gone.push(f);
    this.vanish(L, [...new Set(gone)].filter(f => !f.gone));
    for (const f of L.all.values()) { if (f.held && now > f.held.till) this.loose(L, f); if (f.K.heart && f.hits.size && f.hp > 0 && f.hp < f.max) { f.hp = Math.min(f.max, f.hp + f.max * f.K.heart * CARE / 1000); L.hot.add(f); } if (f.owner && now - Math.max(f.talk, f.ownT) > TALK) f.mute = { s: f.owner, till: now + 3000 }; this.crew(L, f, now); this.watch(L, f, now); this.lead(L, f, now); if (!f.tg && !f.held && f.hp < f.max && now - f.hurtT > REST) { f.hp = Math.min(f.max, f.hp + f.max * (f.great ? 0.06 : 0.05) * CARE / 1000); L.hot.add(f); } if (f.hp >= f.max && !f.tg && (f.hits.size || f.poise || f.deeds.rows.size) && now - f.hurtT > REST) this.forget(L, f); }
    for (const s of men) if (s.cared?.length) this.cared(L, s, now);
    /* somebody has come close to one whose place and life he has not heard of for a while */ for (const s of men) { const N = new Set(), a = [], b = []; for (const f of L.all.values()) if (dist(f, s.h) < SEE) { N.add(f); if (!s.near.has(f) && !L.new?.includes(f)) { a.push(this.at(f)); b.push(this.life(f)); } } s.near = N; if (a.length) this.push(s, buf(`{"t":"wm","m":[${a}]}`)); if (b.length) { this.push(s, buf(`{"t":"wh","n":${s.n},"m":[${b}]}`)); s.told = s.n; } if (s.lag && s.h.p?.line && !(s.h.p.line.wire?.waiting > LAG / 4)) this.all(s); }
    const [n, at] = this.great(L, now), key = JSON.stringify([L.lairs.map(l => [l.f ? 0 : l.due, l.x, l.z]), g && [g.f ? 0 : g.due]]); if (key !== L.key) { if (L.key) this.mail(L, { t: 'wk', n, at }); L.key = key; } }
  /** a fight is over: into the book of the owner (saga.mjs) */
  told(L, f, won, list = f.deeds.list) { if (!f.tale) return; this.safe(() => this.game.saga?.end(f, L.id, won, list, r => f.who.get(r.id), s => s.L ? this.mates(L, s, true).length : 0)); f.tale = null; }
  /** nobody fights it any more and it is whole again: as if nothing had been */
  forget(L, f) { if (f.tale) this.told(L, f, false); f.deeds = new Deeds(); f.who.clear(); f.hits.clear(); f.push = null; f.mended = 0; f.called = 0; for (const i in f.casts) f.casts[i].n = 0; f.poise = null; f.max = f.hp = f.base; L.hot.add(f); if (f.fl & 4 && f.great) this.flag(L, f, f.fl & ~4); }
  flag(L, f, fl) { if (f.fl === fl) return; f.fl = fl; this.mail(L, { t: 'wf', i: f.i, f: fl }); }
  /** the more fight it, the more life it has; the share of what is left stays the same. Everybody counts by what he brings: whoever does a third of what the strongest does is a whole
   *  fighter, who only tickles it is none */
  crew(L, f, now) {
    const k = f.K.more || (f.K.boss ? MORE : f.K.mini ? 0.3 : f.K.skills ? 0.2 : 0); if (!k || !f.hits.size) return; let top = 0, n = 0; for (const q of f.hits.values()) { q.now = now - q.t < CREW ? this.recent(q, now) : 0; top = Math.max(top, q.now); } if (!top) return;
    for (const q of f.hits.values()) if (q.now) n += this.weight(q, 'w', 3 * q.now / top, now);
    const max = f.base * (1 + Math.max(0, n - 1) * k); if (Math.abs(max - f.max) < 0.5) return; f.hp *= max / f.max; f.max = max; L.hot.add(f); }
  /** in quarters, and slowly down: who only takes a breath is still one of them */
  weight(q, k, x, now) { const w = Math.min(1, Math.floor(x * 4) / 4), t = k + 'T'; if (w >= (q[k] || 0) || x < 0.1 || now - q[t] > CREW) { q[k] = w; q[t] = now; } return q[k]; }

  // ---- who leads a foe, and whom it is after
  fit(L, s, f, now) { return s && s.L === L && !s.down && !!s.h.p?.line && !(f.mute?.s === s && now < f.mute.till) && !(f.barred && now < (f.barred.get(s.h.id) || 0)) && dist(s.h, f) <= KEEP; }
  /** those beside s who really fight it, still stand and have hit it in the last ms. old = also who has not got at it for so long that he counts no more */
  others(L, f, s, now, ms, old) { return [...f.hits.values()].filter(q => q.s !== s && (old ? q.all > 0.0002 : q.w > 0) && now - q.t < ms && this.fit(L, q.s, f, now)); }
  /** he leads it about and does not fight: for a while it is after somebody else */
  bar(f, s, now, how) { (f.barred ||= new Map()).set(s.h.id, now + BARRED); if (f.lure?.s === s) f.lure = null; if (f.tg === s) f.tg = null; this.no(s, `${f.kind} led ${how}`, now); }
  /** a great one is after somebody who does nothing to it, and none of those who fight it gets at it any more */
  watch(L, f, now) { if (f.barred && !f.tg && !this.others(L, f, null, now, SHUT, true).length) f.barred = null; /* nobody else is left: then it is his */ const s = f.tg; if (!f.great || !s || f.held) return; const O = this.others(L, f, s, now, 4 * STILL); if (this.idle(f, s, O) && O.every(q => now - q.t > STILL) || this.hogs(L, f, s, now)) this.bar(f, s, now, 'where nobody gets at it'); }
  /** he keeps it for himself: once he has fought it, but now he hardly touches it, a tenth of what he can, and none of the others has got at it for a while. (Who only runs from it for ten seconds and strikes again is
   *  still a fighter; after longer than that somebody else may have it.) Is it long, he is measured by the best of them */
  hogs(L, f, s, now) { if (!f.great || now - f.ownT < 2 * STILL /* it has only just come to him */) return false; const O = this.others(L, f, s, now, SHUT, true); if (!O.length) return false; const q = f.hits.get(s), n = q ? this.recent(q, now) : 0, t = Math.min(...O.map(o => now - o.t)); return t > STILL && n < 0.1 * (q?.peak || 1) || t > 2 * STILL && n < 0.1 * Math.max(...O.map(o => o.peak || 0)); }
  /** something no honest page says: written down, at most once a minute for each */
  no(s, what, now) { s.nos = (s.nos || 0) + 1; this.game.guard?.mark(what.startsWith('a wage') ? 'reap' : 'herd', { h: s.h, what }); if (now - (s.noT || 0) > 60000) { s.noT = now; this.log(`${s.h.name || 'guest'} (${s.h.t.job || 'novice'} ${s.h.lv}): refused, ${what} (${s.nos})`); } return 0; }
  recent(q, now) { return q.sum * Math.exp((q.t - now) / 6000); }
  lead(L, f, now, quiet) {
    let t = this.fit(L, f.tg, f, now) ? f.tg : null, o = f.owner; if (f.held) t = null; else if (f.lure && now < f.lure.till && this.fit(L, f.lure.s, f, now)) t = f.lure.s; else if (f.hits.size && (!t || now - f.turnT > 3000)) { let b = null, bv = 0; for (const q of f.hits.values()) { if (now - q.t > CREW || q.t <= f.calmT || !this.fit(L, q.s, f, now)) continue; const v = this.recent(q, now); if (v > bv) { bv = v; b = q.s; } } if (b && b !== t) { const q = t && f.hits.get(t); if (!t || !q && bv > 0 || q && bv > this.recent(q, now) * 1.3) t = b; } }
    if (t) o = t; else if (!this.fit(L, o, f, now)) { let b = null, bd = KEEP, c = null, cd = 1e9; for (const s of L.men) { const d = dist(s.h, f); if (d < bd && this.fit(L, s, f, now)) { bd = d; b = s; } if (d < cd && s.h.p?.line && s !== f.mute?.s) { cd = d; c = s; } } o = b || c || (o?.L === L && o.h.p?.line ? o : null); }
    if (t !== f.tg) { f.turnT = f.tgT = now; } if (o === f.owner && t === f.tg) return; if (o !== f.owner) { if (f.owner) f.was = { s: f.owner, t: now }; f.ownT = f.talk = now; f.go = leapOf(f.K); f.goT = now; } f.owner = o; f.tg = t; if (!quiet) this.say(L, f); }
  say(L, f) { this.mail(L, { t: 'wn', i: f.i, p: f.owner?.peer || 0, g: f.tg?.peer || 0 }); }

  // ---- the beat
  at(f) { return `[${f.i},${r2(f.x)},${r2(f.z)},${r3(f.h)}]`; }
  life(f) { return `[${f.i},${r2(f.hp)},${r2(f.max)}]`; }
  tick() {
    const now = this.now(), t0 = performance.now(); for (const L of this.lands.values()) this.safe(() => { /* whatever goes wrong in one land, the others go on */
      if (!L.men.size) { if (L.all.size) { for (const f of [...L.all.values()]) this.drop(L, f); if (L.golem) L.golem.due = Math.max(L.golem.due, now + 45000); } L.mail = []; L.hot.clear(); L.moved.clear(); return; }
      for (const s of L.men) this.pulse(s, now); if (now - L.careT >= CARE) { L.careT = now; this.safe(() => this.care(L, now)); /* and what moves here goes on moving */ } if (L.new?.length) { this.mail(L, `{"t":"wb","m":[${L.new.map(f => this.text(f)).join()}]}`); for (const s of L.men) for (const f of L.new) if (dist(f, s.h) < SEE) s.near.add(f); } L.new = null; this.post(L);
      const M = [...L.moved].map(f => [f, this.at(f)]), H = [...L.hot].map(f => [f, this.life(f)]); L.moved.clear(); L.hot.clear(); for (const s of L.men) { const { x, z } = s.h; let a = '', b = ''; for (const [f, t] of M) if (f.owner !== s && (f.x - x) ** 2 + (f.z - z) ** 2 < SEE * SEE) a += a ? ',' + t : t; for (const [f, t] of H) if ((f.x - x) ** 2 + (f.z - z) ** 2 < SEE * SEE) b += b ? ',' + t : t; if (a) this.push(s, buf(`{"t":"wm","m":[${a}]}`)); if (b || s.told !== s.n) { s.told = s.n; this.push(s, buf(`{"t":"wh","n":${s.n},"m":[${b}]}`)); } } });
    this.took = performance.now() - t0; }

  // ---- words of a page. The answer is what they cost on top; less than nothing, because a good fighter has a lot to say and each word is small
  hear(h, q) {
    const s = h.wild, L = s?.L, now = this.now(); if (typeof q.t !== 'string' || q.t[0] !== 'w' || q.t.length !== 2) return null; if (!L) return 0.2; switch (q.t) {
      case 'wo': return this.where(L, s, q, now); case 'wd': return this.blows(L, s, q, now); case 'ws': return this.skill(L, s, q, now); case 'wg': return this.deeds(L, s, q, now);
      case 'wt': { const f = L.all.get(q.i), t = h.t, most = (Object.hasOwn(TAUNTS, t.job || '') ? TAUNTS[t.job] : []).reduce((a, [k, n]) => t.sk?.[k] > 0 ? Math.max(a, n) : a, 0); if (!f || !isNum(q.s) || q.s <= 0) return 0; if (!most) return this.no(s, 'a taunt he has not learned', now); if (!this.fit(L, s, f, now) || !this.reach(s, f, now) || !draw(s.taunt, 1, now)) return 0; f.lure = { s, till: now + Math.min(most, q.s) * 1000 }; this.lead(L, f, now); return 0; }
      case 'wc': return this.call(L, s, q, now); case 'wj': return this.duel(L, s, q, now);
      case 'wu': { const f = L.all.get(q.i), m = f && Object.hasOwn(MENDS, f.kind) && MENDS[f.kind]; if (!m || f.owner !== s || !(q.k > 0) || !isNum(q.k) || now - f.mendT < m[1] || f.hp <= 0) return 0.5; const k = Math.min(q.k, m[0], m[2] - f.mended); if (k <= 0) return 0.5; f.mendT = now; f.mended += k; f.hp = Math.min(f.max, f.hp + f.max * k); L.hot.add(f); return 0; }
      case 'wy': s.party = new Set((Array.isArray(q.p) ? q.p : []).slice(0, SIZE - 1).filter(p => typeof p === 'string' && p.length === 8 && p !== s.peer)); return 0.5;
      case 'wq': if (now - s.askT > 2000) { s.askT = now; this.all(s); } return 2; } return null; }
  /** may it have got there since its last place? Home it may at any time: there it goes at once when it finds no way. Whoever has been struck or thrown may fly far, and a great one leaps as its kind does; any other
   *  walks at its own pace, and further from home than its camp only after somebody beside its owner s (hunts): nobody gathers them from all over the land. What came late over a bad line has had the time for it */
  step(f, s, x, z, now, hunts) {
    const d = Math.hypot(x - f.x, z - f.z), off = Math.hypot(x - f.hx, z - f.hz), dt = (now - f.goT) / 1000; f.goT = now;
    if (f.great || f.held || now - f.hurtT < TOUCH || f.push && now - f.push.t < TOUCH) f.go = Math.min(leapOf(f.K), f.go + dt * paceOf(f.K)); else {
      const w = s.h.p?.line?.wire, late = now - (w?.gapT || 0) < 2500 ? Math.min(HELD, w.gap) / 1000 : 0, v = (f.K.v || 4) * 2 + 2, yard = Math.max(YARD[f.K.skills ? 0 : 1], Math.hypot(f.x - f.hx, f.z - f.hz) + 0.05); if (hunts && !s.down && dist(f, s.h) <= HUNT) { if (now - (f.huntT || 0) >= RUSH) f.go += SPRING[1] - SPRING[0]; /* the first thing it does may be to leap at him */ f.huntT = now; } const after = now - (f.huntT || 0) < RUSH; f.go = Math.min(SPRING[after || now - f.ownT < 2000 ? 1 : 0] + late * v, f.go + dt * v);
      if (off > yard && !after && !draw(f.stray ||= purse(...STRAY, now), off - yard, now)) return false; }
    if (d > f.go) return off < 3; if (!f.held) f.go -= d; return true; }
  /** a great one is led further and further off, away from those who fight it, by somebody who has hardly touched it */
  astray(L, f, s, x, z, now) { const d = Math.hypot(x - f.hx, z - f.hz); return f.great && d > NIGH && d > Math.hypot(f.x - f.hx, f.z - f.hz) && (this.idle(f, s, this.others(L, f, s, now, CREW)) || this.hogs(L, f, s, now)); }
  /** or it is brought to somebody who has nothing to do with it, and is no friend of his: then it goes home */
  dumped(L, f, s, x, z) { const d = Math.hypot(x - f.hx, z - f.hz); return f.great && d > NIGH && d > Math.hypot(f.x - f.hx, f.z - f.hz) && !(f.hits.get(s)?.all >= REAL) && [...L.men].some(q => q !== s && !f.hits.has(q) && !(s.party.has(q.peer) && q.party.has(s.peer)) && Math.hypot(q.h.x - x, q.h.z - z) < 18); }
  /** he does next to nothing to it, and the others do: less than a tenth of what the best of them has done. Two who are both weak are both fighters */
  idle(f, s, O) { const v = f.hits.get(s)?.all || 0; return v < REAL && O.length > 0 && v * 10 < Math.max(...O.map(q => q.all || 0)); }
  /** where an owner has them */
  where(L, s, q, now) {
    const back = []; for (const r of rows(q.m, 60)) { const f = L.all.get(r[0]), x = r[1], z = r[2]; if (!f || f.owner !== s || !isNum(x) || !isNum(z)) continue; f.talk = now; const d = Math.hypot(x - f.x, z - f.z), off = Math.hypot(x - f.hx, z - f.hz);
      if (!this.step(f, s, x, z, now, r[4] === 1)) { this.no(s, `a leap of ${f.kind}`, now); if (now - (f.backT || 0) > 1000) { f.backT = now; back.push(f); } continue; } if (this.astray(L, f, s, x, z, now)) { this.bar(f, s, now, 'off'); this.lead(L, f, now); back.push(f); continue; } if (off > HOME || this.dumped(L, f, s, x, z)) { f.x = f.hx; f.z = f.hz; f.go = leapOf(f.K); f.tg = null; f.hits.clear(); f.lure = null; f.hurtT = 0; f.backT = now; if (f.tale) f.tale.home++; this.say(L, f); back.push(f); continue; }
      if (!f.held) { if (d > 0.005 || now - f.sentT > 900) { f.sentT = now; L.moved.add(f); } f.x = x; f.z = z; if (isNum(r[3])) f.h = r[3] % 6.2832; } f.fl &= ~16;
      if (r[4] === 1 && !f.tg && !f.held && !s.down && !(f.barred && now < (f.barred.get(s.h.id) || 0))) { f.tg = s; f.tgT = now; this.say(L, f); } else if (r[4] === 0 && f.tg === s && now - f.tgT > 1500 && !(f.lure && now < f.lure.till)) { f.tg = null; f.lure = null; f.tgT = f.calmT = now /* old blows are forgiven */; this.say(L, f); } }
    for (const f of back) this.around(L, f, buf({ t: 'wz', i: f.i, x: r2(f.x), z: r2(f.z) })); return -0.3; }
  skill(L, s, q, now) {
    const f = L.all.get(q.i), i = q.s; if (!f || f.owner !== s || f.hp <= 0 || !Number.isInteger(i) || i < 0 || i > 63 || !isNum(q.x) || !isNum(q.z) || !isNum(q.h) || !draw(s.says, 1, now)) return 0; const d = Array.isArray(q.d) && q.d.length <= 6 && q.d.every(isNum) ? q.d.map(r2) : undefined;
    if (i !== 63 && !this.turn(f, i, q, d, now)) return this.no(s, `move ${i} of ${f.kind}`, now); if (!f.held) { if (Math.hypot(q.x - f.hx, q.z - f.hz) > HOME || this.astray(L, f, s, q.x, q.z, now) || this.dumped(L, f, s, q.x, q.z) || !this.step(f, s, q.x, q.z, now, f.tg === s)) return this.no(s, `move ${i} of ${f.kind} so far away`, now); f.x = q.x; f.z = q.z; L.moved.add(f); }
    if (f.tale && f.K.skills?.[i]?.siege) { f.tale.shut++; const m = f.tg && f.tale.men.get(f.tg.key); if (m) m.shut++; }
    this.around(L, f, buf({ t: 'ws', i: f.i, s: i, h: r3(q.h), x: r2(q.x), z: r2(q.z), g: f.tg?.peer || 0, d }), s); return -0.3; }
  /** is it this move's turn? Each has its own time to rest (twice in a row it may come when somebody else has just taken the lead), all together take the time they take, and what
   *  is done only once each time it is hurt so far comes so often: one more than that, because the word may be here before the blow */
  turn(f, i, q, d, now) {
    const K = f.K, own = Object.hasOwn(MOVES, f.kind) ? MOVES[f.kind][i] : null, m = own || (i < 32 ? K.skills?.[i] : null); if (!m) return false; if (d?.length > 3 && !own && Math.hypot(d[0] - q.x, d[1] - q.z) > (m.hp ? 45 : (m.r?.[1] ?? 9) + 6)) return false;
    const c = (f.casts ||= {})[i] ||= { n: 0, at: -1e9, b: m.hp ? null : purse((chains(K) ? 3.4 : 1.15) / (own ? own[1] : often(m, K)), chains(K) ? 4 : 2, now) }, busy = f.busy ||= purse(1, 6 /* the longest of all takes 4.2 */, now), cost = Array.isArray(own) ? own[0] : ((m.w || 0) + (m.run ? 0 : m.act || 0) + (own ? 0 : m.rec ?? 0.4)) / 1.6 / quick(K) /* as fast as anger makes it; a charge may end at the first wall */;
    if (m.hp && c.n >= this.hurtBy(f, m.hp) + this.ahead(c.n, c.at, now)) return false; if (c.b && !draw({ ...c.b }, 1, now)) return false; if (!draw(busy, cost, now)) return false; if (c.b) draw(c.b, 1, now); c.n++; c.at = now; return true; }
  /** by hand against a great one (src/poise.js): k 1 = broke into its big move, 2 = rolled through a blow at the last moment, 3 = the last blow while it lies there. Everybody near hears what came of it; what did not count only he himself */
  duel(L, s, q, now) {
    const f = L.all.get(q.i), k = q.k; if (!f || f.hp <= 0 || !f.great || f.minion || !shaky(f.K) || s.down || f.held || ![1, 2, 3].includes(k) || !draw(s.foils ||= purse(1.5, 5, now), 1, now) || !this.fit(L, s, f, now)) return 0.5; const P = f.poise ||= new Poise(), d = dist(f, s.h) - f.size; let r = 0;
    /* the move he speaks of must have been begun a moment ago: as long as its sign lasts at the most, frozen as it may be, and the word on its way */ const cast = (big, more) => { let at = 0; for (const i in f.casts) { const c = f.casts[i], m = f.K.skills?.[i]; if (c.at > at && now - c.at < more + (big ? sign(f.kind, +i) * 2000 : m ? Math.min(6000, ((m.w || 0) + (m.act || 0)) * 1500 + 2500) : 5000) && (!big || sign(f.kind, +i))) at = c.at; } return at; };
    if (k === 1) { if (d <= FOIL.near + FAR_OFF && cast(true, 1200)) r = P.foil(s.key, now, 1500); } else if (k === 2) { const at = d <= FOIL.near + 2 * FAR_OFF && cast(false, 0), y = at && P.row(s.key); if (at && !(y.cast === at && y.twice > 1) /* one move has two blows to roll through at the most */) { r = P.dodge(s.key, now); if (r) { y.twice = y.cast === at ? y.twice + 1 : 1; y.cast = at; } } } else if (d <= FOIL.reach + FAR_OFF && P.finish(s.key, now, 1500)) { r = 1; /* more than he can do at once by himself: his purse gets it beforehand */ this.pay(f, s, 0, now, {}); const g = f.pay.get(s); g.v = Math.min(1, g.v + GIFT); s.purse.v = Math.min(CROWD[0], s.purse.v + GIFT); }
    if (r) this.around(L, f, buf({ t: 'wj', i: f.i, k, p: s.peer, r, v: r3(P.share), n: P.falls })); else if (k === 1) this.push(s, buf({ t: 'wj', i: f.i, k, r: 0, w: Math.max(0, Math.round(FOIL.wait * 1000 - (now - P.foilT))) })); return 0; }
  hurtBy(f, hp) { return hp.filter(k => f.hp < f.max * k).length; }
  /** one before its time, but not again and again by letting it heal in between */
  ahead(n, at, now) { return n || now - at > AGAIN ? 1 : 0; }
  call(L, s, q, now) { const f = L.all.get(q.i), c = f && Object.hasOwn(CALLS, f.kind) && CALLS[f.kind], j = c && typeof q.k === 'string' ? c.indexOf(q.k) : -1; if (j < 0 || f.owner !== s || !f.tg || !Number.isInteger(q.n) || q.n < 1) return 0.5; const by = q.by === 1; /* sent to whoever shoots at it from where it cannot come (siege.js): only its guards, and not again for a while */ if (by) { if (!GUARDS[f.kind]?.includes(q.k) || now - (f.flankT ?? -1e9) < SENT || dist(f, f.tg.h) > KEEP) return 0.5; f.flankT = now; } else if (now - f.callT > 4000) { /* they come when the skill comes that calls them */ const hp = (f.K.skills || [MOVES.golem[38]]).flatMap(q => q.hp || []); if (hp.length ? (f.called || 0) >= this.hurtBy(f, hp) + this.ahead(f.called, f.callT, now) : now - f.callT < 6000) return 0.5 + this.no(s, `helpers of ${f.kind}`, now); f.called = (f.called || 0) + 1; f.callT = now; f.calls = {}; } let n = by ? Math.min(q.n, GUARDS[f.kind][1]) : Math.min(q.n, c[j + 1] - (f.calls[q.k] || 0)); for (const m of L.all.values()) if (m.of === f.i) f.kin = (f.kin || 0) + 1; n = Math.min(n, HELP - (f.kin || 0)); f.kin = 0; if (n < 1) return 0.5; if (!by) f.calls[q.k] = (f.calls[q.k] || 0) + n; const o = by ? f.tg.h : f; for (let i = 0; i < n; i++) { const a = this.rnd() * 6.28, r = by ? 0 /* he may stand on a narrow ledge, and only the pages know the heights: they spread them round him (settle) */ : f.size + 1.6; const m = this.born(L, q.k, Math.min(KINDS[q.k].lv, f.lv), r2(o.x + Math.sin(a) * r), r2(o.z + Math.cos(a) * r), 'M' + f.i, { minion: true, of: f.i, nth: f.kids = (f.kids || 0) + 1, owner: s, tg: f.tg }); m.tgT = now; } return 0; }

  // ---- blows
  /** where he was in the last seconds */
  walked(s, now) { const T = s.trail, h = s.h, l = T.at(-1); if (l && Math.hypot(l.x - h.x, l.z - h.z) < 3) l.t = now; else T.push({ x: h.x, z: h.z, t: now }); while (now - T[0].t > TOWER || T.length > 60) T.shift(); }
  /** can a blow of his be there: from where he stands, or from where he stood a moment ago. What he has thrown, set on fire or put down goes on without him */
  reach(s, f, now) { const far = REACH + f.size; if (dist(f, s.h) <= far) return true; const t = s.h.t, k = Object.hasOwn(TOWERS, t.job || '') && t.sk?.[TOWERS[t.job]] > 0 ? TOWER : TRAIL; return s.trail.some(p => now - p.t < k && dist(f, p) <= far); }
  book(f, s) { const id = 'p' + s.key, r = f.deeds.rows.get(id); if (f.who.get(id) !== s) f.who.set(id, s); return r || f.deeds.row(id, { name: s.h.t.name, peer: s.peer, lv: s.h.lv }); }
  /** the last secret of two classes ends a crowd in one go: so many foes within a few seconds, and then not again until the skill is back */
  last1(s, f, now) { this.limit(s, f.kind, now); const e = s.end; if (now - e.t > 4000) { if (now - e.t < s.might.end * 1000) return false; e.t = now; e.n = 0; } return ++e.n <= ENDS; }
  /** back to where it belongs */
  home(L, f, now) { f.x = f.hx; f.z = f.hz; f.go = leapOf(f.K); f.goT = f.backT = now; this.around(L, f, buf({ t: 'wz', i: f.i, x: r2(f.x), z: r2(f.z) })); }
  /** somebody who fought the god of all bosses has fallen beside him: he drinks a little of that life (god.js) */
  feed(L, s, now) { for (const f of L.all.values()) if (f.K.god && f.hits.has(s) && f.hp < f.max && now >= (s.fedT || 0) && dist(s.h, f) <= FEED.r) { s.fedT = now + FEED.wait * 1000; f.hp = Math.min(f.max, f.hp + f.max * FEED.part); L.hot.add(f); } }
  /** how strong he can be against it: [at once, a second] */
  limit(s, kind, now, again) { const h = s.h, v = this.lent(h); if (s.might.due(now, again)) s.might.look(h.t, Math.max(h.lv, v), now, this.gifts(s, now), v); return s.might.of(kind); }
  /** the blessings his party can really give him: who stood beside him a moment ago, and what they have learned */
  gifts(s, now) { const G = s.gifts ||= {}, o = {}; for (const m of this.mates(s.L, s)) { const t = m.h.t; if (t.adv) for (const id in BLESS) { const [job, k] = BLESS[id], r = t.job === job && t.sk[k] || 0; if (r) G[id] = [r, now + 65000]; } } for (const id in G) if (G[id][1] > now) o[id] = G[id][0]; return o; }
  /** the level he has on loan (acts_grow.js), 0 = none */
  lent(h) { const v = h.lend === true && Object.hasOwn(REALMS, h.land) && !REALMS[h.land].noLend ? REALMS[h.land].lv[1] : 0; return v > h.lv ? v : 0; }
  blows(L, s, q, now) {
    const h = s.h, R = rows(q.m, 80), F = rows(q.f, 24), out = new Map(); if (Number.isSafeInteger(q.n) && q.n >= 0) s.n = q.n; if (!R.length && !F.length) return 0; if (!draw(s.rows, R.length + F.length, now)) return 1; if (s.down && now - s.down > DOWN) return 0;
    const tell = (f, was = f.owner) => { let o = out.get(f); if (!o) out.set(f, o = { v: [0, 0, 0], u: 0, f: [], was }); return o; };
    for (const [i, d0, by = 0, how = 0, vx, vy, vz, stun] of R) { const f = L.all.get(i); const push = vx || vy || vz || stun; if (!f || f.hp <= 0 || !isNum(d0) || !(d0 > 0 || (d0 === 0 && push)) || (by !== 0 && by !== 4 && !(how === 2 && by > 0 && by < 4) /* what the island did to a foe counts for whoever struck it last, also when a page from before says that a made-up companion pushed it */) || !Number.isInteger(how) || how < 0 || how > 3 || (f.held && f.held.s !== s) || !this.reach(s, f, now)) continue;
      let who = s, d = d0; const W = out; if (!d) { /* only a push, or a head that spins */ if (f.great && !f.hits.has(s)) continue; } else if (how === 2) { /* against a wall, down a cliff, into the water: whoever pushed it last */ if (!(f.owner === s || f.was?.s === s && now - f.was.t < WORD /* it fell while his word was on its way */) || f.great || f.K.heavy || f.K.rare || now < (f.backT || 0) + 1000) continue; const P = [f.push, ...f.hits.values()].reduce((a, q) => q && q.s.L === L && now - q.t < TOUCH && !(a && a.t >= q.t) ? q : a, null); /* nobody has struck it: then it was its own feet, and it goes home */ if (!P) { if (d >= 1) this.home(L, f, now); continue; }
        who = P.s; d = d >= 1 ? f.hp : Math.min(0.95, d) * f.max; /* it is paid like a blow, and a few times out of a small purse of its own */ const own = who === s ? this.pay(f, s, d, now, W, true) : 0; if (own < d) d = f.lv <= who.h.lv + 10 && draw(s.env, (d - own) / f.max, now) ? d : own; }
      else if (how === 3) { const job = h.t.job; if (!(h.t.sk?.x26 > 0) || !(job === 'assassin' && f.hp <= f.max * 0.27 || job === 'priest' && UNHOLY.has(f.kind)) || f.great || f.K.heavy || !this.last1(s, f, now)) { /* then it is a blow like others */ d = this.pay(f, s, d, now, W); } else d = f.hp; }
      else d = this.pay(f, s, d, now, W);
      if (!(d > 0) && d0) continue; const was = f.owner; if (d > 0) this.hurt(L, f, who, Math.min(d, f.hp), now); if (vx || vy || vz) f.push = { s, t: now }; if (f.hp <= 0) { this.fall(L, f, who, now); continue; } if (push) { const heavy = f.great || f.K.heavy, u = heavy ? this.dizzy(f, s, stun, now) : stun; if (heavy && !u) continue; const o = tell(f, was), V = [vx, vy, vz].map(v => clip(v, 30)); if (!heavy && draw(((f.shoves ||= new Map()).get(s) || f.shoves.set(s, purse(60, 60, now)).get(s)), Math.hypot(...V), now)) V.forEach((v, j) => { o.v[j] += v; }); o.u = Math.max(o.u, Math.min(4, Math.max(0, clip(u, 4)))); } }
    for (const [i, e, k, t] of F) { const f = L.all.get(i); if (!f || typeof e !== 'string' || !/^[a-z]{1,8}$/.test(e) || !isNum(k) || !isNum(t) || !this.reach(s, f, now) || (f.held && f.held.s !== s) || (e === 'bound' && (f.great || f.K.heavy)) || Object.hasOwn(GEMMED, e) && !(marks(h.t, e, f.great) && this.marked(s, f, e, Math.min(k, marks(h.t, e, f.great)), t, now))) continue; tell(f).f.push([e, r2(clip(k, Object.hasOwn(GEMMED, e) ? marks(h.t, e, f.great) : e === 'crack' ? 0.3 : 20)), r2(Math.max(0, clip(t, Object.hasOwn(GEMMED, e) ? 4 : 12)))]); }
    for (const [f, o] of out) { if (f.gone) continue; const head = { t: 'wp', i: f.i, p: s.peer }, fx = o.f.length ? { f: o.f } : null; if (f.owner && (f.owner !== s || o.was !== s /* his from this blow on: it was not his to push before */)) this.push(f.owner, buf({ ...head, ...(o.v.some(Boolean) ? { v: o.v.map(r2) } : {}), ...(o.u ? { u: r2(o.u) } : {}), ...fx })); if (fx) { const b = buf({ ...head, ...fx }); for (const p of L.men) if (p !== s && p !== f.owner && dist(p.h, f) <= SEE) this.push(p, b); } } return -0.3; }
  /** the marks of crystals that everybody gains by have their pauses here too, a little shorter than on the page (soulpowers.js): and judged is only one he has struck or that is after him */
  marked(s, f, e, v, t, now) { if (e === 'judge' && !f.hits.has(s) && f.tg !== s) return false; const M = s.marks ||= new Map(), g = +!!f.great, w = e === 'judge' ? 7500 : 5500, on = powersOn(s.h.t), k = (e === 'judge' ? [e + f.i] : Object.keys(GEMMED[e]).filter(q => on.has(q) && GEMMED[e][q][g] >= v).sort((a, b) => GEMMED[e][a][g] - GEMMED[e][b][g]).map(q => e + q) /* crystals and hats leave it, each with its own pause: the weakest that can have done it */).find(q => now - (M.get(q) ?? -1e9) >= w); if (!k) return false; if (M.size > 60) for (const [q, at] of M) if (now - at > 9000) M.delete(q); M.set(k, now); if (e === 'judge') f.judgeT = now + Math.max(0, clip(t, 4)) * 1000 + 1500; return true; }
  /** nobody throws a great one, and few make its head spin: a knight with his last secret, and for a moment the animals, if it is no boss. Not again and again, whoever does it */
  dizzy(f, s, u, now) { const t = s.h.t, knight = t.job === 'knight' && t.sk?.x16 > 0, most = knight ? 2.2 : !f.K.boss && !f.K.mild && t.pets?.length ? 1.5 : 0; u = Math.min(most, clip(u, 4)); if (!(u > 0)) return 0; const a = knight ? s.spin ||= purse(0.11, 2.5, now) : s.spun ||= purse(0.3, 3, now); return draw(a, u, now) && draw(f.spin ||= purse(0.3, 4.4, now), u, now) ? u : 0; }
  /** as much of it as he can have done. Two purses, full at 1 = all he can do to one foe at once, whatever he wears and whatever it is: his own for this foe, and one for all foes together (CROWD), so that the next foe
   *  is no new start. A skill that sweeps over many takes the same from each: of one word (W) only the foe that got the most counts there; sum = every bit counts. Where nothing was heard for a while, the line stood
   *  still: what comes then all together was dealt meanwhile */
  pay(f, s, d, now, W, sum) {
    const more = now < (f.judgeT || 0) ? 1.1 : 1, limit = (...a) => { const M = this.limit(...a); return more > 1 ? M.map(v => v * more) : M; }; /* everybody deals more to one that is judged */ let M = limit(s, f.kind, now); const lv = Math.max(s.h.lv, this.lent(s.h)), flow = M[1] / M[0] / 1000 * Math.min(1, 0.06 + 2 * sure(hitOf(lv, s.might.hit), lv, f.K, f.lv, NIMBLE.has(f.kind))) /* HIT against FLEE: what goes past does nothing. Twice of it and a little: luck may be with him */, w = s.h.p?.line?.wire, b = s.purse ||= { v: CROWD[0], t: now, did: 0 }, P = f.pay ||= new Map(); let q = P.get(s);
    /* silence alone earns nothing: he must have been at it before, in earnest: at this one, or if it is no great one at any */ const held = now - (w?.gapT || 0) < 2500 ? Math.min(HELD, w.gap) * flow : 0, told = p => held && p && now - p.t < w.gap + 4000 ? Math.min(held, 30 * p.did) : 0, lateB = told(b), late = f.great ? told(q) : Math.max(told(q), lateB); if (!q) P.set(s, q = { v: 1 + late, t: now, did: 0 });
    if (b.W !== W) { b.W = W; b.top = 0; b.on = new Map(); b.v = Math.min(CROWD[0] + lateB * CROWD[1], b.v + (now - b.t) * flow * CROWD[1]); b.did *= Math.exp((b.t - now) / 6000); b.t = now; } q.did *= Math.exp((q.t - now) / 6000); q.v = Math.min(1 + late, q.v + (now - q.t) * flow); q.t = now;
    const was = sum ? b.top : b.on.get(f) || 0, room = Math.max(0, Math.min(q.v, b.v + b.top - was)); let c = d / M[0]; if (c > room && !sum) { /* perhaps he has just put on something better */ M = limit(s, f.kind, now, true); c = d / M[0]; }
    if (c > room) { if (!sum) { s.cut += d - room * M[0]; if (c - room > 0.15) this.game.guard?.mark('hit', { h: s.h, by: Math.min(2, c - room), what: f.kind }); if (now - (s.cutT || 0) > 60000) { s.cutT = now; this.log(`${s.h.name || 'guest'} (${s.h.t.job || 'novice'} ${s.h.lv}): blows on ${f.kind} stronger than he can be, cut by ${Math.round(s.cut)}`); } } c = room; d = c * M[0]; }
    q.v -= c; q.did += c; b.did += c; if (sum) b.v -= c; else { b.on.set(f, was + c); if (was + c > b.top) { b.v -= was + c - b.top; b.top = was + c; } } const loan = s.might.loan; if (loan && d > 0) { const D = f.deeds.loan ||= new Map(); D.set(s, Math.max(loan, D.get(s) || 0)); } return d; }
  hurt(L, f, s, d, now) { if (f.fl & 4 ? false : f.great) this.flag(L, f, f.fl | 4); if (f.mute?.s === s) f.mute = null; let q = f.hits.get(s); const fresh = !q || now - q.t > CREW; if (!q) f.hits.set(s, q = { s, sum: 0, t: now }); const k = Math.exp((q.t - now) / 6000); q.sum = q.sum * k + d; q.peak = Math.max(q.peak || 0, q.sum); q.all = (q.all || 0) + d / f.base; q.t = now; f.hp -= d; f.hurtT = now; this.book(f, s).dmg += d / f.base; if (f.great && !f.minion) this.safe(() => (f.tale ||= new Tale(now)).blow(s, f, d / f.base, now)); q.own = (q.own || 0) + d; if (s.h.auto) q.auto = (q.auto || 0) + d; if (f.hp > 0 && f.hp < 0.005) f.hp = 0; L.hot.add(f); if (f.hp > 0) { if (fresh) this.crew(L, f, now); if (!f.tg) this.lead(L, f, now); } }
  deeds(L, s, q, now) { const t = s.h.t, heals = t.job === 'priest' && HEALS.some(k => t.sk?.[k] > 0); for (const [i, k, v] of rows(q.m, 12)) { const f = L.all.get(i); if (!f?.great || !isNum(v) || v <= 0 || dist(f, s.h) > KEEP || !f.hits.size) continue; if (k === 'guard' && draw(s.guard, Math.min(3, v), now)) this.book(f, s).guard += Math.min(3, v); else if (k === 'heal') { if (!heals) this.no(s, 'healing he has not learned', now); else if (draw(s.heal, Math.min(8, v), now)) (s.cared ||= []).push({ f, v: Math.min(8, v), till: now + 3000 }); } } return 0; }
  /** what he says he has healed must be seen: friends of his party who fight it have more life than a moment ago. What nobody sees went to his made-up companions (tally) */
  cared(L, s, now, all) { const M = this.mates(L, s, true); s.cared = s.cared.filter(c => { if (c.f.gone && c.f !== all) return false; for (const m of M) if (c.v > 0 && m.up > 0 && now - m.upT < 3000 && c.f.hits.get(m)?.all >= REAL / 4) { const n = Math.min(c.v, m.up * 1.25); m.up -= n / 1.25; c.v -= n; const r = this.book(c.f, s); r.heal += n; c.f.tale?.man(s, now); (r.for ||= new Set()).add(m.peer); } if (c.v > 0.001 && c.f !== all && now < c.till) return true; return false; }); }
  /** the life of everybody, as his page tells it: how much it went up */
  pulse(s, now) { const v = s.h.p?.m?.[5]; if (!(v >= 0)) return; if (v > s.hp) { s.up = Math.min(3, (now - s.upT < 3000 ? s.up : 0) + Math.min(1, v) - s.hp); s.upT = now; if (s.hp > 0) s.rise = (s.rise || 0) + Math.min(1, v) - s.hp; } s.hp = Math.min(1, v); s.dip = Math.min(s.dip ?? 1, s.hp); }
  /** words count beside blows, never instead of them: what one has taken from it for others, and given to companions nobody else sees, is worth no more than what he and they have done; nor is the life he gave to friends worth more than all they did with it */
  tally(L, f, now) { for (const s of L.men) if (s.cared?.length) this.cared(L, s, now, f); for (const r of f.deeds.rows.values()) if (!r.bot) { let b = 0, w = 0; for (const q of f.deeds.rows.values()) { if (q.bot && q.peer === r.peer) b += q.dmg; if (r.for?.has(q.peer)) w += q.dmg; } r.heal = Math.min(r.heal, (r.dmg + b + w) / LIFE.heal) + Math.min(r.free || 0, (r.dmg + b) / LIFE.heal); r.free = 0; r.guard = Math.min(r.guard, r.dmg / LIFE.guard); } }

  // ---- a fall, and what everybody gets
  fall(L, f, by, now, quiet) {
    if (f.K.rises && !(f.fl & 2) && !f.minion) { f.fl |= 2; f.hp = f.max * 0.4; L.hot.add(f); this.mail(L, { t: 'wr', i: f.i, hp: r2(f.hp), max: r2(f.max) }); return; }
    const { K } = f; if (f.great) this.tally(L, f, now); for (const r of f.deeds.rows.values()) if (!r.bot) { const s = f.who.get(r.id); if (s?.L !== L || !s.h.p) r.bot = r.left = true; /* gone before it fell */ } const men = [...f.deeds.rows.values()].filter(r => !r.bot), pals = r => [...f.deeds.rows.values()].find(q => q.id === 'b' + r.id.slice(1)); const alone = new Set([...f.deeds.rows.values()].filter(r => !r.left).map(r => r.peer)).size === 1 && ![...f.deeds.rows.values()].some(r => r.left && r.dmg > 0.03); if (alone) for (const r of men) r.me = true; let list = f.deeds.list; this.told(L, f, true, list); this.drop(L, f); L.kills++;
    let back; if (f.camp) this.empty(f, now); if (f.lair) { back = f.lair.mini ? (AWAY[0] + this.rnd() * (AWAY[1] - AWAY[0])) * 1000 : (K.back || WILD.boss) * 1000; f.lair.due = now + back; f.lair.told = false; } if (f.home === 'G' && L.golem) { back = WILD.golem * 1000; L.golem.due = now + back; L.golem.need = L.kills + WILD.kills; }
    /* what each of them gets. Made-up friends win for the one they belong to, as if they were one fighter */ const won = new Map(), all = list.reduce((a, r) => a + r.pts, 0) || 1, count = Math.max(1, list.filter(r => !r.bot).length); for (const r of list) { if (r.bot) continue; const s = f.who.get(r.id), b = pals(r), v = b ? list.find(q => q.id === b.id)?.pts || 0 : 0; won.set(s, { r, share: (r.pts + v) / all, part: alone ? 1 : Math.max(r.part, v > r.pts && v / all >= LEAST ? 0.6 * Math.max(0.2, Math.min(1, v / all * (count + 1) * 2)) : 0), best: r.mvp && !!K.boss }); }
    for (const r of list) if (r.bot && !r.left) { const s = f.who.get(r.id); if (s?.L === L && s.h.p && !won.has(s) && r.pts / all >= LEAST) won.set(s, { r, share: r.pts / all, part: alone ? 1 : 0.6 * Math.max(0.2, Math.min(1, r.pts / all * (count + 1) * 2)), best: false }); }
    const out = { t: 'wx', i: f.i, p: by?.peer || 0, x: r2(f.x), z: r2(f.z), k: f.kind }; if (f.great) { out.r = list.slice(0, 12).map(r => ({ id: r.peer + (r.id[0] === 'b' ? ':b' : ''), peer: r.peer, name: r.name, lv: r.lv, bot: r.bot ? 1 : 0, rank: r.rank, mvp: r.mvp ? 1 : 0, share: r3(r.share), part: r3(won.get(f.who.get(r.id))?.part ?? 0), dmg: r3(r.dmg), heal: r2(r.heal), guard: r2(r.guard) })); if (back) out.back = Math.round(back); } if (!quiet) this.mail(L, out);
    const paid = new Set(won.keys()), exp = worth(K, f.lv) * (f.minion ? f.nth > WELL ? 0 : 0.3 : 1); for (const [s, w] of won) { if (s.down && now - s.down > DOWN) continue; if (!this.wage(s, f, won.size, now)) continue; const mates = this.mates(L, s); this.safe(() => this.reward(s, f, exp, w, mates.length)); if (!f.minion || f.great) for (const m of mates) if (!paid.has(m)) { paid.add(m); this.safe(() => this.learn(m, f, exp)); } }
    /* the helpers fall with their master */ if (f.great) for (const m of [...L.all.values()]) if (m.minion && (m.of === f.i || (K.mini ? dist(m, f) < 26 : K.boss))) { m.hp = 0; if (!m.deeds.rows.size) for (const [id, s] of f.who) if (id[0] === 'p') { this.book(m, s).dmg = 1; } this.fall(L, m, by, now); } }
  /** an error stops nothing but itself, and the same one is written down at most once a minute: ten times a second it would fill the disk */
  safe(f) { try { return f(); } catch (e) { const s = String(e?.stack || e), k = s.split('\n').slice(0, 2).join(), t = Date.now(); if (t - (this.said.get(k) || 0) < 60000) return; if (this.said.size > 200) this.said.clear(); this.said.set(k, t); this.log('wild: ' + s); } }
  /** those of his party who stand close by: both have to say so */
  mates(L, s, lying) { const o = []; for (const p of s.party) { const m = this.peers.get(p); if (m && m !== s && m.L === L && (lying || !m.down) && m.party.has(s.peer) && dist(m.h, s.h) <= NEAR) o.push(m); } return o; }
  /** is there still a wage for it? The foe has fallen in any case, and everybody else gets his. men = so many have a share in it */
  wage(s, f, men, now) { return f.minion || draw(f.great ? s.prize ||= purse(PRIZE[1], PRIZE[0], now) : s.wage ||= purse(WAGE[1], WAGE[0], now), price(s.h.lv, f.lv) / (f.great ? 1 : men), now) || !!this.no(s, `a wage for ${f.kind}: more than anybody can fell`, now); }
  /** what one who took part wins */
  reward(s, f, exp, { part, share, best }, n) {
    const h = s.h, w = h.world, t = h.t, { K } = f, lv = h.lv, H = f.hits.get(s), idle = H?.own ? (H.auto || 0) / H.own : +h.auto, lazy = ease(idle) /* the auto mode did it */, play = f.poise?.bonus(s.key) || 0 /* and this is for what his own hands did */, S = stats(t), trial = Math.max(this.lent(h), f.deeds.loan?.get(s) || 0) /* a loan that has helped against it counts to the end */, kind = f.kind, boss = K.boss || (K.mini && 'mini'), rnd = w.rnd, ev = { t: 'won', i: f.i, kind, lv: f.lv, x: r2(f.x), z: r2(f.z), exp: 0, loot: [], part: r3(part), best, L: [] }; if (f.minion) ev.minion = 1;
    let e = exp * lazy * (trial ? LENT : 1) * lesson(lv, f.lv, toil) * (part > 0 || share >= LEAST ? 1 : Math.max(0.05, share / LEAST)) * (1 + n * BONUS) * (1 + (S.exp || 0) + lift(t, 'exp') + tutor(t, lv)) * (1 + play); if (play) ev.play = play; const lent = trial > lv && lv + 8 < f.lv;
    if (part > 0 && !f.minion) { const keep = ([id]) => { const I = item(id); return !(I.slot || I.pslot || I.egg || I.lamp === 2 || I.soul || I.boost || I.box); }; let d = roll(lent ? { ...t, pity: { ...t.pity } } : t, kind, boss, rnd, f.lv, part, lazy); d = d.filter(([id]) => !item(id).box || rnd() < boxShare(h.lv, f.lv)); if (lent) d = d.filter(keep); const [lo, hi] = coins(f.lv, boss), c = Math.round((lo + rnd() * (hi - lo)) * part * (1 + (S.gold || 0)) * (lent ? 0.2 : 1) * thrift(idle) * (1 + play));
      if (!lent && !boss) { const q = pockets(t, kind, f.lv, rnd, lazy); if (q.length) { d.push(...q); ev.pocket = q; } } if (best && !lent) { const q = present(f.lv, rnd); d.push(...q); ev.present = q; }
      if (c > 0) { earn(t, c); d.push(['gold', c]); } for (const [id, m] of d) { if (id === 'gold') continue; if (pocket(t, id, m)) (ev.full ||= []).push(id); } ev.loot = d; }
    mark(t, 'loot'); /* before the tale is told, or its step would take the loot for its own */ w.grow(e); if (!f.minion && (part > 0 || share >= LEAST)) { beaten(t, kind); this.tell(ev, h, { do: 'slay', kind, lv: f.lv }); } else if (f.minion) this.tell(ev, h, { do: 'fell', kind, lv: f.lv }); for (const [id] of ev.loot) { if (id === 'gold') continue; const I = item(id); if (I.soul || I.boost || I.pslot || I.lure || I.egg || I.lamp === 2) this.tell(ev, h, { do: 'get', id }); if (I.soul) w.cry('soul', I.soul); if (I.lair && I.slot === 'hat') w.cry('helm', id); }
    if (best) { const m = exp * lazy * LEARN * (trial ? LENT : 1) * lesson(lv, f.lv, toil) * (1 + lift(t, 'exp') + tutor(t, lv)); w.grow(m); ev.learn = r2(m); e += m; w.cry('mvp', kind); } ev.exp = r2(e); mark(t, 'loot'); h.dirty = true; h.push({ ev: [ev] }); }
  /** a friend of the party who stood beside it */
  learn(s, f, exp) { const h = s.h, e = exp * SHARE * ease(+h.auto) * lesson(h.lv, f.lv, toil) * (1 + lift(h.t, 'exp') + tutor(h.t, h.lv)), ev = { t: 'won', i: f.i, kind: f.kind, lv: f.lv, x: r2(f.x), z: r2(f.z), exp: r2(e), loot: [], part: 0, best: false, share: 1, L: [] }; h.world.grow(e); if (!f.minion) this.tell(ev, h, { do: 'slay', kind: f.kind, lv: f.lv, share: 1 }); h.dirty = true; h.push({ ev: [ev] }); }
  tell(ev, h, q) { const L = this.game.story(h, q); if (Array.isArray(L) && L.length) ev.L.push(...L); }

  /** its place in the camp is empty until its own time has come */
  empty(f, now) { f.camp.back.push(now + (f.K.rare || WILD.camp) * 1000); }

  // ---- for the catching of creatures (acts_pets.js)
  /** the foe i, if it lives, is close enough to him and not in somebody else's rope; or null */
  get(h, i) { const s = h?.wild, f = s?.L && Number.isSafeInteger(i) ? s.L.all.get(i) : null; return f && f.hp > 0 && !f.minion && dist(f, h) <= REACH + f.size && !(f.held && f.held.s !== s) ? f : null; }
  /** nobody else can hurt it for so long, and it stays where it is */
  hold(h, i, sec) { const f = this.get(h, i); if (!f || f.great) return false; const L = h.wild.L, now = this.now(); f.held = { s: h.wild, till: now + Math.min(60, Math.max(0, sec || 0)) * 1000 + 1500 /* whoever took it lets it go himself */ }; this.flag(L, f, f.fl | 8); this.lead(L, f, now); return true; }
  loose(L, f) { f.held = null; this.flag(L, f, f.fl & ~8); this.lead(L, f, this.now()); }
  /** it is free again; heal: true = with all its life, or the share it gets back */
  free(h, i, heal) { if (typeof h !== 'object') [h, i, heal] = [null, h, i]; let L = h?.wild?.L, f = L?.all.get(i); if (!f) for (const q of this.lands.values()) if (q.all.has(i)) { L = q; f = q.all.get(i); break; } if (!f || !f.held || (h && f.held.s !== h.wild)) return false; if (heal) { f.hp = Math.min(f.max, f.hp + f.max * (heal === true ? 1 : Math.max(0, +heal || 0))); L.hot.add(f); } this.loose(L, f); return true; }
  /** it was caught: { kind, lv, exp } */
  taken(h, i) { const f = this.get(h, i); if (!f || f.great) return null; const L = h.wild.L, now = this.now(); this.vanish(L, [f]); L.kills++; if (f.camp) this.empty(f, now); return { kind: f.kind, lv: f.lv, exp: worth(f.K, f.lv) }; }
}
