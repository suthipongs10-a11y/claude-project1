// Riding in the world: up into the saddle and down again, what each mount can do that no other can, and the metres that count for the
// skill of riding. The rules are in riding.js, the picture of the two together is made in rider.js. What an animal has not learned yet
// (powers.js) it cannot do under the saddle either: no wings, no hooves on water, and its key only makes it hurry.
//
// Combat, foes and loot only ever ask the fighter for its  steed  (this module): on, def, firm, veil, skill(dir), off().
import { RIDES, RIDE, steedOf, whyRide, rideStats, rode } from './riding.js';
import { PETS, POWERS, clock, greatWait, nature } from './pets.js';
import { cry } from './powers.js';
import { look } from './items.js';
import { ready, compose, backOf } from './look.js';
import { Rider, mountSheet } from './rider.js';
import { AURA } from './vfx.js';
import { crumb } from './matter.js';
import { groundAt } from './player.js';
import { realm, waterAt } from './map.js';
import { clamp, damp } from './util.js';
import { $ } from './ui.js';

const R = Math.random, SCALE = { boar: 0.55, wolf: 0.45, steed: 0.7, elephant: 1, dragon: 0.8, mare: 0.6 };
/** walk, run = metres of one stride; acc, turn = how nimble; beat = in which pictures of the gallop feet come down; back = height of the saddle in metres */
const BODY = {
  boar: { walk: 1.5, run: 2.9, acc: 24, turn: 11, beat: [1, 4, 7, 10], back: 0.75, len: 0.7 }, wolf: { walk: 1.9, run: 4.1, acc: 28, turn: 12, beat: [1, 3, 8], back: 0.85, len: 0.9 },
  steed: { walk: 2.2, run: 4.9, acc: 21, turn: 9, beat: [1, 4, 7], back: 1.05, len: 1 }, mare: { walk: 2.2, run: 5.1, acc: 23, turn: 9.5, beat: [1, 4, 7], back: 1.05, len: 1 },
  elephant: { walk: 2.3, run: 3.9, acc: 13, turn: 6, beat: [1, 4, 7, 10], back: 1.74, len: 1.2 }, dragon: { walk: 2.1, run: 4.3, acc: 20, turn: 8.5, beat: [2, 8], back: 1.1, len: 1.1 } };
const LONG = { spurt: 0.45, ram: 0.5, surge: 2, stomp: 0.95, howl: 1.15, breath: 1.2, phase: 0.4 }, POSE = { spurt: 0, ram: 0.55, surge: 0.45, phase: 0.42 };   // seconds a skill lasts, and how long its picture takes when that is shorter
const DEEP = 1;   // metres of water under the hooves that cost strength
const THROWN = 0.24;   // share of all HP that may be lost in a short while before the rider falls off

export class Mount {
  constructor(h) { this.h = h; this.on = false; this.kit = this.move = this.st = this.k = null; this.rec = null; this.wish = this.poll = this.metres = this.owed = this.shock = this.rest = 0; this.ph = 0; }
  /** seconds until its skill can be used again. They belong to the animal: changing the saddle does not help */
  get cool() { return this.rec ? clock(this.rec).act : 0; }
  set cool(v) { if (this.rec) clock(this.rec).act = v; }
  stats(p) { return rideStats(this.h.T, p, nature(p)?.v || 0); }
  // ---- what the others ask
  get def() { return this.on ? this.st.def : 0; }
  get firm() { return this.on && this.st.firm; }
  get veil() { return Math.min(this.on ? this.st.veil : 1, this.h.pets.veil); }
  /** it has just done its great move walking along: the same strength is gone under the saddle */
  spent(p) { clock(p).act = this.stats(p).cd; }

  enter() { const { F } = this.h; F.steed = this; if (this.again && this.h.playing) this.wish = 3; this.again = false; }
  leave() { this.again = this.on; this.off(true); this.wish = 0; }
  begin() { this.again = false; this.wish = this.h.F.cry = 0; this.h.F.steed = this; this.poll = 0; }

  // ---- up and down
  toggle() {
    const h = this.h, { T, hud, P } = h; if (this.on) { this.auto = false; this.rest = 8; return this.off(); } if (!T) return hud.hint('การขี่สัตว์ใช้ได้กับตัวละครของคุณเอง กลับไปหน้าแรกแล้วเลือกตัวละครของคุณ', 5);
    const why = whyRide(T, steedOf(T)); if (why) { hud.hint(why, 5); return h.sound.dry(); } if (P.state === 'climb' || P.state === 'swim') return hud.hint('ขึ้นขี่ได้เมื่อยืนบนพื้น', 3); this.auto = false; this.wish = 2.5; this.dress(); }
  /** the picture of the two, made ahead of time so that nobody has to wait for it */
  dress() {
    const { T } = this.h, p = T && steedOf(T); if (!p || whyRide(T, p)) { this.kit = null; this.asked = ''; return; } const q = look(T), id = [p.k, q.sex, q.job, q.adv, q.hat, q.mask, q.mouth, q.shield, q.cape, q.wing, q.way, q.arm, q.plus, ...Object.values(this.h.F.glint || {})].join(); if (id === this.asked) return; this.asked = id;
    Promise.all([mountSheet(p.k), ready(q, true)]).then(([m]) => { if (this.asked !== id) return; const old = this.kit?.suit; this.kit = { id, k: p.k, m, suit: compose(q, true), back: backOf(q) }; if (this.on) { if (this.k === p.k) this.sit(); else this.off(true); } if (old) setTimeout(() => { old.tex.dispose(); old.arm?.tex.dispose(); }, 1500); })
      .catch(e => { if (this.asked === id) { if (this.wish > 0) this.h.hud.hint('โหลดภาพสัตว์ขี่ไม่สำเร็จ ลองอีกครั้ง', 4); this.wish = 0; setTimeout(() => { if (this.asked === id) this.asked = ''; }, 4000); } if (!e.net) console.error(e); }); }
  sit() { const { scene, pipe, F, hero } = this.h, r = this.rider ||= new Rider(scene, pipe.dynScene); r.set(this.kit.m, this.kit.suit, F.glint); r.back(this.kit.back, this.kit.suit.meta); r.meta.anims = hero.meta.anims; /* the moves on foot go on underneath, unseen */ r.visible = this.on; }
  /** into the saddle; false = not now */
  up() {
    const h = this.h, { T, P, F, hero, vfx, sound } = h, K = this.kit, p = T && steedOf(T); if (this.on || !p || K?.k !== p.k || K.id !== this.asked || !P.hearts || P.state !== 'ground' || P.stun > 0 || P.hold > 0 || F.act || h.stall.safe || h.mods.some(m => m.grab)) return false;
    const B = BODY[this.k = p.k], st = this.st = this.stats(p); this.rec = p; this.on = true; this.told = this.tired = false; this.ph = this.shock = this.t = this.idle = 0; this.move = null; this.pop = 0.6; F.want = null; this.sit(); hero.visible = false; F.sprite = this.rider; this.rider.u.uSolve.value = 0;
    P.ride = { v: st.v, acc: B.acc, turn: B.turn }; this.lend(); P.wing = P.ride.full; document.body.classList.add('riding'); $('bRide').setAttribute('aria-pressed', 'true');
    const au = this.au = AURA[PETS[p.k].au] || F.aura; vfx.ring(P.x, P.y, P.z, 1.7, au, 0.4, 0.8); vfx.motes(P.x, P.y, P.z, 0.8, au, 10, 2); h.fx.dust(P.x, P.y, P.z, 10, 1.3); this.voice(); if (!this.auto) h.hud.hint(`${h.key('K', 'แตะปุ่มข้างปุ่มกระโดด')} ${st.great ? `ใช้ “${st.act.name}”` : st.act.name} ${st.fly ? 'กดกระโดดค้างเพื่อบิน ' : ''}${h.key('X', 'แตะปุ่มขี่')} เพื่อลง${st.power ? '' : ` ${p.name}ยังไม่ได้ฝึก “${POWERS[p.k].name}”`}`, 6, `ride${p.k}${+!!st.great}${+!!st.power}`); return true; }
  /** what it has learned goes over to its rider */
  lend() { const { P, loot } = this.h, st = this.st, a = $('bDash'), full = st.fly || (st.water < 99 ? st.water : 0), had = P.ride.full; Object.assign(P.ride, { jump: st.jump, soft: st.soft, water: st.water > 0, fly: st.fly, sink: st.sink, full, tint: st.fly ? '#ffd76a' : '#7fe0ff' }); P.wing = had ? Math.min(P.wing, full) : full; loot.haste = st.quick ? 0.12 : 1; a.title = `${st.act.name}: ${st.act.say}`; a.setAttribute('aria-label', st.act.name); }
  /** it has learned something, or got hungry, or the two are closer now */
  tune() { if (!this.on) return; const was = this.st, st = this.st = this.stats(this.rec); this.cool *= st.cd / was.cd; if (!this.move) this.h.P.ride.v = st.v; this.lend(); }
  /** down again. quiet = without a trace: the land changes */
  off(quiet) {
    if (!this.on) return; const { P, F, hero, vfx, fx } = this.h; this.on = false; this.end(); this.rider.visible = false; hero.visible = true; F.sprite = hero; hero.u.uSolve.value = this.rider.u.uSolve.value = 0; P.ride = null; P.peak = Math.min(P.peak, P.y + 1); this.h.loot.haste = 1; F.cd.dash = 0; const v = Math.hypot(P.vx, P.vz); if (v > 6.5) { P.vx *= 6.5 / v; P.vz *= 6.5 / v; }
    document.body.classList.remove('riding'); $('bRide').setAttribute('aria-pressed', 'false'); const a = $('bDash'); a.title = ''; a.setAttribute('aria-label', 'พุ่งหลบ'); this.pay(); if (quiet) return; fx.dust(P.x, P.y, P.z, 8, 1.1); vfx.motes(P.x, P.y, P.z, 0.7, this.au, 8, 1.6); this.h.sound.cloth(); }
  voice(big) { const s = this.h.sound, k = this.k; if (k === 'elephant') s.trumpet(); else if (k === 'wolf') { if (big) s.howl(); else s.hoof(0.3); } else if (k === 'dragon') { s.flap(); if (big) s.roar(); } else if (k === 'boar') s.neigh(0.42); else s.neigh(k === 'mare' ? 0.72 : 1); }

  /** something happened to the rider's body; true = it is dealt with here */
  felt(k, d) {
    if (!this.on) return false; const { P, hud, h = this.h } = this.h;
    if (k === 'step') return true; if (k === 'balk') { this.off(); P.push = 1; return true; } if (k === 'land' && this.st.soft) { d.fell = Math.min(d.fell, 2.4); return false; }
    if (k === 'hurt') { this.shock += d.n / P.max; const W = POWERS[this.k]; if (P.by === 'fall' && W.v[4].land) hud.hint(`ลงกระแทกเพราะยังไม่ได้ฝึก “${W.name}” ฝึกแล้วตกจากที่สูงแค่ไหนก็ไม่เจ็บ`, 5, 'fell' + this.k); if (!this.firm && this.shock > THROWN) { this.off(); this.rest = 5; if (P.by === 'fall') hud.hint(`ตกจากที่สูงจนหลุดจากหลังสัตว์ขี่ หมาป่ากับมังกรที่ฝึกพลังพิเศษแล้วจะลงพื้นไม่เจ็บ`, 5, 'thrownfall'); else hud.hint('โดนตีหนักจนตกหลังสัตว์ขี่ ช้างศึกที่อัพ “กำแพงเดินได้” ถึงระดับ 2 จะไม่ตกหลัง', 5, 'thrown'); } return false; }
    if (k === 'splash' && this.k === 'steed' && !P.wary) hud.hint(this.st.water ? `หมดแรงวิ่งบนน้ำแล้ว ยิ่งอัพ “${POWERS.steed.name}” ยิ่งไปได้ไกล` : `${this.rec.name}ยังวิ่งบนน้ำไม่เป็น ฝึก “${POWERS.steed.name}” ในหน้าต่างคู่หูก่อน`, 5);
    if (k === 'splash' || k === 'faint' || k === 'scald') this.off(); return false; }

  // ---- its own skill
  skill(dir) {
    const { P, F, vfx: V, sound, overlay } = this.h, A = this.st.act; if (this.move || P.stun > 0 || !P.hearts || (P.state !== 'ground' && P.state !== 'air')) return false; if (this.cool > 0) { if ((this.dry ?? 0) < F.arena.time) { this.dry = F.arena.time + 1; sound.dry(); } return false; } if (P.state === 'air' && (A.move === 'stomp' || A.move === 'howl')) return false;
    const d = dir && Math.hypot(...dir) > 0.1 ? dir : [Math.sin(P.heading), Math.cos(P.heading)]; P.heading = Math.atan2(d[0], d[1]); this.cool = this.st.cd; if (this.st.great) { clock(this.rec).great = greatWait(this.rec); F.arena.acted?.(F, 'ride'); } const m = this.move = { n: A.move, t: 0, end: LONG[A.move], d, once: new Set(), i: 0 }, au = this.au; if (this.st.great) overlay.text(P.x, P.y + BODY[this.k].back + 2.1, P.z, A.name, au.css, 0.95);
    if (m.n === 'spurt') { P.thrust(d[0], d[1], 6.5 * P.fast * 1.45, 0.45, true); sound.dash(); V.ring(P.x, P.y, P.z, 1.1, au, 0.25, 0.7); this.h.fx.dust(P.x, P.y, P.z, 5, 1); return true; }
    if (m.n === 'ram') { P.thrust(d[0], d[1], 14.5, 0.46, true); P.safe = Math.max(P.safe, 0.5); sound.dash(); this.voice(); V.ring(P.x, P.y, P.z, 1.5, au, 0.3); }
    else if (m.n === 'surge') { P.safe = Math.max(P.safe, 0.35); P.ride.v = this.st.v * 1.5; P.ride.acc = 60; sound.dash(); this.voice(true); V.ring(P.x, P.y, P.z, 2, au, 0.4); }
    else if (m.n === 'phase') { P.thrust(d[0], d[1], 21, 0.36, true); P.safe = Math.max(P.safe, 0.6); sound.wail(); V.ring(P.x, P.y, P.z, 1.6, au, 0.4); }
    else { P.hold = m.n === 'stomp' ? 0.85 : m.n === 'howl' ? 0.7 : 0.95; P.vx = P.vz = 0; if (m.n === 'stomp') { P.safe = Math.max(P.safe, 0.3); sound.trumpet(); } if (m.n === 'breath') sound.charge(0.35); } return true; }
  /** back to normal, whatever was going on */
  end() { const { P } = this.h, m = this.move; this.move = null; if (!m) return; if (P.ride) { P.ride.v = this.st.v; P.ride.acc = BODY[this.k].acc; } if (m.n === 'phase') this.rider.u.uSolve.value = 0; if (m.n === 'phase' || m.n === 'ram' || m.n === 'spurt') P.lunge.t = 0; /* who gets off half way does not fly on alone */ if (P.hold > 0 && P.hold < 1) P.hold = 0; }
  act(g) {
    const { P, F, arena: A, vfx: V, sound, overlay, cam } = this.h, m = this.move, au = this.au, [dx, dz] = m.d, dmg = this.st.dmg, B = BODY[this.k]; m.t += g; const hit = o => A.strike(F, { x: P.x, y: P.y, z: P.z, au, tall: 3, once: m.once, ...o });
    if (m.n === 'ram') { hit({ x: P.x + dx * 0.7, z: P.z + dz * 0.7, r: 1.35, dmg, knock: 8, up: 3, big: true }); if (R() < g * 40) crumb(V, P.x + dx + (R() - 0.5), P.y + 0.3, P.z + dz + (R() - 0.5), au); }
    else if (m.n === 'surge') { if (m.t > 0.9 && !m.i) { m.i = 1; m.once.clear(); } const v = Math.hypot(P.vx, P.vz); if (v > 5) hit({ r: 1.45, dmg, knock: 9, up: 4, soft: true }); if (R() < g * 26 * clamp(v / 9)) V.motes(P.x - P.vx * 0.05, P.y + 0.2, P.z - P.vz * 0.05, 0.6, au, 1, 1.4); }
    else if (m.n === 'phase') { hit({ r: 1.4, dmg, knock: 3 }); this.rider.u.uSolve.value = clamp(Math.sin(m.t / m.end * Math.PI) * 1.1, 0, 0.82); if (R() < g * 60) V.motes(P.x, P.y + 0.4, P.z, 0.6, au, 1, 1.2); }
    else if (m.n === 'stomp' && !m.i && m.t > 0.52) { m.i = 1; const x = P.x + dx * 0.9, z = P.z + dz * 0.9, y = P.y; hit({ x, z, r: 3.7, dmg, knock: 5, up: 3, big: true }); for (const q of m.once) if (q.alive && !q.great) q.daze(1.4); V.ring(x, y, z, 3.8, au, 0.5, 1.2); V.crack(x, y, z, 2.3, au, 1.2); V.burst(x, y + 0.2, z, au, 14, 5); this.h.fx.dust(x, y, z, 22, 2.4); sound.boom(0.8); cam.shake = Math.max(cam.shake, 0.9); }
    else if (m.n === 'howl' && !m.i && m.t > 0.4) { m.i = 1; F.cry = Math.max(F.cry || 0, cry(this.st.great)); this.sung = true; this.voice(true); for (const r of [2.2, 3.4]) V.ring(P.x, P.y, P.z, r, au, 0.7, 0.9); V.motes(P.x, P.y, P.z, 1, au, 18, 3); overlay.text(P.x, P.y + 2.6, P.z, 'พลังโจมตี +15%', '#ffe2a0', 1.1); }
    else if (m.n === 'breath' && m.t > 0.38 && m.t < 1.08) { const x0 = P.x + dx * (B.len + 0.3), z0 = P.z + dz * (B.len + 0.3), y0 = P.y + B.back + 0.8, h = Math.atan2(dx, dz); for (let n = g * 70; n > R(); n--) { const a = h + (R() - 0.5) * 0.75, s = Math.sin(a), c = Math.cos(a), v = 11 * (0.75 + R() * 0.4); crumb(V, x0, y0, z0, AURA.fire, [s, 0, c], { vx: s * v, vz: c * v, vy: -1.9, life: 0.36 + R() * 0.18 }); } if (m.i < 4 && m.t > 0.42 + m.i * 0.15) { m.i++; m.once.clear(); hit({ r: 6.2, half: 0.56, h, dmg: dmg / 4, knock: 2, soft: true, big: m.i === 4, au: AURA.fire }); sound.hit(0.5); } }
    if (m.t >= m.end || (P.state !== 'ground' && P.state !== 'air')) this.end(); }

  // ---- as time goes by
  update(g) {
    const h = this.h, { T, P, F } = h; this.rest -= g; if (F.cry > 0) { F.cry -= g; if (R() < g * 3) h.vfx.motes(P.x, P.y, P.z, 0.5, AURA.frost, 1, 1.6); if (F.cry <= 0 && T && this.sung) { this.sung = false; h.hud.hint('ฤทธิ์ของเสียงหอนหมดแล้ว', 2.5); } }
    if ((this.poll -= g) < 0) { this.poll = 0.4; this.dress(); const can = !!T && T.ride > 0 && !!steedOf(T); $('bRide').hidden = !can; if (this.on && (!can || steedOf(T) !== this.rec)) this.off(); }
    if (this.wish > 0) { if (!this.asked || this.kit?.id === this.asked) this.wish -= g; /* on a slow line the pictures may take their time */ if (this.up()) this.wish = 0; } if (P.wary) this.pilot(); else if (this.on) this.auto = false; if (!this.on) return;
    if (!['ground', 'air'].includes(P.state) || h.stall.safe || h.mods.some(m => m.grab)) return this.off(); this.shock = Math.max(0, this.shock - g * 0.06); this.breathe(g); if (this.move) this.act(g); if (!this.on) return;
    F.cd.dash = this.cool / this.st.cd * F.skills.dash.cd;   // the button shows how long until its own skill is ready
    const at = this.at; this.at = [P.x, P.z]; if (at) { const d = Math.hypot(P.x - at[0], P.z - at[1]); if (d < 3) this.went(d); } }
  /** the strength of its wings, or of its hooves on water: firm ground brings it back */
  breathe(g) {
    const { P, hud, input } = this.h, R = P.ride, st = this.st, deep = st.water > 0 && !realm()?.lava && waterAt(P.x, P.z) - groundAt(P.x, P.z, P.y).h > DEEP;
    if (deep && R.full) { P.wing = Math.max(0, P.wing - g); if (!P.wing) R.water = false; else if (P.wing < 1 && !this.tired) { this.tired = true; hud.hint('ใกล้หมดแรงวิ่งบนน้ำแล้ว รีบเข้าฝั่ง', 2.5); } } else if (R.full && P.state === 'ground') { P.wing = Math.min(R.full, P.wing + g * 3); if (st.water && P.wing > 0.2) R.water = true; if (P.wing > 1.2) this.tired = false; }
    if (this.k === 'dragon' && !st.fly && !this.told && P.state === 'air' && P.vy < 0 && P.t > 0.3 && input.jumpHeld && !P.wary) { this.told = true; hud.hint(`${this.rec.name}ยังบินไม่เป็น ฝึก “${POWERS.dragon.name}” ในหน้าต่างคู่หูก่อน ${this.h.key('O', 'แตะปุ่มคู่หู')}`, 5); } }
  /** so many metres more */
  went(d) { this.owed += d; if (this.st.dig && this.h.P.state === 'ground') this.h.pets.forage(this.rec, d); if (this.owed >= 10) this.pay(); }
  pay() { const h = this.h, n = this.owed; this.owed = 0; this.at = null; if (!(n > 0) || !h.T) return; const r = rode(h.T, n); h.pets.ridden(this.rec, n); h.tell({ do: 'ride', n }); if ((this.metres += n) > 80) { this.metres = 0; h.note(); } if (!r) return;
    const L = RIDE.filter(k => RIDES[k].rank === r).map(k => PETS[k].name || k); h.hud.banner(`สกิลขี่ระดับ ${r}`, '#ffd76a', 2.6); h.sound.chest(); h.hud.hint(`ขี่เร็วขึ้น และใช้ท่าของสัตว์ขี่ได้ถี่ขึ้น${L.length ? ` ตอนนี้ขี่${L.join(' และ')}ได้แล้ว` : ''}`, 7); this.tune(); h.note(); }
  /** the auto mode rides where the way is long, and gets off before a fight */
  pilot() {
    const { P, T, arena, brain } = this.h, q = brain.lure || brain.goal; if (!q || !T) return; const d = Math.hypot(q.x - P.x, q.z - P.z), foe = arena.mobs.some(m => m.alive && Math.hypot(m.x - P.x, m.z - P.z) < (m.target?.P === P ? 9 : 4));
    if (this.on) { if (q.hp !== undefined ? d < 7.5 : this.auto && d < 4.5) this.off(); return; } if (this.rest > 0 || foe || d < 28 || P.state !== 'ground' || this.wish > 0) return; if (this.kit && this.up()) { this.auto = true; this.rest = 4; } }

  // ---- the picture
  show(g, yaw) {
    if (!this.on) return; const { P, hero, vfx: V, fx, sound } = this.h, r = this.rider, B = BODY[this.k], M = this.move, A = r.mount.m.anims, v = Math.hypot(P.vx, P.vz); this.t += g; let anim, f; r.pos.copy(hero.pos); this.pop = damp(this.pop, 1, 11, g); const q = hero.u.uSquash.value.y * this.pop; r.u.uSquash.value.set(1 / Math.sqrt(q), q); r.u.uFlash.value.w = hero.u.uFlash.value.w;
    const pose = M && (POSE[M.n] ?? M.end); if (M && M.t < pose) { anim = 'act'; f = M.t / pose * A.act.frames; } else if (P.state === 'air') { const n = A.air.frames, up = P.aloft && P.wing > 0; anim = 'air'; if (n > 4) { this.wingT = (this.wingT || 0) + g * (up ? 13 : P.aloft ? 5 : 8); f = this.wingT % n; if (up) sound.flap(); } else f = this.t * 9 % n; }
    else if (v > 4.1 * Math.max(1, P.ride.v * 0.85)) { const n = A.run.frames, was = Math.floor(this.ph * n); this.ph = (this.ph + v * g / B.run) % 1; anim = 'run'; f = this.ph * n; const now = Math.floor(f); if (now !== was && B.beat.includes(now)) this.hoof(1, V, fx, sound); }
    else if (v > 0.4) { const n = A.walk.frames, was = Math.floor(this.ph * n); this.ph = (this.ph + v * g / B.walk) % 1; anim = 'walk'; f = this.ph * n; const now = Math.floor(f); if (now !== was && now % 2) this.hoof(0.4, V, fx, sound); } else { anim = 'idle'; f = this.t * 6 % A.idle.frames; this.ph = 0; }
    r.show(anim, f, P.heading, yaw); if (r.lit) { const s = this.h.F.glint, w = r.w; w.uEdge.value = s.edge; w.uHalo.value = s.halo; } }
  hoof(k, V, fx, sound) { const { P } = this.h, wet = P.surface === 'water' || waterAt(P.x, P.z) > groundAt(P.x, P.z, P.y).h + 0.04, s = SCALE[this.k]; sound.hoof(s * k, wet ? 'water' : P.surface === 'land' ? 'grass' : P.surface); if (wet) { fx.splash(P.x, P.y, P.z, k > 0.5 ? 5 : 2, 0.5 + s * 0.3); if (this.k === 'steed' && k > 0.5) V.ring(P.x, P.y, P.z, 0.9, this.au, 0.35, 0.5); } else if (k > 0.5) fx.dust(P.x - P.vx * 0.06, P.y, P.z - P.vz * 0.06, 2 + s * 3 | 0, 0.7 + s * 0.4); }
}
