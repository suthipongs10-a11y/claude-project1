// The music: one piece for every place (tracks.js says which are there, tools/bake_music.py puts them there), one that takes over while a boss
// fights, and a soft change from one to the next. A place whose piece is missing borrows one that fits; where there is none at all, slow plucked
// harmonies are made up here.
import { HAVE } from './tracks.js';

/** place: [what the place is called, whose piece it takes when its own is not there] */
export const TRACKS = {
  title: ['หน้าแรก', 'town'], town: ['ในเมืองแดนผาสายน้ำ', 'field'], field: ['ทุ่งนอกกำแพงเมือง', 'forest'], forest: ['ป่าเห็ดพันปี', 'field'], desert: ['ทะเลทรายสุริยัน', 'field'], snow: ['ยอดเขาหิมะนิรันดร์', 'field'], volcano: ['หุบเขาไฟอเวจี', 'desert'], graveyard: ['สุสานจันทร์ดับ', 'volcano'],
  bamboo: ['ป่าไผ่พยัคฆ์', 'forest'], webs: ['หุบเหวใยราตรี', 'graveyard'], ossuary: ['นครอัฐิ', 'graveyard'], crimson: ['ทะเลทรายโลหิต', 'desert'], pantheon: ['สรวงสวรรค์ล่มสลาย', 'crimson'],
  reef: ['ใต้ทะเลชั้น 1 แนวปะการัง', 'snow'], wreck: ['ใต้ทะเลชั้น 2 สุสานเรือจม', 'reef'], sunken: ['ใต้ทะเลชั้น 3 นครบาดาล', 'reef'], trench: ['ใต้ทะเลชั้น 4 เหวไร้แสง', 'abyss'], abyss: ['ใต้ทะเลชั้น 5 บัลลังก์สมุทร', 'graveyard'],
  meadow: ['ทุ่งน้ำผึ้งชายป่า', 'field'], savanna: ['ทุ่งหญ้าตะวันทอง', 'desert'], steppe: ['ที่ราบสูงลมหนาว', 'snow'], hotspring: ['หุบเขาน้ำพุร้อน', 'snow'], cinder: ['ป่าเถ้าถ่าน', 'volcano'], lantern: ['บึงโคมลอย', 'bamboo'], jade: ['หุบผาหยก', 'bamboo'], remains: ['ทุ่งซากมังกร', 'ossuary'], orcfort: ['ป้อมเขี้ยวออร์ค', 'volcano'], demonrealm: ['แดนอสูรทมิฬ', 'graveyard'], bonedune: ['เนินทรายอัฐิ', 'crimson'], sanctum: ['วิหารตราชั่งทอง', 'pantheon'], boss: ['ศึกบอส', null] };
/** place: what its piece is called */
export const SONGS = { title: 'Sunlight on the Citadel', town: 'The City of First Light', field: 'Beyond the Green Meadows', pantheon: 'Ascension of the Gods' };
const FADE = 2.2, TAIL = 3.2 /* seconds before the end the piece begins again over itself */, STEADY = 2.5 /* s in a new place before its piece begins: who walks to and fro in the gateway hears one song */, MEMORY = 300 /* s for which a piece knows where it was left */;
/** the piece for a place, or '' */
export const pieceFor = (id, have = HAVE) => { const seen = new Set(); while (id && !seen.has(id)) { if (have.includes(id)) return id; seen.add(id); id = TRACKS[id]?.[1]; } return ''; };
/** a blink of nothing (wav, 8 bit) */
const HUSH = () => { const b = new Uint8Array(844).fill(128), v = new DataView(b.buffer), w = (at, t) => { for (let i = 0; i < 4; i++) b[at + i] = t.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 836, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, 800, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); };

export class Music {
  constructor(s) { this.s = s; this.want = 'title'; this.id = ''; this.decks = []; this.files = new Map(); this.left = new Map(); this.bossT = 0; this.next = 0; this.bar = 0; this.wait = 0; this.held = 0; this.bad = 0; }
  /** Three players, one after the other in use. A phone lets a player sound only when a finger has started it once: so all of them are started
   * with a blink of nothing at the first touch, and used again and again */
  wake() {
    const c = this.s.c; if (!c) return; if (!this.decks.length) { this.blank = HUSH(); for (let i = 0; i < 3; i++) { const el = new Audio(), g = c.createGain(); g.gain.value = 0; el.src = this.blank; c.createMediaElementSource(el).connect(g).connect(this.s.tune); this.decks.push({ el, g, id: '', on: false, out: false, n: 0, free: false }); } }
    for (const d of this.decks) if (!d.free && !d.id) d.el.play().then(() => { d.free = true; if (!d.id) d.el.pause(); }, () => { /* at the next touch */ }); }
  get awake() { return this.decks.length > 0 && this.decks.every(d => d.free); }
  /** where we are, and whether a boss is at it. It stays with the boss for a while: he may only have stepped behind a rock */
  scene(id, boss, dt) {
    this.bossT = boss ? 7 : Math.max(0, this.bossT - dt); const to = this.bossT > 0 && pieceFor('boss') ? 'boss' : id; if (to === this.want) { this.held = 0; return; }
    if (!this.id || pieceFor(to) === pieceFor(this.want) || [to, this.want].some(k => k === 'boss' || k === 'title') || (this.held += dt) > STEADY) { this.want = to; this.held = 0; } }
  /** the whole file is fetched and kept: a player that jumps about in a file wants a server that can do that, and not every one can */
  load(id) { let p = this.files.get(id); if (!p) { p = fetch(`./assets/music/${id}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b.type ? b : new Blob([b], { type: 'audio/mpeg' }))); p.catch(() => setTimeout(() => this.files.delete(id), 20000)); this.files.set(id, p); for (const [k, q] of this.files) if (this.files.size > 4 && k !== id && !this.decks.some(d => d.id === k)) { this.files.delete(k); q.then(u => URL.revokeObjectURL(u), () => { }); } } return p; }
  /** the old piece plays on until the new one is there */
  async begin(id, again) {
    const c = this.s.c, d = this.decks.find(q => !q.id) || this.decks.find(q => q.out) || this.decks[0], n = ++d.n, mine = () => d.n === n; clearTimeout(d.t); d.id = id; d.on = d.out = false;
    try { const u = await this.load(id); if (!mine()) return; d.el.src = u; d.g.gain.cancelScheduledValues(0); d.g.gain.value = 0; await d.el.play(); if (!mine()) return; d.free = true; const w = !again && this.left.get(id); this.left.delete(id); if (w && performance.now() - w.when < MEMORY * 1000 && d.el.duration - w.at > 20) d.el.currentTime = w.at; d.on = true; this.bad = 0; for (const q of this.decks) if (q !== d && q.id) this.end(q, again ? TAIL : FADE); d.g.gain.setTargetAtTime(1, c.currentTime, again || !w ? 0.05 : FADE / 3); }
    catch { if (!mine()) return; this.free(d); if (this.id === id) { this.id = ''; this.bad++; this.wait = 5; } } }
  free(d) { d.n++; d.id = ''; d.on = d.out = false; d.el.pause(); d.el.src = this.blank; /* gives the file back */ }
  end(d, t = FADE) { if (d.out) return; if (!d.on) return this.free(d); d.out = true; if (t !== TAIL) this.left.set(d.id, { at: d.el.currentTime, when: performance.now() }); d.g.gain.setTargetAtTime(0, this.s.c.currentTime, t / 3); d.t = setTimeout(() => this.free(d), t * 1000 + 200); }
  get still() { const s = this.s; return !s.on || !s.vol.music; }
  /** a page that nobody looks at is silent */
  hush(off) { for (const d of this.decks) if (d.on) { if (off) d.el.pause(); else if (!d.out) d.el.play().catch(() => { }); } }
  update(dt) {
    const s = this.s; if (!s.c || s.c.state !== 'running' || s.hid) return; const id = this.still ? '' : pieceFor(this.want); this.wait -= dt; let d = this.decks.find(q => q.on && !q.out);
    if (id !== this.id && this.wait <= 0) { this.id = id; for (const q of this.decks) if (q.id && !q.on) this.free(q); if (!id && d) this.end(d); else if (id && d?.id !== id) { this.begin(id); d = null; } }
    if (d && d.id === this.id && !this.decks.some(q => q.id && !q.on)) { if (d.el.duration > 20 && d.el.duration - d.el.currentTime < TAIL) this.begin(d.id, true); else if (d.el.ended) { d.el.currentTime = 0; d.el.play().catch(() => { }); } }
    if (!this.still && !this.decks.some(q => q.on) && (!id || this.bad > 1)) this.hum(); }
  /** slow plucked harmony, pentatonic over four chords */
  hum() { const s = this.s, t = s.c.currentTime; if (t < this.next) return; const roots = [0, -5, -3, -7], low = s.root < -3, root = 220 * 2 ** ((roots[(this.bar >> 1) % 4] + s.root) / 12), sc = low ? [0, 3, 7, 10, 12, 15, 17, 19] : [0, 4, 7, 9, 12, 14, 16, 19], beat = 0.46, R = Math.random; s.out = s.tune; if (this.bar % 2 === 0) s.tone(root / 2, root / 2, 3.4, 0.07, 'sine'); for (let i = 0; i < 4; i++) if (R() < 0.72) { const f = root * 2 ** (sc[Math.floor(R() * sc.length)] / 12); s.tone(f, f, 1.9, 0.036, 'triangle', i * beat); s.tone(f * 2, f * 2, 0.9, 0.011, 'sine', i * beat); } s.out = s.fx; this.bar++; this.next = t + beat * 4; }
}
