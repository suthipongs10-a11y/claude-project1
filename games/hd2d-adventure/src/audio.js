// Everything one hears. The recordings lie in one file (assets/sound.bin, cut in sounds.js) that is fetched beside the game; until it is there, or
// where it cannot be had, most things have a plain sound that is made here. The music is in music.js. Four sliders: music, blows and creatures, what people shout, nature.
import { clamp } from './util.js';
import { CUTS, MARK } from './sounds.js';
import { ARMS, BLADES, LIGHTS, FAMILY, GROUND, GLOOM, pitch } from './voices.js';
import { Music } from './music.js';

const KEEP = 'hd2d-sound', R = Math.random, HEAR = 24 /* metres: farther away it is silent */, MOST = 26 /* sounds at once */;
export class Sound {
  constructor() { this.on = true; this.vol = { music: 0.7, fx: 0.8, say: 0.6, air: 0.7 }; this.hid = false; this.birds = 1; this.root = 0; this.last = {}; this.was = {}; this.live = 0; this.ear = { x: 0, z: 0, yaw: 0 }; this.f = null; this.music = new Music(this);
    try { const q = JSON.parse(localStorage.getItem(KEEP) || 'null'); if (q && typeof q === 'object') { this.on = q.on !== false; for (const k in this.vol) if (Number.isFinite(q[k])) this.vol[k] = clamp(q[k]); } } catch { /* as it came */ } }
  /** each land sings in its own key, has its own ground under the feet, and not every land has birds */
  place(T, id) { this.birds = T.birds; this.root = T.root; this.ground = GROUND[id] || {}; this.gloom = GLOOM.has(id); }
  start() {
    if (this.c) { this.c.resume(); this.music.wake(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(), m = this.m = c.createGain(), k = c.createDynamicsCompressor(); /* many blows at once must not crackle */ k.threshold.value = -12; k.ratio.value = 6; k.attack.value = 0.003; k.release.value = 0.16; m.gain.value = +this.on; m.connect(k).connect(c.destination);
    const bus = v => { const g = c.createGain(); g.gain.value = v; g.connect(m); return g; }; this.fx = bus(this.vol.fx); this.shouts = bus(this.vol.say); this.air = bus(this.vol.air); this.tune = bus(this.vol.music); this.out = this.fx;
    const len = c.sampleRate * 2, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = R() * 2 - 1;
    const loop = (type, f, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(this.air); s.start(R()); s.playbackRate.value = 0.7 + R() * 0.3; return { g, fl }; };
    this.wind = loop('bandpass', 420, 0.5); this.fall = loop('lowpass', 900, 0.3); this.river = loop('bandpass', 1400, 0.6); this.music.wake(); this.fetch(); }
  /** the recordings. An mp3 begins with a little silence, in every browser another one: a needle at the very beginning says where to count from */
  async fetch() {
    for (let i = 0; i < 3 && !this.buf; i++) try { const r = await fetch('./assets/sound.bin'); if (!r.ok) throw new Error(r.status); const raw = new Uint8Array(await r.arrayBuffer()); /* its bytes are mixed up, see tools/bake_sounds.py */ for (let j = 0; j < raw.length; j++) raw[j] ^= j * 167 + (j >> 8) * 31 + 91; /* unpacked it is large: a phone is content with fewer samples a second */ const O = window.OfflineAudioContext, small = O && matchMedia('(pointer: coarse)').matches ? new O(1, 1, 32000) : this.c, b = await small.decodeAudioData(raw.buffer), d = b.getChannelData(0), n = Math.round(b.sampleRate * 0.24); let at = 0; for (let j = 1; j < n; j++) if (Math.abs(d[j]) > Math.abs(d[at])) at = j; let a = at; while (a > 0 && Math.abs(d[a]) > Math.abs(d[at]) * 0.5) a--; this.shift = a / b.sampleRate - MARK; this.buf = b; this.babble(); } catch (e) { if (i > 1) console.warn('sound', e); await new Promise(r => setTimeout(r, 2500 * (i + 1))); } }
  /** a real brook runs round and round; ambient() says how loud */
  babble() { const c = this.c, [at, len] = CUTS.brook[0], s = c.createBufferSource(), g = this.brook = c.createGain(); g.gain.value = 0; s.buffer = this.buf; s.loop = true; s.loopStart = at + this.shift; s.loopEnd = s.loopStart + len; s.connect(g).connect(this.air); s.start(0, s.loopStart); }
  /** off: nothing shall be heard. stay: the page is not looked at, but the game goes on there. Browsers put a silent tab to sleep after a few minutes to save the battery, all of it, its workers too, but
   *  not one that sounds: so a hum goes on, far too low and too soft for an ear or a loudspeaker, also under the music, which has its pauses and may be turned down */
  quiet(off, stay) {
    const c = this.c; if (!c) return; const hid = !!(off && stay); if (hid !== this.hid) { this.hid = hid; this.m.gain.cancelScheduledValues(0); this.m.gain.setTargetAtTime(+(this.on && !hid), c.currentTime, 0.02); } if (!!stay !== !!this.hum) { if (stay) { const o = this.hum = c.createOscillator(), g = c.createGain(); o.frequency.value = 20; g.gain.value = 0.0015; o.connect(g).connect(c.destination); o.start(); } else { this.hum.stop(); this.hum = null; } }
    if (off && !stay) c.suspend(); else c.resume(); this.music.hush(off); }
  keep() { try { localStorage.setItem(KEEP, JSON.stringify({ on: this.on, ...this.vol })); } catch { /* until the page is closed */ } }
  toggle(on = !this.on) { this.on = on; if (this.c) { this.c.resume(); this.m.gain.setTargetAtTime(+(on && !this.hid), this.c.currentTime, 0.05); } this.keep(); return on; }
  /** k: music, fx, say or air */
  mix(k, v) { this.vol[k] = clamp(v); if (this.c) this[{ music: 'tune', fx: 'fx', say: 'shouts', air: 'air' }[k]].gain.setTargetAtTime(this.vol[k], this.c.currentTime, 0.04); this.keep(); }

  /** one of the recordings of this name, never the same twice in a row and never quite the same. False = there are none yet, make one yourself.
   *  o: r = faster and higher, at = [x, z] where it comes from, wait = seconds, same = no change of pitch, to = the slider it belongs to */
  play(k, v = 1, o) {
    const c = this.c, L = CUTS[k]; if (!c || !this.buf || !L) return false; if (!this.on || this.hid || this.live >= MOST || c.state !== 'running') return true; let p = 0; const at = o?.at || (this.f?.bot ? [this.f.P.x, this.f.P.z] : null); if (at) { const dx = at[0] - this.ear.x, dz = at[1] - this.ear.z, d = Math.hypot(dx, dz); v *= clamp(1.12 - d / HEAR) ** 1.6; if (d > 1.5) p = clamp((dx * Math.cos(this.ear.yaw) - dz * Math.sin(this.ear.yaw)) / d, -1, 1) * Math.min(0.6, d / 14); } if (this.f?.bot) v *= 0.42; if (v < 0.015) return true;
    let i = Math.floor(R() * L.length); if (L.length > 1 && i === this.was[k]) i = (i + 1) % L.length; this.was[k] = i; const S = Object.getPrototypeOf(this) === Sound.prototype ? this : Object.getPrototypeOf(this) /* the count is one for all voices */, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf; s.playbackRate.value = (o?.r || 1) * (o?.same ? 1 : 0.95 + R() * 0.1); g.gain.value = v; let n = s.connect(g); if (p && c.createStereoPanner) { const q = c.createStereoPanner(); q.pan.value = p; n = n.connect(q); } n.connect(o?.to || this.fx); S.live++; s.onended = () => { S.live--; }; s.start(c.currentTime + (o?.wait || 0), Math.max(0, L[i][0] + this.shift), L[i][1]); return true; }
  /** the same, but not more often than every t seconds */
  now(k, v, o, t = 0.05, key = k) { return this.rest(key, t) || this.play(k, v, o); }
  nz(f, q, dur, vol, type = 'bandpass', rate = 1) { const c = this.c; if (!c || c.state !== 'running' /* its clock stands still: all of it would sound at once later on */ || !this.on || this.hid || this.f?.bot) return; const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.noise; s.playbackRate.value = rate; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(vol * 0.6, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(fl).connect(g).connect(this.out); s.start(t, R() * 1.5, dur + 0.05); }
  tone(f0, f1, dur, vol, type = 'sine', when = 0) { const c = this.c; if (!c || c.state !== 'running' || !this.on || this.hid || this.f?.bot) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.6, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.05); }
  /** several notes one after the other */
  notes(f, L, each, dur, vol, type = 'sine', wait = 0) { L.forEach((s, i) => { const q = f * 2 ** (s / 12); this.tone(q, q, dur, vol, type, wait + i * each); }); }
  // ---- each kind has a short rest, so ten hits in one frame stay one clear sound
  rest(k, t = 0.045) { const c = this.c; if (!c) return true; if (c.currentTime - (this.last[k] ?? -9) < t) return true; this.last[k] = c.currentTime; return false; }

  // ---- on foot
  /** soft: one walks all day long, and it must not lie over the blows */
  step(kind, run, wet) { const v = run ? 0.115 : 0.08, k = wet ? 'water' : this.ground?.[kind] || (CUTS[kind] ? kind : 'dirt'); if (this.play(k, v, { r: run ? 1.08 : 1 })) return; const r = 0.85 + R() * 0.3; if (wet) this.nz(1500 * r, 0.8, 0.13, 0.08); else if (kind === 'wood') this.nz(420 * r, 3, 0.08, 0.2); else if (kind === 'stone') this.nz(2100 * r, 1.2, 0.05, 0.08); else this.nz(780 * r, 0.9, 0.08, v); }
  jump() { this.shout('hop', 0.45, 0.8, 0.6); if (!this.play('cloth', 0.3, { r: 1.3 })) this.nz(900, 0.6, 0.16, 0.16, 'bandpass', 1.4); }
  land(k) { if (!this.play('land', 0.3 + k * 0.5)) this.nz(240, 0.7, 0.16, 0.35 + k * 0.6, 'lowpass'); if (k > 0.3) this.play('thud', k * 0.5); }
  grab() { if (!this.play('cloth', 0.4)) this.nz(1300, 1, 0.07, 0.2); } climb(l) { if (!this.play(l ? 'wood' : 'dirt', l ? 0.3 : 0.2, { r: 1.2 })) this.nz(l ? 520 : 1700, l ? 3 : 1, 0.06, l ? 0.35 : 0.14); }
  splash(k) { if (this.play('splash', 0.3 + k * 0.5)) return; this.nz(900, 0.4, 0.55, 0.25 + k * 0.5, 'lowpass', 1.2); this.nz(2600, 0.5, 0.4, 0.10 + k * 0.2); } stroke() { if (!this.play('stroke', 0.3)) this.nz(1100, 0.6, 0.26, 0.09); }
  boing() { this.tone(180, 620, 0.22, 0.16, 'triangle'); } dodge() { this.play('swing', 0.6, { r: 1.3 }); this.tone(1500, 2300, 0.18, 0.05, 'sine'); this.tone(760, 1500, 0.3, 0.04, 'triangle', 0.04); }
  /** the hero is struck */
  hurt() { if (this.rest('hurt', 0.16)) return; this.shout('hit', 0.6, 0.9, 0.9); if (this.play('punch', 0.7, { r: 0.85 })) this.play('mail', 0.25); else this.tone(320, 110, 0.22, 0.16, 'square'); }

  // ---- blows. Who strikes (this.f) decides whether it is a sword, a knife, a bow or a fist; without anybody it is the claw of a beast
  get arms() { return ARMS[this.f?.cls?.id] || ARMS.traveller; }
  /** a sword or a knife is in his hand */
  get blade() { return !!this.f && BLADES.has(this.f.cls?.id) && !this.f.bare; }
  /** the noise of a light: k 0 = small, 1 = great */
  light(k, v, au = this.f?.aura, o) { const L = LIGHTS[au?.id] || LIGHTS.gold, n = k && au?.id === 'fire' && R() < 0.4 ? 'bigblast' : L[k + (L.length > 2 && R() < 0.5 ? 2 : 0)]; return this.play(n, v, o); }
  slash(i = 0, v = 1) { if (this.rest('sl', 0.055)) return; const big = +i === 2; if (this.f && this.arms[0] !== 'bow' && this.f.cls?.id !== 'mage' ? this.play(this.arms[+big], v * (big ? 0.62 : 0.5)) : this.play(big ? 'swingbig' : 'swing', v * 0.5)) return; const r = [1, 1.18, 0.78][+i] || 1; this.nz(2600 * r, 0.9, 0.20, 0.30 * v, 'bandpass', 1.5); this.nz(6200 * r, 1.4, 0.10, 0.12 * v, 'highpass'); }
  stab(i = 0) { if (this.rest('st', 0.05)) return; if (this.play('knife', 0.5)) return; const r = [1, 1.16, 1.08, 0.8][i % 4]; this.nz(5200 * r, 1.6, 0.09, 0.22, 'highpass', 1.7); }
  fist(i = 0) { if (this.rest('fi', 0.05)) return; if (this.play(i % 3 === 2 ? 'swingbig' : 'swing', 0.5)) return; const r = [1, 1.12, 0.74][i % 3]; this.nz(1500 * r, 0.8, 0.11, 0.26, 'bandpass', 1.4); this.tone(190 * r, 70 * r, 0.12, 0.10, 'triangle'); }
  bow(i = 0) { if (this.rest('bw')) return; if (this.play(i === 2 ? 'bowbig' : 'bow', 0.6)) return; this.tone([330, 300, 210][i] || 330, 95, 0.10, 0.10, 'triangle'); this.nz(3600, 1.6, 0.14 + i * 0.05, 0.16 + i * 0.05, 'bandpass', 1.8); }
  arrow() { if (this.rest('ar', 0.05)) return; if (!this.play('arrow', 0.45)) this.nz(900 + R() * 500, 2.2, 0.06, 0.18); }
  cast(i = 0) { if (this.rest('ca')) return; if (this.play('cast', 0.34, { r: [1.15, 1.3, 0.95][i] || 1.1 })) return; const f = [520, 620, 390][i] || 520; this.tone(f, f * 2.1, 0.16, 0.06, 'triangle'); this.nz(2200, 1.2, 0.2, 0.12, 'bandpass', 1.3); }
  /** it lands. k: 1 = hard; au = the light of a skill */
  hit(k = 0.5, au) { if (this.rest('hi', 0.055)) return; if (this.blade && this.cleave(k >= 0.8)) return; const big = k >= 0.8, n = this.f ? this.arms[big ? 3 : 2] : 'punch'; if (n ? this.play(n, big ? 0.8 : 0.6) : this.light(0, big ? 0.62 : 0.46, au)) { if (big && !n) this.play('punchbig', 0.45); return; } this.nz(420, 0.9, 0.11 + k * 0.08, 0.30 + k * 0.30, 'lowpass', 1.2); this.nz(3400, 0.8, 0.06, 0.16 + k * 0.10); this.tone(210, 70, 0.12 + k * 0.06, 0.12 + k * 0.10, 'triangle'); }
  /** steel goes in: the cut itself, clear and in front, the weight of the body behind it, and with a hard one a second edge that tears */
  cleave(big) { if (!this.play(this.arms[big ? 3 : 2], big ? 1.25 : 1.05)) return false; this.play(big ? 'punchbig' : 'punch', big ? 0.85 : 0.55, { r: big ? 0.68 : 0.78 }); if (big) this.play('cut', 0.6, { r: 0.82, wait: 0.025 }); this.nz(5200, 0.7, big ? 0.09 : 0.055, big ? 0.34 : 0.22, 'highpass', 1.6); return true; }
  /** a blade strikes a critical blow: two small bells of glass, high above everything else. Only for sword and knife */
  ping() { if (!this.blade || this.rest('pi', 0.09)) return; const f = 2093 * 2 ** ([0, 2, 4][Math.floor(R() * 3)] / 12); this.bell(f, 0.25, 0.5); this.bell(f * 1.4983, 0.31, 0.75, 0.065); this.play('clang', 0.16, { r: 1.35 }); }
  /** glass: it begins at once, the high notes in it die first */
  bell(f, v, dur, when = 0) { const c = this.c; if (!c || !this.on || this.f?.bot) return; const t = c.currentTime + when; for (const [k, a, l] of [[1, 1, 1], [2.01, 0.34, 0.6], [2.76, 0.2, 0.35], [4.1, 0.08, 0.16]]) { const o = c.createOscillator(), g = c.createGain(); if (f * k > c.sampleRate * 0.45) continue; o.frequency.value = f * k; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0006, t + dur * l); o.connect(g).connect(this.fx); o.start(t); o.stop(t + dur * l + 0.02); } }
  dash() { if (this.now('gust', 0.42, null, 0.08)) return; this.nz(1700, 0.7, 0.22, 0.22, 'bandpass', 1.7); }
  wave() { if (this.rest('wv', 0.09)) return; const id = this.f?.cls?.id; if (id === 'mage' || id === 'priest' ? this.light(0, 0.55) : this.play(id === 'knight' || id === 'assassin' ? 'swordbig' : 'gust', 0.55, { r: 0.85 })) return; this.tone(900, 260, 0.42, 0.06, 'sawtooth'); this.nz(1900, 1.2, 0.42, 0.16); }
  charge(t) { if (this.rest('cg', 0.09)) return; const id = this.f?.cls?.id; if (id === 'mage' || id === 'priest' ? this.play('cast', 0.34, { r: t > 0.5 ? 0.85 : 1.1 }) : id === 'knight' || id === 'assassin' ? this.play('draw', 0.34) : t > 0.45 && this.play('charge', 0.22)) return; this.tone(180, 760, t, 0.05, 'triangle'); this.tone(271, 1140, t, 0.03, 'sine', 0.02); }
  lance() { if (this.rest('la', 0.07)) return; if (this.f?.cls?.id === 'archer' ? this.play('arrow', 0.5) : this.light(0, 0.5)) return; const f = 1400 + R() * 500; this.tone(f, f * 0.4, 0.18, 0.06, 'triangle'); this.nz(1100, 0.8, 0.14, 0.18); }
  /** something bursts: k from a stone that falls (0.1) to the end of the world (1.5) */
  boom(k) { if (this.rest('bo', 0.07)) return; if (k < 0.4 ? this.play('thud', 0.3 + k * 0.6) : this.light(+(k > 0.6), 0.32 + Math.min(1, k) * 0.4)) { if (k > 1) this.play('thud', 0.7); return; } this.nz(240 + k * 60, 0.5, 0.5 + k * 0.45, 0.45 + k * 0.35, 'lowpass', 0.9); this.tone(120, 32, 0.4 + k * 0.35, 0.20 + k * 0.14); this.nz(2300, 0.5, 0.25, 0.10 + k * 0.08); }
  shade() { if (this.now('shade', 0.4, null, 0.08)) return; this.tone(300, 70, 0.3, 0.10, 'triangle'); this.nz(520, 0.8, 0.3, 0.22, 'lowpass', 0.8); }
  chime(i = 0) { if (this.rest('ch')) return; if (this.f?.cls?.id === 'priest' && this.play('heal', 0.3)) return; const f = 784 * 2 ** ([0, 4, 7][i % 3] / 12); this.tone(f, f, 0.55, 0.055, 'sine'); this.tone(f * 1.5, f * 1.5, 0.7, 0.03, 'sine', 0.04); this.tone(f * 3, f * 3, 0.3, 0.012, 'sine', 0.02); }
  ward() { if (this.now('ward', 0.4, null, 0.09)) return; this.tone(440, 880, 0.3, 0.06, 'triangle'); this.tone(1320, 1320, 0.5, 0.03, 'sine', 0.05); }
  fuse() { if (this.rest('fu', 0.12)) return; if (!this.play('bigblast', 0.6)) this.boom(0.7); this.play('storm', 0.4); this.notes(660, [0, 7, 12, 19], 0.035, 0.5, 0.05, 'triangle'); }
  pop() { if (this.rest('po')) return; this.tone(520, 130, 0.2, 0.05, 'triangle'); this.nz(1500, 0.7, 0.25, 0.08); }

  // ---- voices
  /** people shout: 'att' with a blow, 'big' with a great one, 'hit', 'die', 'hop'. Two men and two women (voices.js: toneOf). how = the chance of it,
   *  t = seconds of rest after it: who shouts at every blow is soon switched off. Animals that fight beside him keep silent */
  shout(what, how = 1, t = 1, v = 0.75) { const f = this.f, me = f && f.bot ? f.tone : this.mine; if (!me || f?.pet || !this.buf || R() > how || (what !== 'die' && this.rest('shout', t))) return; if (what === 'die') this.last.shout = this.c.currentTime + 2; this.play(me + what, v, { to: this.shouts }); }
  /** a move begins. n: its key, big = one of the great ones */
  effort(n, big) { if (n === 'dash') return; if (n === 'atk') this.shout('att', 0.3, 1.7, 0.6); else if (big) this.shout('big', 0.95, 1, 0.9); else this.shout('att', 0.6, 1.1); }
  /** a creature speaks: 'cry' when it goes for somebody, 'hurt', 'die' */
  say(m, what, v = 0.55) {
    const f = FAMILY[m.kind]; if (!f || Math.abs(m.x - this.ear.x) > HEAR || Math.abs(m.z - this.ear.z) > HEAR || this.rest(f + what, what === 'cry' ? 0.8 : what === 'hurt' ? 0.22 : 0.07)) return; if (what === 'cry' && this.rest('cry', 0.35)) return; const near = clamp(1.12 - Math.hypot(m.x - this.ear.x, m.z - this.ear.z) / HEAR);
    if (f === 'horse') { if (what === 'hurt') this.play('pighurt', v * 0.6, { at: [m.x, m.z], r: 1.1 }); else this.neigh(m.kind === 'mare' ? 0.72 : what === 'die' ? 0.8 : 1, near); return; } if (f === 'elephant') { if (what === 'hurt') this.play('bighurt', v * 0.7, { at: [m.x, m.z], r: 0.9 }); else this.trumpet(near); return; }
    this.play(f + what, v * (m.great ? 1.25 : 1), { at: [m.x, m.z], r: pitch((m.tall || 0.7) * (m.scale || 1)) }); if (m.great && what === 'die') this.play('roar', 0.6, { at: [m.x, m.z], r: 0.85 }); }
  roar() { if (this.rest('ro', 0.25)) return; if (this.play('roar', 0.8)) return; for (const [f, d] of [[92, 0], [118, 0.04], [71, 0.09]]) this.tone(f * 1.5, f * 0.7, 1.15, 0.11, 'sawtooth', d); this.nz(300, 0.6, 1.2, 0.4, 'lowpass', 0.6); }
  neigh(low = 1, v = 1) { if (this.rest('ne', 0.5)) return; for (let i = 0; i < 5; i++) this.tone((760 - i * 70) * low, (620 - i * 80) * low, 0.13, 0.035 * v, 'sawtooth', i * 0.09); this.nz(1800 * low, 1.4, 0.5, 0.05 * v, 'bandpass', 0.7); }
  trumpet(v = 1) { if (this.rest('tr', 0.5)) return; this.tone(190, 420, 0.28, 0.07 * v, 'sawtooth'); this.tone(420, 350, 0.55, 0.07 * v, 'sawtooth', 0.26); this.tone(633, 520, 0.5, 0.025 * v, 'sawtooth', 0.28); }
  howl() { if (this.now('howl', 0.55, null, 0.5)) return; this.tone(310, 560, 0.45, 0.05, 'triangle'); this.tone(560, 430, 0.9, 0.05, 'triangle', 0.42); }
  wail() { if (this.now('wail', 0.5, null, 0.4)) return; this.tone(980, 420, 0.8, 0.035, 'sine'); this.nz(1400, 3, 0.7, 0.06); }
  /** riding: a hoof or a paw comes down (k = how heavy, on = what it stands on), a pair of wings */
  hoof(k = 0.5, on = 'grass') { if (this.rest('hf', 0.045)) return; const w = on === 'water', h = on === 'stone' || on === 'wood'; this.nz(w ? 1500 : h ? 900 : 330, w ? 0.7 : 1.1, w ? 0.16 : 0.07 + k * 0.05, (w ? 0.10 : 0.12) + k * 0.14, w ? 'bandpass' : 'lowpass', h ? 1.5 : 1.1); if (!w) this.tone((h ? 260 : 120) - k * 40, 60, 0.06 + k * 0.05, 0.05 + k * 0.07); }
  flap() { if (this.now('swingbig', 0.3, { r: 0.6 }, 0.12, 'fl')) return; this.nz(420, 0.6, 0.22, 0.26, 'bandpass', 0.45); }

  // ---- hands and pockets
  gem(n) { const f = 880 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12); this.tone(f, f, 0.5, 0.13, 'triangle'); this.tone(f * 1.5, f * 1.5, 0.7, 0.09, 'sine', 0.07); this.tone(f * 2, f * 2, 0.9, 0.05, 'sine', 0.14); }
  /** experience flies in: very soft, there is much of it */
  orb() { if (this.rest('or', 0.05)) return; this.on2 = ((this.on2 || 0) + 1) % 8; const f = 990 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][this.on2] / 12); this.tone(f, f, 0.16, 0.035, 'sine'); }
  coin(many) { if (!this.now(many ? 'coins' : 'coin', 0.4, null, 0.09, 'coin')) this.orb(); } pick() { if (!this.now('pick', 0.5, null, 0.07)) this.orb(); } drink() { if (!this.now('drink', 0.55, null, 0.1)) this.orb(); }
  cloth() { if (this.now('cloth', 0.55, null, 0.05)) return; this.nz(1500, 0.6, 0.10, 0.14, 'bandpass', 0.8); } /** something is put on or taken off: a weapon is drawn, iron rattles, cloth rustles */
  eat() { if (!this.now('eat', 0.6, null, 0.2)) this.orb(); }
  /** through a crystal, into another land */
  warp() { if (!this.now('warp', 0.55, { same: true }, 0.5)) this.aura(2); }
  wear(slot) { if (slot === 'arm' ? this.play('draw', 0.5) : (slot === 'armor' || slot === 'shield' || slot === 'shoes') && this.play('mail', 0.45)) return; this.cloth(); }
  page() { if (this.rest('pg', 0.12)) return; this.play('page', 0.45); } shut() { if (this.rest('pg', 0.12)) return; this.play('shut', 0.3); } tick() { if (this.rest('tk', 0.04)) return; this.play('tick', 0.12, { same: true }); }
  anvil(ok) { if (this.play('anvil', 0.6, { r: 1 })) { if (ok) this.play('treasure', 0.5, { wait: 0.22, same: true }); else this.play('shatter', 0.6, { wait: 0.18 }); return; } this.nz(3800, 2.5, 0.09, 0.22, 'bandpass', 1); this.tone(1240, 1190, 0.35, 0.07, 'triangle'); if (ok) this.notes(784, [0, 4, 7], 0.08, 0.4, 0.05, 'sine', 0.12); else this.tone(300, 170, 0.28, 0.06, 'triangle', 0.12); }
  dry() { if (this.now('no', 0.3, { same: true }, 0.12)) return; this.tone(230, 150, 0.12, 0.06, 'triangle'); this.tone(180, 120, 0.14, 0.05, 'triangle', 0.09); } aura(i) { const f = [330, 440, 550][i] || 440; this.tone(f, f * 1.5, 0.35, 0.07, 'triangle'); this.tone(f * 2, f * 3, 0.45, 0.03, 'sine', 0.05); }

  // ---- good news
  chest() { if (this.rest('cs', 0.2)) return; if (!this.play('treasure', 0.6, { same: true })) this.notes(523, [0, 4, 7, 12, 16], 0.09, 0.7, 0.10, 'triangle'); }
  /** something is done, somebody joins, somebody stands up again */
  level() { if (this.rest('lv', 0.2)) return; if (!this.play('treasure', 0.7, { r: 0.75, same: true })) this.notes(440, [0, 4, 7, 12, 16, 19], 0.07, 0.8, 0.09, 'triangle'); }
  /** a new level: wings open, a harp, a choir in the light. at = it is somebody else */
  ascend(at) { if (this.rest(at ? 'as2' : 'as', 0.6)) return; if (!this.play('level', at ? 0.4 : 1.0, { same: true, at }) && !at) this.notes(440, [0, 4, 7, 12, 16, 19, 24], 0.07, 1.1, 0.09, 'triangle'); }
  /** a boss lies there */
  win() { if (this.rest('wn', 0.5)) return; if (!this.play('win', 0.75, { same: true })) this.notes(523, [0, 0, 0, 4, 7, 12], 0.12, 0.6, 0.08, 'sawtooth'); }
  /** the best of all: a call of trumpets that climbs, and bells after it */
  mvp() { this.last.wn = this.c?.currentTime; if (!this.play('win', 0.9, { same: true })) this.notes(440, [0, 0, 0, 4, 2, 4, 7, 12], 0.14, 0.5, 0.075, 'sawtooth'); this.notes(1760, [0, 4, 7, 12, 16], 0.07, 0.7, 0.03, 'sine', 1.1); }

  /** what lies over a land: wind, water, birds. ear = where one stands and looks */
  ambient(dt, fall, river, high) {
    const c = this.c; if (!c) return; const t = c.currentTime; this.wind.g.gain.setTargetAtTime(0.028 + high * 0.04 + Math.sin(t * 0.37) * 0.010, t, 0.4); this.fall.g.gain.setTargetAtTime(fall * 0.26, t, 0.25); this.river.g.gain.setTargetAtTime(river * (this.brook ? 0.015 : 0.04), t, 0.3); this.brook?.gain.setTargetAtTime(Math.min(1, river * 0.5 + fall * 0.35), t, 0.4);
    if (this.gloom && R() < dt * 0.035) this.play('gloom', 0.12 + R() * 0.12, { to: this.air, r: 0.9 + R() * 0.2 }); if (R() < dt * 0.05 * this.birds && this.buf) this.play('birdsong', 0.1 + R() * 0.16, { to: this.air, r: 0.9 + R() * 0.3 });
    if (R() < dt * (this.buf ? 0.05 : 0.16) * this.birds) { const f = 2300 + R() * 1700, n = 2 + Math.floor(R() * 4); this.out = this.air; for (let i = 0; i < n; i++) this.tone(f * (1 + R() * 0.12), f * (0.85 + R() * 0.3), 0.09, 0.024, 'sine', i * 0.13); this.out = this.fx; } this.music.update(dt); }
  /** the voice of a fighter: the same sounds, made by what he holds. His own rests, so that friends do not silence him */
  of(f) { return f.voice ||= Object.assign(Object.create(this), { f, last: {}, was: {} }); }
}
