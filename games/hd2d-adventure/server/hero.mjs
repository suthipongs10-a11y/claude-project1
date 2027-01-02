// The travellers of everybody who plays right now, as the server knows them: money, things, level, companions. A page only says what its player wants to do
// (src/acts.js); it is done here, with the server's own dice and clock, and what has changed goes back. The page has mostly done the same already, so
// nobody waits. What a page claims to own is never asked.
//
//   page -> { t: 'go', k?: the session it had, slot?, who?: which of the account's travellers (src/cast.js), and his id, new?: { name, sex, hair, hue } a new one in that slot, ops?: [[i, name, args, place], ...] said before and not answered, m?: where it is now }     place = [land, x, z]
//           { t: 'a', i: running number, a: name, v: [args] }     { t: 'w', q: small wishes (place, SP, orders, team), h: sum of what it believes to own }     { t: 'bye' }     { t: 'ok' } is somebody there? The answer is the same word
//   here -> { t: 'hero', k, i: last act done, q: the whole save, rs: [[i, answer], ...], cast: the travellers of the account }     { t: 'r', i, r: answer, d: changes, l: [level, exp], e: why }
//           { t: 'd', d, l, e, ... }  something happened by itself     { t: 'none' } there is no traveller yet     { t: 'cast', cast } not that one: these are there     { t: 'moved' } it is played somewhere else now
import { nameStep } from '../src/gems.js';
import { isSeat, seats, turnTo, settle, dismiss, briefs } from '../src/cast.js';
import crypto from 'node:crypto';
import { MADE } from '../src/social.js';
import { act, done, ACTS, ASKS, TICKS, RISES, told, diff, patch, sum, grow, own } from '../src/acts.js';
import '../src/acts_goods.js'; import '../src/acts_grow.js'; import '../src/acts_pets.js'; import '../src/acts_people.js';
import { keepTonic } from '../src/tonic.js';
import { advert, NO_SIGN } from '../src/ads.js';
import { signed } from '../src/trade.js';
import { revive, stats, tidy, VERSION, SLOTS, valid, item, give, keepBore, plus } from '../src/items.js';
import { PETS, release } from '../src/pets.js';
import { isEgg } from '../src/eggs.js';
import { DISHES } from '../src/food.js';
import { signOf, closeStall, knownWants, keepRoom } from '../src/trade.js';
import { minds } from '../src/acts_goods.js';
import { COATS } from '../src/kinds.js';
import { TALES } from '../src/tales.js';
import { tree, usualKeys, keepPages, widen, BAR, filled } from '../src/jobs.js';
import { watch, news } from '../src/ledger.js';
import { farFrom, arrive, isLand, SQUARE, warpsOf, gatesOf } from '../src/places.js';
import { clean } from '../src/orders.js';
import { Bucket } from './limits.mjs';
import { frame } from './ws.mjs';
import { MOVES } from './count.mjs';
import { Wild } from './wild.mjs';
import { VEIL } from './accounts.mjs';

const isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), num = (v, a, b, d) => typeof v === 'number' && v >= a && v <= b ? v : d, copy = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
const STORE = 25000 /* ms between two savings of somebody who goes on playing */, SLOW = 10000 /* clocks are told again */, KEEP = 60 /* answers kept for a page whose line broke */, REACH = 4 /* m a place may be off: the word where somebody is comes late */;
export const SPEED = 24, LEAP = 70; // metres a second, and how many may come at once
const HOPS = 6, HOP = 8000 /* so many journeys by crystal or into another land at once, and the ms until there is one more: whoever makes more finds the foes there a little later */;
const AWAY = 12 /* s of way somebody may have gone while his line was broken */, LATE = 120000 /* ms for which a swap is told again to somebody who was away just then */;
const OLD_FORGE = 'ค่าตีบวกเปลี่ยนแล้ว โหลดหน้านี้ใหม่ก่อน แล้วค่อยตี';
const BORN = 6, AGAIN = 6e5 /* so many of his travellers get the farmer's things one after the other, and the ms until there is one more: they are worth coins, and to begin anew costs nothing */, CHESTS = 20 /* and so many chests of the lands: ten for one traveller */;

const USUAL = usualKeys();
/** a stored traveller, as this version can go on with him. An update may have taken a thing or a kind away: what nobody knows any more goes, or its owner could not come in at all.
 *  Everything else stays as it is, to the last number. gone = gets the names of what went */
export function known(t, gone = []) {
  const drop = (o, k, is) => { if (!is) { gone.push(k); delete o[k]; } }, list = (L, is) => Array.isArray(L) ? L.filter(e => is(e) || (gone.push(String(e?.[0])), false)) : [];
  for (const b of ['bag', 'store']) { if (!isObj(t[b])) t[b] = {}; for (const k in t[b]) drop(t[b], k, valid(k)); }
  t.pets = Array.isArray(t.pets) ? t.pets : []; for (let i = t.pets.length; i--;) if (!own(PETS, t.pets[i]?.k)) { gone.push(String(t.pets[i]?.k)); t.pets[i] ||= {}; for (const k of release(t, i)) give(t, k); } for (const p of t.pets) for (const s of ['hat', 'charm']) if (p[s] && !valid(p[s])) { gone.push(p[s]); p[s] = null; }
  t.nest = list(t.nest, e => isEgg(e?.[0])); if (t.stall) for (const k of ['list', 'sold']) t.stall[k] = list(t.stall[k], e => valid(e?.[0])); knownWants(t, gone);
  if (valid(t.hat) && item(t.hat).fashion) { if (typeof t.overhat !== 'string') t.overhat = t.hat; t.hat = null; } /* both kinds of hats shared one place once */
  for (const s of SLOTS) if (t[s] && !t.bag[t[s]]) t[s] = null; if (t.coat && !own(COATS, t.coat[0])) t.coat = null; t.tonic = keepTonic(t.tonic); if (t.room !== undefined) keepRoom(t, t.room); if (t.bore) { const B = t.bore; delete t.bore; keepBore(t, B); } if (t.meal && !own(DISHES, t.meal[0])) t.meal = null;
  for (const n in t.sk) drop(t.sk, n, own(tree(t), n)); t.keys = t.keys.map(n => own(tree(t), n) || USUAL.includes(n) /* a novice has the button of the great skill already */ ? n : null); if (t.leaf !== undefined || t.leaves) keepPages(t, t.leaf, t.leaves); for (const id in t.tales) drop(t.tales, id, own(TALES, id)); if (t.track && !t.tales[t.track]) t.track = null; if (Array.isArray(t.friends)) t.friends = t.friends.filter(f => !MADE.includes(f?.id)); stats(t); return t; }

/** what he has already had of the letters and the codes of the owner of this server (somsee.mjs): got = letter -> when, cup = coupon -> how often, at = when, ops = the last codes that went through; and of the shop for diamonds (cash.mjs): dia = how many he has, sum = how many ever came, tops = which top-ups he has had, have = what is his for good, buys = the last purchases. His page does not hear of it */
const postOf = q => { const o = isObj(q) ? q : {}, O = k => isObj(o[k]) ? { ...o[k] } : {}, S = k => Array.isArray(o[k]) ? o[k].filter(s => typeof s === 'string') : [], N = k => Number.isSafeInteger(o[k]) && o[k] > 0 ? o[k] : 0; return { got: O('got'), cup: O('cup'), at: O('at'), ops: S('ops'), dia: N('dia'), sum: N('sum'), tops: S('tops'), have: S('have'), buys: Array.isArray(o.buys) ? o.buys.filter(Array.isArray) : [] }; };

export class Hero {
  constructor(game, id, q, name) {
    const lv = Math.min(120, Math.max(1, Math.floor(+q?.l?.[0]) || 1)); this.game = game; this.id = id; this.name = name; this.p = null; this.k = q?.k && q.srv ? q.k : crypto.randomBytes(9).toString('base64url'); this.i = q?.srv && Number.isSafeInteger(q.i) ? q.i : 0; this.rs = q?.srv && Array.isArray(q.rs) ? q.rs.filter(Array.isArray) : [] /* [number, answer, 1 = its page waits for it] */; this.dealt = q?.srv && isObj(q.dealt) ? q.dealt : null /* the last swap somebody else has settled with him (deal.mjs) */; this.gone = Date.now() + 15000; this.post = postOf(q?.post); /* also of one who has not been here since before the server kept them: what belongs to the account was just given to him (cast.js) */ this.made = 0 /* since when there is this account */;
    { let t = null; const gone = []; if (q?.srv && q.t?.v === VERSION) try { t = known(q.t, gone); } catch (e) { game.o.log(`${name || 'guest'} ${id}: read like an old save, ${e.stack}`); } if (gone.length) game.o.log(`${name || 'guest'} ${id}: nobody knows ${gone.slice(0, 20).join(' ')} any more`); this.t = t || revive(q?.t, lv); } if (this.t) { for (const L of [this.t.friends, this.t.asked]) for (const f of Array.isArray(L) ? L : []) if (f?.by && !VEIL.test(f.by)) f.by = q?.srv && game.o.veil?.(f.by) || null; /* the names of their accounts stood there once. What a page wrote is not translated: it could try out names that way */ this.t.id ||= crypto.randomBytes(8).toString('hex').slice(0, 12); if (!this.t.job) delete this.t.kit; widen(this.t, this.post.have.filter(i => i === 'page').length); /* the pages of his buttons belong to the account */ /* only those who try the classes out have one: every weapon of a class at once */ watch(this.t); } this.lend = false; /* strength on loan, asked for by his page */ this.auto = false; /* the auto mode is on, says his page */ this.seen = []; /* [what happened, what the errands made of it]: for the eyes of his page */ this.lv = lv; this.exp = filled(q); this.g = isObj(q?.g) ? q.g : Array.isArray(q?.g) ? { home: q.g } : {}; this.o = isObj(q?.o) ? q.o : {}; this.y = isObj(q?.y) ? q.y : {};
    this.w = { r: isLand(q?.r) ? q.r : 'home', p: Array.isArray(q?.p) && q.p.length === 3 && q.p.every(Number.isFinite) ? q.p : null, s: +q?.s || 0, a: isObj(q?.a) ? q.a : undefined, f: q?.f ? 1 : 0 }; this.fell = !!q?.f; /* he lies there, and what that costs is paid */ this.land = this.w.r; [this.x, , this.z] = this.w.p || [...arrive(this.land), 0].toSpliced?.(1, 0, 0) || [0, 0, 0]; this.far = LEAP; this.farT = Math.min(Date.now(), +q?.d?.[1] || Date.now()); this.since = Date.now(); this.dirty = false; this.savedT = Date.now(); this.slowT = 0; this.tickT = Date.now(); this.acts = new Bucket(20, 90); this.way = Array(16).fill(0); /* metres gone since the last tick, by how: the fifth number of `mv` (crowd.js), 8 more in the saddle */ this.shadow = copy(this.t); this.told = [this.lv, this.exp]; this.cries = []; this.m = 0 /* how many changes the page was sent since it had the whole of it */;
    const h = this; /** the world of this traveller, as src/acts.js wants it */ this.world = { server: true, game, hero: h, get t() { return h.t; }, get lv() { return h.lv; }, get exp() { return h.exp; }, get land() { return h.land; }, get x() { return h.x; }, get z() { return h.z; }, rnd: game.o.rnd || (() => crypto.randomInt(2 ** 48 - 1) / (2 ** 48 - 1)), now: () => Date.now(), near: (who, r) => farFrom(h.land, who, h.x, h.z) <= r + REACH, grow: e => { const n = grow(h, e); if (e > 0) { game.o.count?.add('exp', e); game.guard?.won(h, 0, 0, e); game.diary?.won(h, 0, 0, e); } if (n) game.grown(h); return n; }, tell: ev => { const L = game.story(h, ev); if (L.length || ev.do === 'wings' || ev.do === 'god') { h.seen.push([ev, L]); if (h.seen.length > 40) h.seen.shift(); } return L; }, cry: (k, v) => game.cry(h, k, v), /** strength on loan: the level it gives him, 0 = none */ get lent() { return game.lent(h); }, get g() { return h.g; }, get o() { return h.o; }, get y() { return h.y; } }; }
  /** the save, as the pages have always written it, and what only the server needs to know */
  save() { const { old, off, news, grew, hen, chic, paths, show, ...t } = this.t, { r, p, s, a, b, f } = this.w; return { srv: 1, k: this.k, i: this.i, r, p: p || undefined, l: [this.lv, this.exp], bar: BAR, s, g: this.g, o: this.o, y: Object.fromEntries(Object.entries(this.y).filter(([, t]) => t > Date.now())), ...(f ? { f: 1 } : {}), ...(a ? { a } : {}), b, w: 'me', t, d: [this.since, Date.now()] }; }
  /** the same for the disk: with the last answers his page may still wait for. The line may come back only after he was put away here, or after this server was started anew */
  book() { const rs = this.rs.filter(e => e[2] && (JSON.stringify(e[1])?.length || 0) < 1500).slice(-5), late = this.dealt && Date.now() - this.dealt.at < LATE; return { ...this.save(), ...(this.post.ops.length || Object.keys(this.post.got).length || Object.keys(this.post.cup).length || this.post.tops.length || this.post.buys.length || this.post.have.length || this.post.dia ? { post: this.post } : {}), ...(rs.length ? { rs } : {}), ...(late ? { dealt: this.dealt } : {}) }; }
  /** what everybody may see of him, whatever his page says */
  get card() { const { id, name, sex, hair, hue, job, adv, gem } = this.t; return { id, name, sex, hair: hair || 0, hue: hue || 0, job: job || null, adv: !!adv, lv: this.lv, ex: nameStep(gem?.done.length || 0), shop: this.shop }; }
  /** his shop, for everybody's eyes: the land, where it stands, what is on the sign, 1 = a stall of wood, the goods with their prices, W: what he buys and what he pays for one. null = there is none. Whoever sits behind a cloth has one only while he does */
  get shop() { const S = this.t.stall; return S?.open && (S.list.length || S.want) && (!S.rug || minds(this.world)) ? { l: S.land, a: S.at, n: signOf(this.t), w: S.rug ? 0 : 1, L: S.list, ...(S.want ? { W: S.want } : {}) } : null; }
  /** what changed since the page was last told; {} = nothing */
  change(quiet) { const d = diff(this.shadow, this.t), o = {}; if (d.length) { patch(this.shadow, d); o.d = d; } if (this.lv !== this.told[0] || this.exp !== this.told[1]) o.l = this.told = [this.lv, this.exp]; const e = news(this.t); if (e.length) { this.game.o.count?.book(e); for (const q of e) if (q.gold > 0 && q.why !== 'fair' /* what he paid to put it out, back again */ && !MOVES.has(q.why) && !(q.why === 'sold' && q.who)) { this.game.guard?.won(this, 0, q.gold, 0); this.game.diary?.won(this, 0, q.gold, 0); } } if (e.length && !quiet) o.e = e; if (this.seen.length) { o.s = this.seen; this.seen = []; } if (o.d || o.l) this.dirty = true; return o; }
  send(q) { if (q.t === 'r' || q.t === 'd') this.m++; const w = this.p?.line?.wire; if (w && !w.shut) w.send(frame(JSON.stringify(q))); }
  /** tells the page what happened without its doing. more = what else belongs to it (who fell, what was found) */
  push(more) { const c = this.change(); if (more || c.d || c.l || c.e || c.s) this.send({ t: 'd', ...c, ...more }); }
  /** the whole of it: at the beginning, after a broken line, and when the page believes something else */
  full(more) { const q = copy(this.save()); for (const k of ['old', 'off', 'news', 'grew', 'hen', 'chic', 'paths']) if (this.t[k]) { q.t[k] = this.t[k]; delete this.t[k]; } this.shadow = copy(this.t); this.told = [this.lv, this.exp]; this.game.o.count?.book(news(this.t)); this.m = 0; this.send({ t: 'hero', k: this.k, i: this.i, q, ...more }); }
}

export class Game {
  /** o: { accounts, realm, log, hall() , extra: { name: (game, hero, ...args) => answer or a promise of one } acts that belong to several people, rnd: dice (tests) } */
  constructor(o) { this.o = o; this.heroes = new Map(); this.extra = Object.assign(Object.create(null), o.extra); this.hops = new Map() /* account -> { v, t }: the journeys it has left */; this.begins = [] /* functions (hero) => promise: before the page hears of its traveller */; this.wild = this.fight = new Wild(this); this.timer = setInterval(() => { try { this.tick(); } catch (e) { o.log('game: ' + e.stack); } }, 1000); this.timer.unref?.(); }
  get hall() { return this.o.hall(); }
  of(p) { const h = p.id && this.heroes.get(p.id); return h && h.p === p ? h : null; }

  // ---- words of a page. The answer is what they cost
  hear(p, q) {
    if (q.t === 'go') { this.go(p, q); return (q.new ? 40 /* it is written down at once */ : 20) + (Array.isArray(q.ops) ? Math.min(200, q.ops.length) * 0.5 : 0) /* one word, but the work of many, and all of him is told again */; } const h = this.of(p); if (!h) return q.t === 'a' || q.t === 'w' || q.t === 'bye' ? 1 : null;
    switch (q.t) { case 'a': return this.act(h, q.i, q.a, q.v); case 'w': this.wish(h, q.q); /* only if nothing is on its way to it, and against what it was told: a clock may have moved something since */ if (Number.isSafeInteger(q.h) && q.i === h.i && q.m === h.m && !h.busy && q.h !== sum(h.shadow, h.told[0])) { if (Date.now() - (h.oddT || 0) > 60000) { h.oddT = Date.now(); this.o.log(`${h.name || 'guest'}: the page believed something else`); this.guard?.mark('odd', { h }); } this.heal(h); return 8; } return 1; case 'ok': /* is somebody there? */ h.send({ t: 'ok' }); return 0.5; case 'bye': this.leave(h); return 1; } return this.fight ? this.fight.hear(h, q) : null; }
  /** somebody begins to play, or comes back after the line was broken */
  go(p, q) {
    const wire = p.line.wire; wire.stop(); this.begin(p, q).catch(e => { this.o.log('go: ' + e.stack); wire.close(1011, 'sorry'); }).finally(() => wire.go()); }
  async begin(p, q) {
    /* its line was closed before this word had its turn: it moves nobody any more */ if (this.hall.people.get(p.peer) !== p) return;
    { const why = this.closed?.(p); if (why) return this.shutOut(p, why); } const id = p.id, seed = this.o.open && isObj(q.new?.seed) ? q.new.seed : null /* only for tests: a traveller from outside */; if (seed) delete q.new; const say = o => p.line?.wire.send(frame(JSON.stringify(o))); if (!id) return say({ t: 'none', out: 1 }); let h = this.heroes.get(id); const neu = isObj(q.new) && typeof q.new.name === 'string' && !(q.k && h?.k === q.k && h.t) ? q.new : null, slot = isSeat(q.slot) ? q.slot : null; if (seed) h ||= await this.wake(id); else if (neu || (slot !== null && !q.k)) { const r = await this.seat(id, slot, neu, q.who); if (!(r instanceof Hero)) return say(r); h = r; } else if (!h) { h = await this.wake(id); if (h === false) return say({ t: 'none', out: 1 }); } if (!seed && h && this.heroes.get(id) !== h) return; /* somebody else was quicker */
    if (seed) { const o = h; h = this.instead(id, new Hero(this, id, seed, h?.name), p); this.same(h, o); h.sown = true; h.made ||= (await this.o.accounts.read(id))?.made || 0; }
    if (!h?.t) return say({ t: 'none' }); const back = !!q.k; /* a line that comes back by itself takes nothing away from the page somebody has pressed 'play' on meanwhile */ if (back && q.k !== h.k) return say({ t: 'moved' }); /* its line was closed while it waited here: nobody would ever fetch this traveller again */ if (this.hall.people.get(p.peer) !== p) return; { const why = this.closed?.(p); /* or meanwhile */ if (why) return this.shutOut(p, why); } if (h.p && h.p !== p) { h.send({ t: 'moved' }); this.out?.(h); }
    /* every 'play' is a session of its own: what the page before it still has to say does not count any more */ if (!back) { h.k = crypto.randomBytes(9).toString('base64url'); h.rs = []; h.dealt = null; h.lend = h.auto = false; h.dirty = true; /* a shop on a cloth is there only as long as its owner is: the goods wait in his bag */ if (h.t.stall?.rug && !closeStall(h.t)) h.t.stall.open = false; } if (h.p !== p) h.shown = null; /* this page has told nobody about him yet */ h.p = p; h.gone = 0; h.tickT = Date.now(); h.name = p.by || h.name; /* somebody who was not heard has gone on walking all the same */ { const now = Date.now(), v = this.pace(h, now); h.far = Math.max(h.far, Math.min(Math.max(LEAP, v * AWAY), h.far + Math.max(0, now - h.farT) / 1000 * v)); h.farT = now; }
    /* a question of the old line may still be under way */ if (h.run) await h.run; if (h.p !== p) return; /* what other parts have to bring to its end first */ for (const f of this.begins) await f(h); if (h.p !== p) return;
    /* what was said into a dead line is done now, once, each where it was said */ const at = m => { if (Array.isArray(m)) this.moved(p, m[0], [m[1], null, m[2]], true); }; if (back && Array.isArray(q.ops)) for (const o of q.ops.slice(0, 200)) if (Array.isArray(o)) { if (o[0] > h.i) at(o[3]); await this.act(h, o[0], o[1], o[2], true); if (h.p !== p) return; } if (back) at(q.m);
    h.full({ rs: h.rs.map(e => [e[0], e[1]]), ...(back ? {} : { cast: h.cast }) }); this.came?.(h); /* what his level should have brought him long ago */ this.grown(h); h.push(); if (h.dealt && Date.now() - h.dealt.at < LATE) h.push({ ev: [h.dealt] }); if (!back) this.o.count?.add('in'); this.o.count?.came(h.id); this.begun?.(h, back); /* a new key is known on the disk, too */ if (!back) this.store(h).catch(e => this.o.log('store: ' + e.message)); }
  /** nobody can play at the moment, and that is why */
  shutOut(p, why) { p.line?.wire.send(frame(JSON.stringify({ t: 'shut', why }))); }
  /** the traveller an account has played last, out of its file. null = there is none, false = there is no such account. Whoever comes to life here does so inside the lock of his account:
   *  else another one of the same account could take his place between the reading and this, and both would be there */
  wake(id) { return this.o.accounts.lock(id, async () => { const h = this.heroes.get(id); if (h) return h; const f = await this.o.accounts.read(id); return !f ? false : f.saves?.me ? this.rise(id, f) : null; }); }
  rise(id, f) { const h = new Hero(this, id, f.saves.me, f.name); if (!h.t) return null; h.made = f.was || f.made || 0; h.from = f.from || null; h.cast = briefs(f.saves); this.heroes.set(id, h); return h; }
  /** another traveller of the account is played from now on: the one in this slot, whose id is who, or, with neu, a new one in an empty slot. What belongs to all of them goes over to him, and all of
   *  it is one writing of one file. Returns him, or what his page is told instead */
  async seat(id, slot, neu, who) {
    /* nobody walks about as the address of another place. The page looks too (main.js), but it does not know the owner's list; looked at is what would be written down */ if (neu && typeof neu.name === 'string' && advert(tidy(neu.name, ''), this.guard?.bad)) return { t: 'shut', why: NO_SIGN };
    await this.rest(id); const A = this.o.accounts; return A.lock(id, async () => {
      const live = this.heroes.get(id); if (!neu && live?.t && live.t.id === who) return live; let f = await A.read(id), to = who; if (!f) return { t: 'none', out: 1 }; const L = seats(copy(f.saves) || {}), i = slot ?? L.findIndex(q => !q), o = L[i], not = () => ({ t: 'cast', cast: briefs(copy(f.saves) || {}) });
      if (neu) { const t = o?.t; /* asked again, because the answer to the first time got lost */ if (t && o.l?.[0] === 1 && !o.l[1] && !t.quest?.[0] && !t.quest?.[1] && t.name === tidy(neu.name) && t.sex === neu.sex && (t.hair || 0) === (neu.hair || 0) && (t.hue || 0) === (neu.hue || 0)) to = t.id; else if (o || i < 0) return not(); }
      if (o ? o.t.id !== to : !neu || i >= L.length) return not(); /* whoever is played this moment is written down first, and his page is told */ if (live) { await this.part(id, true); f = await A.read(id); } const old = f.saves, S = copy(old) || { me: null, lab: null }; if (o) turnTo(S, i); else { const q = settle(S, i, neu, crypto.randomBytes(8).toString('hex').slice(0, 12)); q.srv = 1; if (this.born(id).v < 1) q.t.poor = 1; /* lessons.js */ }
      if (old?.me) A.keep(f); f.saves = S; f.at = f.seen = Date.now(); await A.write(id, f); return this.rise(id, f) || { t: 'none' }; }); }
  /** one of them is gone for good. false = he is not there (any more) */
  async dismiss(id, slot, who) { await this.rest(id); const A = this.o.accounts; return A.lock(id, async () => { let f = await A.read(id), S = f && copy(f.saves); if (!S || !isSeat(slot) || !who || seats(S)[slot]?.t.id !== who) return false; /* whoever is played goes on only if nothing comes of it */ if (this.heroes.has(id)) { await this.part(id, true); f = await A.read(id); S = copy(f.saves); } if (f.saves.me) A.keep(f); dismiss(S, slot); f.saves = S; f.at = f.seen = Date.now(); await A.write(id, f); return true; }); }
  /** whoever begins anew has had his letters and codes all the same */
  same(h, o) { if (o) { h.post = o.post; h.made = o.made; h.from = o.from; } }
  /** another traveller in the place of the one before: his page hears of it, and nothing of him stays behind in his land */
  instead(id, h, p) { const o = this.heroes.get(id); if (o) { if (o.p && o.p !== p) o.send({ t: 'moved' }); this.out?.(o); o.p = null; this.drop(o); } this.heroes.set(id, h); return h; }
  /** how often a traveller of this account may still get the farmer's things. Whoever only looks for a name he likes, and never gets that far, uses none of it up */
  born(id) { const M = this.births ||= new Map(), now = Date.now(), b = M.get(id) || { v: BORN, t: now }; b.v = Math.min(BORN, b.v + (now - b.t) / AGAIN); b.t = now; M.set(id, b); if (M.size > 4000) for (const [k, q] of M) if (now - q.t > (CHESTS + 1) * AGAIN) M.delete(k); return b; }
  /** the chests of the lands are full again for everybody who begins anew: his account gets only so many. A chest that is not paid stays shut, and he may come back to it */
  chest(h, name) { if (name !== 'chest') return true; const b = this.born(h.id), now = Date.now(); b.c = Math.min(CHESTS, (b.c ?? CHESTS) + (now - (b.ct || now)) / AGAIN); b.ct = now; if (b.c < 1) return false; return true; }
  /** all of him once more, because the page has something else: at once, but not again and again within a second (beat) */
  heal(h) { const now = Date.now(); if (now - (h.healT || 0) < 900) { h.owes = true; return; } h.healT = now; h.owes = false; h.full({ heal: 1 }); }
  /** one act. Numbers only go up: what has been done is not done again */
  act(h, i, name, v, still) {
    if (!Number.isSafeInteger(i) || i <= h.i || typeof name !== 'string' || !Array.isArray(v) || v.length > 8) return 8; const many = !h.acts.may(); if (many) this.guard?.mark('flood', { h, by: 0.05 }); if (many || !this.chest(h, name)) { h.i = i; if (!still) this.heal(h); /* else begin() tells it all in the end */ return 4; } h.i = i; if ((name === 'pal' || name === 'wish') && isObj(v[0]) && v[0].by && !VEIL.test(v[0].by)) v = [{ ...v[0], by: null }]; /* a page from before, with the name of an account */ const extra = this.extra[name], was = h.seen.length, X = extra ? extra(this, h, ...v) : this.run(h, name, v);
    if (X?.lesson === 'farmer' && X.things?.length) this.born(h.id).v--; if (name === 'chest' && X) this.born(h.id).c--; if (!extra && !ASKS.has(name)) h.seen.length = Math.min(was, h.seen.length); /* his page has done and shown it itself */
    const asked = !!extra || ASKS.has(name), end = r => { h.rs.push([i, r === undefined ? null : r, ...(asked ? [1] : [])]); if (h.rs.length > KEEP) h.rs.shift(); if (!still) h.send({ t: 'r', i, r: r === undefined ? null : r, ...h.change() }); if (extra) this.store(h).catch(e => this.o.log('store: ' + e.message)); return 0.4; };
    if (!(X instanceof Promise)) return end(X); const wire = !still && h.p?.line?.wire; h.busy = true; wire?.stop?.(); h.run = X.catch(e => { if (!e.why) this.o.log(`${name}: ${e.stack}`); return { ok: false, why: e.why || 'เซิร์ฟเวอร์มีปัญหา ลองใหม่อีกครั้ง' }; }).then(r => { h.busy = false; end(r); }).finally(() => wire?.go?.()); return still ? h.run : 1; }
  run(h, name, v) { /* the owner's own list of words, which no page knows (acts.js looks for addresses itself) */ const s = name === 'stallName' ? v[0] : name === 'petName' ? v[1] : ''; if (typeof s === 'string' && s && advert(name === 'petName' ? tidy(s.slice(0, 400), '') : signed(s.slice(0, 400)), this.guard?.bad)) { this.heal(h); return false; } /* a page from before the smith became dearer: it does not say what it has shown, and nothing is taken (acts.js) */ if (name === 'forge' && v.length < 3 && plus(String(v[0])) >= 6) h.send({ t: 'news', peer: '', n: 'ประกาศ', k: 'say', v: OLD_FORGE, one: 1 }); try { return act(h.world, name, v); } catch (e) { this.o.log(`act ${name}: ${e.stack}`); return null; } }
  wish(h, q) { if (!isObj(q)) return; const w = h.w; if (Number.isFinite(q.s)) w.s = num(q.s, 0, 1e5, w.s); w.f = q.f ? 1 : 0; if (q.a === null) delete w.a; else if (isObj(q.a)) w.a = clean(q.a); if (Array.isArray(q.p) && q.p.length === 3 && q.p.every(v => typeof v === 'number' && Math.abs(v) < 1e4) && Math.hypot(q.p[0] - h.x, q.p[2] - h.z) < 12) { w.p = q.p; w.r = h.land; } h.dirty = true; }

  // ---- where somebody is. false = nobody gets there so fast
  moved(p, land, m, still /* he is only just coming back */) {
    const h = this.of(p); if (!h) return true; const now = Date.now(), [x, , z] = m, /* where a crystal, a fall or the wish for a place for a stall may bring somebody at once: the ground around the crystals and beside the whirlpools */ there = () => [arrive(land), ...warpsOf(land).map(w => w.to), ...gatesOf(land).map(g => g.to), ...(land === 'home' ? [SQUARE] : [])].some(q => Math.hypot(q[0] - x, q[1] - z) < 20);
    if (typeof land !== 'string' || !isLand(land) || !Number.isFinite(x) || !Number.isFinite(z)) return false; { const v = this.pace(h, now); h.far = Math.max(h.far, Math.min(Math.max(LEAP, v * 3), h.far + Math.max(0, now - h.farT) / 1000 * v)); } h.farT = now; /* where he is: a server that is started anew goes on from there */ const here = () => { h.x = x; h.z = z; h.w.p = [x, Number.isFinite(m[1]) ? m[1] : h.w.p?.[1] || 0, z]; return true; };
    /* into another land, whenever he likes. Whoever is seen there only after he has gone on (the line was away) has arrived where everybody does, and has walked from there */ if (land !== h.land) { const ok = there(); this.out?.(h); h.land = h.w.r = land; h.w.p = null; h.far = LEAP; this.hop(h, now); if (ok) here(); else [h.x, h.z] = arrive(land); if (!still) this.came?.(h); if (ok) return true; }
    const d = Math.hypot(x - h.x, z - h.z); if (d > h.far) { /* a crystal costs none of the way he may still go: who comes out of one rides on at once */ if (!there()) return !still && this.pull(h); if (this.hop(h, now)) { this.out?.(h); if (!still) this.came?.(h); } } else h.far -= d; if (d < 12 && m[4] in h.way) h.way[m[4]] += d; return here(); }
  /** how fast his own feet and the animal under him can be: what he wears, half as much again for a song or an animal at full stretch */
  pace(h, now) { if (!h.t?.st) return SPEED; if (!h.paceT || now - h.paceT > 4000) { h.paceT = now; h.pace = Math.max(SPEED, 6.5 * (1.45 + (stats(h.t).speed || 0)) * 2.2 * 1.17); } return h.pace; }
  /** one journey more. Nobody is stopped or sent back: he is there, sees everybody, buys and talks; only the foes wait a moment for him (came). true = they do */
  hop(h, now) { const b = this.hops.get(h.id) || { v: HOPS, t: now }; b.v = Math.max(-1, Math.min(HOPS, b.v + (now - b.t) / HOP) - 1); b.t = now; this.hops.set(h.id, b); if (this.hops.size > 4000) for (const [k, q] of this.hops) if (now - q.t > (HOPS + 1) * HOP) this.hops.delete(k); return b.v < 0; }
  /** ms until the foes are there for him */
  late(h) { const b = this.hops?.get(h.id); return b ? Math.max(0, -b.v * HOP - (Date.now() - b.t)) : 0; }
  pull(h) { const now = Date.now(); if (now - (h.pullT || 0) > 1500) { h.pullT = now; this.guard?.mark('walk', { h, what: h.land }); h.send({ t: 'pull', l: h.land, m: [h.x, h.z] }); } return false; }

  // ---- what follows from what happened
  /** the land he is in has foes (wild.mjs) */
  came(h) { const ms = this.late(h); h.lateT = ms ? Date.now() + ms : 0; if (!ms) this.wild.came(h); }
  out(h) { this.wild.out(h); }
  lent(h) { return this.wild.lent(h); }
  /** something an errand, a companion or the first steps may be waiting for: every part that wants to know has put a function into STORIES */
  story(h, ev) { this.o.count?.story(ev); if (ev.do === 'slay' && !ev.share) { this.guard?.won(h, 1, 0, 0); this.diary?.won(h, 1, 0, 0); } return told(h.world, ev); }
  grown(h) { for (const f of RISES) f(h.world); }
  cry(h, k, v) { this.o.count?.cry(k, v); this.hall.cry(h.p, h.t.name, k, String(v)); }

  // ---- time
  tick() {
    const now = Date.now(); for (const h of this.heroes.values()) { try { if (h.p) this.beat(h, now); } catch (e) { this.oops(h, e); } if (h.dirty && now - h.savedT > STORE) this.store(h).catch(e => this.o.log('store: ' + e.message)); /* nobody goes out of here before the disk has him: he would come back as he was before */ if (!h.p && now > h.gone && !h.dirty && !h.pend) this.drop(h); } }
  /** a second of one of them. What goes wrong here is his own affair: the others live on, and so does the rest of him */
  beat(h, now) { const dt = Math.min(5, (now - h.tickT) / 1000); h.tickT = now; if (!h.p.line) return; if (h.lateT && now >= h.lateT) this.came(h); if (h.owes) this.heal(h); this.show(h); let on = false; for (const f of TICKS) try { if (f(h.world, dt)) on = true; } catch (e) { this.oops(h, e); } if (on || now - h.slowT > SLOW) { h.slowT = now; h.push(); } }
  /** what everybody may see of him is told if it has changed */
  show(h) { if (!h.p) return; const c = JSON.stringify(h.card); if (c !== h.shown) { h.shown = c; this.hall.patch(h.p, {}); } }
  oops(h, e) { const now = Date.now(); if (now - (h.oopsT || 0) < 60000) return; h.oopsT = now; this.o.log(`${h.name || 'guest'} ${h.id}: ${e?.stack}`); }
  /** the page is gone, or its player went back to the first page */
  leave(h) { const p = h.p; this.out?.(h); h.p = h.shown = null; if (p?.p?.shop && this.hall.people.get(p.peer) === p) this.hall.patch(p, {}); /* the shop closes with him */ h.gone = Date.now() + 1500; h.change(true); this.store(h, true).catch(e => this.o.log('store: ' + e.message)); }
  left(p) { const h = this.of(p); if (h) this.leave(h); }
  /** somebody's account becomes another one: he is out of here at once, and what is in memory goes onto the disk. A page that asks for him meanwhile waits until that is done.
   *  held = whoever asks holds the lock of this account, so that nothing can change hands between this and what he does next */
  async part(id, held) { const h = this.heroes.get(id); if (!h) return; h.send({ t: 'moved' }); this.out?.(h); h.p = null; this.drop(h); try { await (held ? this.put(h) : this.store(h, true)); } catch (e) { /* not lost: it is tried again (tick) */ if (!this.heroes.has(id)) { h.dirty = true; h.savedT = Date.now(); this.heroes.set(id, h); } throw e; } }
  /** what he has begun comes to its end first: a purchase under way would go to somebody who is no longer there. Never inside the lock of his account */
  async rest(id) { const h = this.heroes.get(id); if (h) await Promise.allSettled([h.run, h.turn, h.postT]); }
  drop(h) { if (this.heroes.get(h.id) === h) this.heroes.delete(h.id); }
  /** onto the disk. all = even if nothing has changed */
  store(h, all) { if (!h.t || (!h.dirty && !all)) return h.storing || Promise.resolve(); h.dirty = false; h.savedT = Date.now(); h.pend = (h.pend || 0) + 1; const A = this.o.accounts; return h.storing = A.lock(h.id, () => this.put(h)).catch(e => { h.dirty = true; throw e; }).finally(() => h.pend--); }
  /** the same for somebody who holds the lock of this account already */
  /** false: nothing was written, it is not his any more */
  async put(h) { const A = this.o.accounts, q = await A.read(h.id); if (!q || !h.t) return false; if (this.heroes.get(h.id) !== h && this.heroes.get(h.id)?.t) return false; /* another traveller has taken its place */ { const t = q.saves?.me?.t; /* and never over somebody else: only a test puts one there from outside */ if (!h.sown && (!t || (t.id && t.id !== h.t.id))) return false; } if (q.saves?.me) A.keep(q); q.saves = { lab: null, ...q.saves, me: copy(h.book()) }; q.at = q.seen = Date.now(); await A.write(h.id, q); h.sown = false; }
  /** everything is written down before the server stops */
  async close() { clearInterval(this.timer); this.wild.close(); await Promise.all([...this.heroes.values()].map(h => this.store(h).catch(e => this.o.log('store: ' + e.message)))); }
}
export { ACTS, done };
