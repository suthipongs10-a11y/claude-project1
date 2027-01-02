// Friends and parties, without a picture of either: people.js shows them, chat.js carries the words. Everything that passes between two pages
// goes from page to page (`net.to`, on the game's own server or through the room of an artifact) and is a stranger's word: looked at before it is used.
//
//   'fr' {a: ask | yes | no | hi | bye}   Friends are kept in the save of both. A request waits in the save, too (T.asked), so that a yes that comes
//                                         after a reload still counts. hi = a friend has come: whoever does not know him any more answers bye.
//   'pt' {a: ask | yes | no | st | bye}   A party has one leader, who alone lets people in and tells all others once every few seconds what the party
//                                         is (st: its word, the order of its people). When the leader is gone, the next in the order takes over.
//                                         out = I am in no party with you: said to one who goes on as if we were (his page slept too long)
//         join | nay                     Whoever sees that a party takes people in (`pt` in what its page says about itself) asks its leader: join. The leader
//                                         invites him (ask), at once or after a look, as he has set it (GATES), and the page that has asked says yes by itself. nay = no
//   'ps' [life, sp, x, z, level]          how somebody of the party is, once a second     'px' {e, l, k, x, z}   a foe fell: everybody close by learns from it
//   'pc' {s}, 'pm' {s}                    words to the party, words to one
import { tidy } from './items.js';
import { isJob, TOP, toil } from './jobs.js';
import { plain } from './commons.js';
import { clamp } from './util.js';
import { hairOf } from './hair.js';

export const FRIENDS = 60, SIZE = 5, NEAR = 45 /* m within which a party learns together */, SHARE = 0.5, BONUS = 0.1;
const ID = /^[a-z0-9]{8,24}$/, WORD = /^[a-z0-9]{8}$/, LAND = /^[a-z]{2,12}$/, ASKS = 20, CALL = 90000, LOST = 15000, GONE = 180000, SLEPT = 600000 /* one whose page is open but does nothing: a hidden tab */, KEY = 'hd2d-party', now = () => Date.now(), num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : a, word = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
/** what is kept of a friend */
const card = w => ({ id: w.id, name: w.name, sex: w.sex, ...hairOf(w.look || w), job: w.job, adv: !!w.adv, lv: w.lv, by: w.by || null, at: now() });
/** a card as it may be kept, whoever wrote it */
const clean = e => { const job = isJob(e.job) ? e.job : null; return { id: e.id, name: tidy(e.name), sex: e.sex === 'f' ? 'f' : 'm', ...hairOf(e), job, adv: !!job && e.adv === true, lv: Math.floor(num(e.lv, 1, TOP)), by: typeof e.by === 'string' && e.by.length < 60 ? e.by : null, at: num(e.at, 0, 9e15) }; }, ok = (t, e) => !!e && typeof e === 'object' && typeof e.id === 'string' && ID.test(e.id) && e.id !== t.id;
/** what changes the friends of a traveller; acts of src/acts_people.js, so that they are kept by the game's own server too. False = nothing has changed */
export const PAL = {
  /** a friend, or what is new about one. He was asked, that is settled now */ pal(t, q) { if (!ok(t, q)) return false; const c = clean(q), i = t.friends.findIndex(f => f.id === c.id); if (i < 0 && t.friends.length >= FRIENDS) return false; if (i < 0) t.friends.push(c); else Object.assign(t.friends[i], c); if (t.asked.some(f => f.id === c.id)) t.asked = t.asked.filter(f => f.id !== c.id); return true; },
  /** somebody was asked and has not answered yet */ wish(t, q) { if (!ok(t, q)) return false; const { id, by, at } = clean(q); t.asked = [...t.asked.filter(f => f.id !== id), { id, by, at }].slice(-ASKS); return true; },
  /** he is a friend no more */ part(t, id) { const n = t.friends.length; t.friends = t.friends.filter(f => f.id !== id); return t.friends.length < n; },
  /** he has said no */ unwish(t, id) { const n = t.asked.length; t.asked = t.asked.filter(f => f.id !== id); return t.asked.length < n; },
  /** the made-up friends had asked once: nobody does any more, but a page from before they left still says it */ shy(t) { if (t.shy) return false; t.shy = true; return true; } };
/** friends and open requests out of a save, whoever wrote it */
/** two friends whom the game once made up for those who played alone: they have left every list */
export const MADE = ['simmalee', 'simphupa'];
export function keepFriends(t, q) {
  const seen = new Set(MADE); t.friends = []; t.asked = [];
  for (const e of Array.isArray(q.friends) ? q.friends.slice(0, FRIENDS * 2) : []) if (ok(t, e) && !seen.has(e.id) && t.friends.length < FRIENDS) { seen.add(e.id); t.friends.push(clean(e)); }
  for (const e of Array.isArray(q.asked) ? q.asked.slice(-ASKS) : []) if (ok(t, e) && !seen.has(e.id)) { const { id, by, at } = clean(e); t.asked.push({ id, by, at }); } }

/** how the leader lets in whoever asks: he looks at everybody himself, those of his guild and his friends come in at once, all do, or nobody may ask */
export const GATES = ['ask', 'near', 'all', 'shut'], [ASK, KIN, ALL, SHUT] = [0, 1, 2, 3];
/** what somebody says about his party: n people, m = GATES if he leads it, l = the page of its leader if he does not */
export const partyOf = q => { if (!Array.isArray(q) || !Number.isInteger(q[0]) || q[0] < 1 || q[0] > SIZE) return null; if (typeof q[1] === 'string') return /^[\w-]{4,64}$/.test(q[1]) ? { n: q[0], m: SHUT, l: q[1] } : null; return GATES[q[1]] ? { n: q[0], m: q[1], l: null } : null; };

export class Social {
  /** o: { gate() -> how I let people into my party (GATES), kin(w) -> is he of my guild, net, people() -> the others who are here, as net.js reads them, me() -> { id, name, lv, land, x, z, h, s } or null, T(), keep() store the save, news(kind, data), store(), act(name, ...arguments) changes the friends (left out: they are changed right here) } */
  constructor(o) { Object.assign(this, { o, calls: [], sent: new Map(), party: null, pend: null, was: null, greeted: new Set(), odd: new Map(), lastT: 0, wake: 0, t: 0, beatT: 0, id: null, hush: new Map(), pxT: 8, told: '', toldT: 0, met: new Set(), born: 0, words: new Map(), said: new Map(), saidN: 4, saidT: 0, led: 0, rival: null, wants: new Map() /* whose party I have asked to join */, out: new Set() /* whom I have sent away: they ask in vain */, byGate: new Set() /* whom the gate has let in by itself: if such a one says no I am not told */, again: new Map() /* who has asked and could not be answered at once */, hold: 0 /* until then my party waits for those who were in it */, turned: null }); o.net.on('to', q => { try { this.hear(q); } catch (e) { console.warn(e); } }); o.net.on('peers', () => { this.t = 0; });
    /* my own line was gone: the others are not lost, I was, and what they say now is right. A yes that fell into the gap is made up for by greeting once more */ o.net.on('open', () => { const t = this.wake = now(); for (const m of this.men) { m.since = t; m.off = m.gone = 0; } this.greeted.clear(); this.t = 0; }); }
  get T() { return this.o.T(); }
  act(k, ...a) { return this.o.act ? this.o.act(k, ...a) : PAL[k](this.T, ...a); }
  get here() { return this.o.people(); }
  who(peer) { return this.here.find(w => w.peer === peer) || null; }
  /** the same person: his traveller, and the account behind it wherever one was known */
  is(f, w) { return f.id === w.id && (!f.by || f.by === w.by); }
  /** the page of a friend or of somebody of the party, if it is open. Of two of them the newer one: the older was forgotten somewhere */
  find(f) { return this.here.findLast(w => this.is(f, w)) || null; }
  /** more than one page says that it is him: a second window, or somebody who took his id. Then nothing is learned about him, and nothing given up */
  twice(id) { return this.here.filter(w => w.id === id).length > 1; }
  friend(w) { return this.T?.friends.find(f => this.is(f, w)) || null; }
  asked(w) { return this.T?.asked.find(f => this.is(f, w)); }
  /** he was asked a moment ago and may still answer */
  waits(w) { const f = this.asked(w); return !!f && now() - f.at < CALL; }

  // ---- friends
  ask(w) { const T = this.T; if (!T || !w || w.id === T.id || this.friend(w)) return false; if (T.friends.length >= FRIENDS) { this.o.news('full'); return false; } const c = this.calls.find(c => c.k === 'fr' && this.is(c.who, w)); if (c) return this.answer(c, true); if (this.waits(w) || !this.act('wish', { id: w.id, by: w.by || null, at: now() })) return false; this.greeted.add(w.peer); this.o.net.to([w.peer], 'fr', { a: 'ask' }); this.o.keep(); return true; }
  add(w) { const T = this.T; this.calls = this.calls.filter(c => c.k !== 'fr' || c.who.id !== w.id); if (this.friend(w)) { this.act('unwish', w.id); return false; } if (!this.act('pal', card(w))) { this.act('unwish', w.id); if (T.friends.length >= FRIENDS) this.o.news('full'); return false; } this.greeted.add(w.peer); this.o.keep(); return true; }
  drop(f) { const w = this.find(f); this.act('part', f.id); if (w) this.o.net.to([w.peer], 'fr', { a: 'bye' }); this.o.keep(); }
  /** yes or no to somebody who asked: c is one of `calls` */
  answer(c, yes) { this.calls = this.calls.filter(q => q !== c); const w = this.who(c.who.peer) || c.who; if (!yes) { const n = Math.min(7, (this.hush.get(w.id)?.n || 0) + 1), q = { n, till: now() + 30000 * 2 ** n }; if (this.hush.size > 400) this.hush.clear(); this.hush.set(w.id, q); this.hush.set(w.peer, q); } if (c.k === 'fr') { if (yes && !this.add(w)) return false; this.o.net.to([w.peer], 'fr', { a: yes ? 'yes' : 'no' }); if (yes) this.o.news('friend', w); return true; } if (c.k === 'jn') { if (yes && this.o.net.up === false) { this.calls.push(c); this.o.news('noline'); return false; } if (this.inside(w)) return true; if (yes && this.invite(w)) { this.out.delete(w.id); return true; } this.o.net.to([w.peer], 'pt', { a: 'nay', w: +(yes && this.men.length + 1 >= SIZE) }); return !yes; } if (yes && this.o.net.up === false) { this.calls.push(c); this.o.news('noline'); return false; } if (yes) { if (this.party && this.party.men.length) this.leave(); this.pend = { p: c.p, peer: w.peer, id: w.id, at: now() }; } this.o.net.to([w.peer], 'pt', { a: yes ? 'yes' : 'no', p: c.p }); return true; }

  // ---- the party
  /** am I the one who decides. Alone one is one's own leader */
  get lead() { return !this.party || this.party.order[0] === this.id; }
  get men() { return this.party?.men || []; }
  /** as long as the page he came with is here, only that one speaks for him */
  inside(w) { const m = this.men.find(m => this.is(m, w)); return m && (m.peer === w.peer || this.who(m.peer)?.id !== m.id) ? m : null; }
  man(w) { return { ...card(w), peer: w.peer, look: w.look, h: 1, s: 1, x: 0, z: 0, land: w.land, heard: 0, since: now() /* when he was last known to be awake */, off: 0 }; }
  /** a party of my own before anybody is in it: others find it and ask to join */
  found() { if (!this.id || this.men.length || this.party?.own) return false; if (this.o.net.up === false) { this.o.news('noline'); return false; } this.wants.clear(); /* what I have asked of others is over */ this.party = { id: this.party?.id || word(), order: [this.id], men: [], own: true }; this.out.clear(); this.save(); return true; }
  get gate() { const g = this.o.gate?.(); return GATES[g] ? g : ASK; }
  /** what everybody may know of my party, or null */
  get badge() { const P = this.party; if (!P || !(P.own || P.men.length) || now() < this.hold) return null; const n = 1 + P.men.length, l = !this.lead && P.men.find(m => m.id === P.order[0])?.peer; return this.lead ? [n, this.gate] : l ? [n, l] : null; }
  /** the party of somebody, if one may ask to join it: { w its leader, n people, m } */
  door(w) { const q = w?.pt, L = !q ? null : q.l ? this.who(q.l) : w, g = L?.pt; return g && !g.l && g.m !== SHUT && g.n < SIZE && !this.inside(L) ? { w: L, n: g.n, m: g.m } : null; }
  /** would its leader let me in without a look, as far as I can tell */
  free(q) { return q.m === ALL || (q.m === KIN && (!!this.friend(q.w) || !!this.o.kin?.(q.w))); }
  /** I have asked him, or he has just said no: not again at once */
  hopes(w) { return now() - (this.wants.get(w.peer) ?? -1e15) < 10000 || (this.turned?.peer === w.peer && now() - this.turned.at < 4000); }
  join(w) { const q = this.door(w); if (!q || !this.id || this.hopes(q.w)) return false; if (this.men.length) { this.o.news('inone'); return false; } if (this.o.net.up === false) { this.o.news('noline'); return false; } if (this.wants.size > 50) this.wants.clear(); this.wants.set(q.w.peer, now()); this.o.net.to([q.w.peer], 'pt', { a: 'join' }); return true; }
  lets(w) { return this.gate === ALL || (this.gate === KIN && !!(this.friend(w) || this.o.kin?.(w))); }
  /** the gate has been set anew: who waits and may come in now does */
  regate() { if (this.party && this.lead && this.gate !== SHUT) for (const c of this.calls) if (c.k === 'jn' && this.lets(c.who)) this.knock(this.who(c.who.peer) || c.who); }
  /** my party is over, or I do not lead it any more: whoever waits is told */
  deny() { const L = this.calls.filter(c => c.k === 'jn'); if (!L.length) return; this.calls = this.calls.filter(c => c.k !== 'jn'); this.o.net.to(L.filter(c => !this.inside(c.who)).map(c => c.who.peer), 'pt', { a: 'nay', w: 0 }); }
  /** somebody asks to join my party */
  knock(w) {
    const P = this.party, later = sent => { if (!sent && this.again.size < 30) this.again.set(w.peer, now()); }, no = why => later(this.reply(w.peer, 'pt', { a: 'nay', w: why }, 'nay')); if (P && now() < this.hold) return later(false); if (!P || !this.lead || !(P.own || P.men.length) || this.gate === SHUT || this.out.has(w.id)) return no(0); if (this.inside(w)) return this.reply(w.peer, 'pt', { a: 'st', p: P.id, o: P.order }); if (P.men.length + 1 >= SIZE) return no(1);
    if (this.lets(w)) { const was = this.sent.get(w.peer); if (!was) this.byGate.add(w.peer); this.sent.set(w.peer, now()); if (this.reply(w.peer, 'pt', { a: 'ask', p: P.id }, 'let')) { this.calls = this.calls.filter(c => c.k !== 'jn' || c.who.peer !== w.peer); return; } if (was) this.sent.set(w.peer, was); else { this.sent.delete(w.peer); this.byGate.delete(w.peer); } return later(false); } if (this.deaf(w)) return no(0); this.call('jn', w); }
  invite(w) { if (!w || !this.id || this.inside(w)) return false; if (!this.lead) { this.o.news('notlead'); return false; } if (this.men.length + 1 >= SIZE) { this.o.news('crowded'); return false; } if (this.o.net.up === false) { this.o.news('noline'); return false; } this.party ||= { id: word(), order: [this.id], men: [] }; this.out.delete(w.id); this.byGate.delete(w.peer); this.wants.clear(); this.sent.set(w.peer, now()); this.o.net.to([w.peer], 'pt', { a: 'ask', p: this.party.id }); return true; }
  /** to all others of the party */
  tell(k, d) { const L = this.men.filter(m => m.peer && !m.gone).map(m => m.peer); /* one who sleeps is told as well, or two who both slept would wait for each other for ever */ return L.length ? this.o.net.to(L, k, d) : false; }
  state(also = []) { const P = this.party; if (!P) return; const L = [...this.men.filter(m => m.peer && !m.gone).map(m => m.peer), ...also]; if (L.length) this.o.net.to(L, 'pt', { a: 'st', p: P.id, o: P.order }); this.save(); }
  save() { try { const s = this.o.store?.(); if (this.party && (this.men.length || this.party.own)) s.setItem(KEY, JSON.stringify({ p: this.party.id, me: this.id, at: now(), own: +!!this.party.own, n: this.men.length })); else s.removeItem(KEY); } catch { /* then a reload ends it */ } }
  leave() { if (!this.party) return; this.tell('pt', { a: 'bye', p: this.party.id }); this.party = null; this.sent.clear(); this.out.clear(); this.deny(); this.save(); this.o.news('left'); }
  kick(m) { if (!this.party || !this.lead) return; const p = this.party.id; this.out.add(m.id); this.cut(m); if (this.party) this.state([m.peer]); else if (m.peer) this.o.net.to([m.peer], 'pt', { a: 'st', p, o: [] }); }
  cut(m) { const P = this.party; P.men = P.men.filter(q => q !== m); P.order = P.order.filter(id => id !== m.id); if (!P.men.length && P.own) this.save(); else if (!P.men.length) { this.party = null; this.sent.clear(); this.save(); } }

  // ---- what comes from the others
  /** what my page answers by itself, without me: at most once in a while to the same page and only a few in all. Whoever floods me must not make me flood the line */
  reply(peer, k, d, slot = k) { const t = now(), key = peer + ' ' + slot; this.saidN = Math.min(4, this.saidN + (t - this.saidT) / 300); this.saidT = t; if (t - (this.said.get(key) || 0) < 3000 || this.saidN < 1) return false; if (this.said.size > 300) this.said.clear(); this.said.set(key, t); this.saidN--; this.o.net.to([peer], k, d); return true; }
  /** the words of one page: cleaned, and not without end. '' = not heard */
  read(peer, s) { const t = now(), q = this.words.get(peer) || { n: 6, t }; q.n = Math.min(6, q.n + (t - q.t) / 1100); q.t = t; if (this.words.size > 300) this.words.clear(); this.words.set(peer, q); if (q.n < 1) return ''; q.n--; return plain(s, 160); }
  hear({ peer, k, d }) {
    if (!this.id) { this.t = 0; this.update(0); } const w = this.who(peer), T = this.T; if (!w || !T || !this.id || w.id === this.id) return; if (k === 'fr') return this.hearFriend(w, d?.a); if (k === 'pt') return this.hearParty(w, d || {}); if (k === 'pm') { const s = this.read(peer, d?.s); if (s) this.o.news('pm', { w, s }); return; }
    const m = this.inside(w); if (!m) { if (k === 'ps') this.stray(peer); return; } m.peer = peer;
    if (k === 'ps' && Array.isArray(d)) { m.heard = m.since = now(); m.off = 0; [m.h, m.s] = [num(d[0], 0, 1), num(d[1], 0, 1)]; m.x = num(d[2], -1e4, 1e4); m.z = num(d[3], -1e4, 1e4); m.lv = Math.floor(num(d[4], 1, TOP)); m.land = w.land; m.at = [m.x, m.z]; }
    else if (k === 'pc') { const s = this.read(peer, d?.s); if (s) this.o.news('pc', { w, s }); }
    else if (k === 'px' && d && this.pxT >= 1 && this.close(m)) { this.pxT--; const lv = Math.floor(num(d.l, 1, TOP + 5)); this.o.news('exp', { w, lv, e: num(d.e, 0, toil(lv) * 1.5), kind: typeof d.k === 'string' ? d.k.slice(0, 20) : '' }); } }
  /** somebody tells me how he is and is not in my party. For a moment that may be: my page has just not heard yet that he came */
  stray(peer) { const t = now(), q = this.odd.get(peer); if (!q || t - q[1] > 8000) { if (this.odd.size > 50) this.odd.clear(); this.odd.set(peer, [t, t]); return; } q[1] = t; if (t - q[0] > 7000) this.reply(peer, 'pt', { a: 'out' }); }
  hearFriend(w, a) {
    const T = this.T; if (a === 'ask') { if (this.friend(w)) return this.reply(w.peer, 'fr', { a: 'yes' }); if (this.asked(w)) { if (this.add(w)) { this.o.net.to([w.peer], 'fr', { a: 'yes' }); this.o.news('friend', w); } return; } this.call('fr', w); }
    else if (a === 'yes') { if (this.asked(w) && this.add(w)) this.o.news('friend', w); } else if (a === 'no') { if (this.asked(w)) { this.act('unwish', w.id); this.o.keep(); this.o.news('no', w); } }
    else if (a === 'hi') { if (this.asked(w)) { if (this.add(w)) this.o.news('friend', w); } else if (!T.friends.some(f => f.id === w.id)) this.reply(w.peer, 'fr', { a: 'bye' }); /* a friend who plays without his account today is not one I have forgotten */ } else if (a === 'bye') { const f = this.friend(w); if (f && !this.twice(w.id)) { this.act('part', f.id); this.o.keep(); } } }
  /** somebody asks something of me. Whoever was told no is not heard for a while, and then for longer */
  deaf(w) { return now() < Math.max(this.hush.get(w.id)?.till || 0, this.hush.get(w.peer)?.till || 0); }
  call(k, w, p) { if (this.deaf(w)) return; const c = this.calls.find(c => c.k === k && (c.who.id === w.id || c.who.peer === w.peer)); if (c) { c.at = now(); c.p = p; c.who = w; return; } if (this.calls.length > 12) return; this.calls.push({ k, who: w, p, at: now() }); this.o.news(k === 'fr' ? 'asks' : k === 'jn' ? 'joins' : 'invites', w); }
  hearParty(w, d) {
    const p = typeof d.p === 'string' && WORD.test(d.p) ? d.p : null, P = this.party, m = this.inside(w); if (d.a === 'out') { if (m && now() - m.heard > 6000) { this.cut(m); if (!this.party) this.o.news('out', w); } return; }
    if (d.a === 'join') return this.knock(w); if (d.a === 'nay') { if (this.wants.delete(w.peer)) { this.turned = { peer: w.peer, at: now() }; this.o.news(d.w === 1 ? 'packed' : 'nojoin', w); } return; } if (!p) return;
    if (d.a === 'ask') { if (m && P?.id === p) return; /* not with me although it is the same word: we have lost each other, and come together again */ const wish = now() - (this.wants.get(w.peer) ?? -1e15) < CALL; this.wants.delete(w.peer); if (wish && !this.men.length) { /* I have asked him myself */ this.wants.clear(); return this.answer({ k: 'pt', who: w, p, at: now() }, true); } if (this.men.length) return this.reply(w.peer, 'pt', { a: 'no', p, w: 1 }); return this.call('pt', w, p); }
    if (d.a === 'yes') { if (!P || P.id !== p || !this.lead || (!m && now() - (this.sent.get(w.peer) || 0) > CALL + 5000)) return this.reply(w.peer, 'pt', { a: 'st', p, o: [] }, 'late'); this.sent.delete(w.peer); if (m) return this.reply(w.peer, 'pt', { a: 'st', p, o: P.order }); this.byGate.delete(w.peer); this.calls = this.calls.filter(c => c.k === 'fr' || c.who.id !== w.id); /* we are together: what he asked me is settled */
      if (this.pend?.id === w.id && now() - this.pend.at < 10000 && w.id < this.id && !P.men.length) { /* both said yes to each other in the same moment: one party is enough, and both know whose */ this.party = null; this.sent.clear(); return; }
      if (P.men.length + 1 >= SIZE || this.men.some(q => q.id === w.id)) return this.reply(w.peer, 'pt', { a: 'st', p, o: [] }, 'late'); P.men.push(this.man(w)); P.order.push(w.id); this.o.news('joined', w); return this.state(); }
    if (d.a === 'no') { if (this.sent.delete(w.peer)) { if (!this.byGate.delete(w.peer)) this.o.news(d.w ? 'taken' : 'nopt', w); if (P && !P.own && !P.men.length && !this.sent.size) this.party = null; } return; }
    if (d.a === 'bye') { if (m && P.id === p) { this.cut(m); this.o.news('gone', w); if (this.party && this.lead) this.state(); } return; }
    if (d.a !== 'st') return; const O = (Array.isArray(d.o) ? d.o : []).slice(0, SIZE).filter((id, i, L) => typeof id === 'string' && ID.test(id) && L.indexOf(id) === i), mine = O.includes(this.id);
    if (P?.id === p && P.men.length) { /* only the leader may say what the party is, or the next one once the leader is lost */ if (!m) return; const at = P.order.indexOf(w.id), above = P.order.slice(0, at); if (at < 0 || (now() - this.wake > 9000 && above.some(id => id === this.id || !this.lost(id)) && !this.yield(w))) return; if (O.join() !== P.order.join()) this.wake = 0; this.led = now(); if (!mine) { this.party = null; this.sent.clear(); this.save(); this.o.news('out', w); return; } }
    else { const again = this.was && this.was.p === p && this.was.me === this.id && now() - this.was.at < 300000, asked = this.pend?.p === p && this.pend.id === w.id && now() - this.pend.at < 30000; if (this.men.length || !mine || (!again && !asked) || (O[0] !== w.id && !(again && O.includes(w.id)))) { if (asked && !mine) { this.pend = null; this.o.news('late'); } return; } const own = again && !!this.was.own; this.pend = this.was = null; this.led = now(); this.hold = 0; this.party = { id: p, order: [], men: [], own }; this.out.clear(); this.sent.clear(); this.calls = this.calls.filter(c => c.k === 'fr' || !O.includes(c.who.id)); this.o.news('in', w); }
    const Q = this.party, old = Q.men; Q.order = O; Q.men = O.filter(id => id !== this.id).map(id => old.find(q => q.id === id) || (q => q ? this.man(q) : { id, name: '', sex: 'm', job: null, adv: false, lv: 1, by: null, peer: null, look: null, h: 1, s: 1, x: 0, z: 0, land: null, heard: 0, since: 0, off: now() })(id === w.id ? w : this.here.findLast(q => q.id === id))); this.save(); }
  /** somebody of the party goes on saying that he leads, and I say it, too, or the one I follow has fallen silent. After a line that broke badly the
   *  same party can have two leaders: then the smaller id has it, so that both decide alike. Nobody becomes leader that way in a hurry */
  yield(w) { const t = now(), q = this.rival; if (q?.id !== w.id || t - q.last > 12000) { this.rival = { id: w.id, at: t, last: t }; return false; } q.last = t; const long = t - q.at; return this.lead ? long > 20000 && w.id < this.id : long > 9000 && t - this.led > 15000; }
  lost(id) { const m = this.men.find(q => q.id === id); return !m || (m.off > 0 && now() - m.off > LOST); }
  /** in the same land and not far: only then one fights together */
  close(m, r = NEAR) { const me = this.o.me(); return !!me && !m.off && m.land === me.land && now() - m.heard < 6000 && Math.hypot(m.x - me.x, m.z - me.z) <= r; }
  get beside() { return this.men.filter(m => m.h > 0 && this.close(m)); }
  /** my hero has won: exp = what the foe is worth, for whom it is worth something. Answers what comes on top for fighting together */
  won(lv, exp, kind, not) { const n = this.beside.length, L = this.beside.map(m => m.peer).filter(p => !not?.has(p)) /* who took part himself is paid by his own page */; if (L.length) this.o.net.to(L, 'px', { e: Math.round(exp * 10) / 10, l: lv, k: kind }); return 1 + n * BONUS; }
  whisper(L, s) { return L.length > 0 && this.o.net.to(L.map(w => w.peer), 'pm', { s }); }

  // ---- the round
  update(dt) {
    this.pxT = Math.min(20, this.pxT + dt * 8); if ((this.t -= dt) > 0) return; this.t = 0.5; const me = this.o.me(), t = now(), id = me?.id || null; if (this.lastT && t - this.lastT > LOST) this.wake = t; /* this page slept: what the others say now is right */ this.lastT = t;
    if (id !== this.id) { /* another traveller, or none */ if (this.party) { this.tell('pt', { a: 'bye', p: this.party.id }); this.party = null; } this.id = id; this.born = t; this.calls = []; this.sent.clear(); this.greeted.clear(); this.met.clear(); this.pend = null; this.wants.clear(); this.out.clear(); this.byGate.clear(); this.again.clear(); this.hold = 0; try { const q = JSON.parse(this.o.store?.().getItem(KEY)); this.was = q && WORD.test(q.p) && q.me === id ? q : null; } catch { this.was = null; } if (this.was?.own && t - this.was.at < 300000) { /* my page was loaded anew: the party I have founded is still there, and whoever was in it says so in a moment */ this.party = { id: this.was.p, order: [id], men: [], own: true }; /* and nobody else comes in before them */ if (this.was.n) this.hold = t + 8000; } }
    if (!me) return; const here = this.here; let fresh = 2 /* of so many friends something new is written down in one round: sixty at once are a flood */; this.calls = this.calls.filter(c => t - c.at < CALL && here.some(w => w.peer === c.who.peer));
    if (t - this.born >= 800) /* before that the others may not know yet who I am, and would not listen */ for (const w of here) { const f = this.friend(w); if (!f) { /* he has not answered yet, and his page or mine is a new one */ if (!this.greeted.has(w.peer) && this.asked(w)) { this.greeted.add(w.peer); this.o.net.to([w.peer], 'fr', { a: 'ask' }); } continue; } const c = clean({ ...card(w), by: f.by || w.by }); if (fresh > 0 && (f.lv !== c.lv || f.name !== c.name || f.job !== c.job || f.adv !== c.adv || t - f.at > 60000) && !this.twice(w.id)) { fresh--; this.act('pal', c); } if (!this.greeted.has(w.peer)) { this.greeted.add(w.peer); this.o.net.to([w.peer], 'fr', { a: 'hi' }); if (!this.met.has(w.peer)) { this.met.add(w.peer); this.o.news('online', w); } } }
    if (!this.party || !this.lead) this.deny(); if (this.byGate.size > 60) this.byGate.clear(); if (t >= this.hold) for (const [k, at] of [...this.again]) { this.again.delete(k); const w = this.who(k); if (w && t - at < 15000) { this.knock(w); if (this.again.has(k)) this.again.set(k, at); } }
    const P = this.party; if (!P) return; for (const m of P.men) { const w = here.find(w => w.peer === m.peer && w.id === m.id) || this.find(m); if (w) { const back = m.peer !== w.peer; if (back) m.since = t; const off = t - m.since > LOST ? m.off || t : 0; Object.assign(m, { peer: w.peer, off, name: w.name, job: w.job, adv: w.adv, sex: w.sex, look: w.look, land: w.land, by: m.by || (this.twice(w.id) ? null : w.by) }); /* a new page knows only the word of the party it was in */ if (back || (off && t - (m.toldT || 0) > 6000)) { m.toldT = t; if (this.lead || P.order[0] === m.id) this.o.net.to([w.peer], 'pt', { a: 'st', p: P.id, o: P.order }); } } else { m.off ||= t; m.gone ||= t; continue; } m.gone = 0; }
    /* I hear nobody at all: then it is my line that is broken, or the server, and nobody is lost yet */ const mute = P.men.length > 0 && P.men.every(m => m.off) && (this.o.net.up === false || (P.men.some(m => !m.gone) && P.men.some(m => t - m.off < 90000))); if (mute) this.wake = t;
    /* whoever leads now: the first in the order who is still there */ if (P.men.length && !this.lead && !mute && P.order.slice(0, P.order.indexOf(this.id)).every(q => this.lost(q))) { P.order = [this.id, ...P.order.filter(q => q !== this.id)]; this.state(); this.o.news('lead'); }
    if (this.lead) { for (const m of P.men) if ((m.gone && t - m.gone > GONE) || (m.off && t - m.off > SLEPT)) { this.cut(m); this.o.news('gone', m); if (!this.party) return; this.state(); } for (const [k, at] of this.sent) if (t - at > CALL) { this.sent.delete(k); if (!P.own && !P.men.length && !this.sent.size) { this.party = null; return; } } if ((P.men.length || P.own) && t - this.beatT > 5000 && t - this.wake > 9000) { this.beatT = t; this.state(); } }
    if (P.men.length) { const s = [+me.h.toFixed(2), +me.s.toFixed(2), Math.round(me.x), Math.round(me.z), me.lv], k = s.join(), old = t - this.toldT; if (old > 2500 || (k !== this.told && old > 900)) { this.told = k; this.toldT = t; this.tell('ps', s); } } }
}

/* ---- feelings over the head (emotes.js draws them) ---- */
/** [what is sent, what it is called]: the rows of assets/emotes.png from top to bottom. New ones only at the end */
export const EMOTES = [['lol', 'ขำกลิ้ง'], ['love', 'ตาหัวใจ'], ['cry', 'ร้องไห้โฮ'], ['rage', 'ควันออกหู'], ['wow', 'ตาถลน'], ['huh', 'งงจัง'], ['zzz', 'หลับปุ๋ย'], ['rich', 'เห็นเงินตาโต'], ['cool', 'เท่ไม่ไหว'], ['oops', 'เหงื่อตก'], ['dead', 'วิญญาณหลุด'], ['gg', 'จีจี'], ['hi', 'สวัสดี'], ['plead', 'ขอร้องล่ะ'], ['dance', 'เต้นโลด'], ['run', 'เผ่นก่อนนะ']];
const AT = new Map(EMOTES.map(([id], i) => [id, i]));
export const rowOfEmote = id => AT.get(id) ?? -1;
/** 'em_lol' -> which row, or -1 */
export const rowOfWord = k => typeof k === 'string' && k.startsWith('em_') ? AT.get(k.slice(3)) ?? -1 : -1;
/** '/lol' -> 'lol' */
export const typed = s => { const m = /^\/([a-z]{2,5})$/i.exec(s), id = m?.[1].toLowerCase(); return AT.has(id) ? id : ''; };
