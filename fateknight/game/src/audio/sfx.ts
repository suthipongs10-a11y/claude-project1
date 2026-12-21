/**
 * Procedural audio: every sound effect and the music loop are synthesised with WebAudio at runtime,
 * so audio adds ~0 bytes to the download. Representative set for P2 (GDD ch. audio):
 * melee hits, ranged, magic, heals, ultimates, boss telegraphs/phases, UI, summon reveal, stingers, ambient music.
 */
export type Sfx =
  | 'slash' | 'clash' | 'heavy' | 'bite' | 'hit' | 'crit' | 'miss' | 'bow' | 'magic' | 'holy' | 'poison' | 'heal' | 'barrier'
  | 'dash' | 'death' | 'ultimate' | 'boom' | 'telegraph' | 'phase' | 'click' | 'summon' | 'legend' | 'win' | 'loss' | 'step'
  // summoning altar cinematic (SummonScene); `p` = tier 0..2, rune index, rarity or length in seconds where noted
  | 'sm_gather' | 'sm_absorb' | 'sm_charge' | 'sm_rune' | 'sm_pillar' | 'sm_wind' | 'sm_thunder' | 'sm_spot' | 'sm_fall'
  | 'sm_land' | 'sm_appear' | 'sm_rise' | 'sm_glint' | 'sm_reveal' | 'sm_flip' | 'sm_spirit';

export type MusicMode = 'title' | 'hub' | 'summon' | 'battle' | 'boss' | 'victory' | 'defeat' | 'off';
/** the end-of-battle pieces: played once, never looped, and they have no synthesised stand-in (the win / loss sting is) */
const ONCE: ReadonlySet<MusicMode> = new Set<MusicMode>(['victory', 'defeat']);
/** how long an end-of-battle piece may run over the next screen before the screen's own music takes over */
const ONCE_MAX_MS = 35000;

// the build's map of public files -> content hash (vite.config.ts; the same map artVer.ts uses, read here directly so
// this file keeps having no imports). Empty in dev and tests: then a file is simply tried.
declare const __ART_VER__: Record<string, string>;
const ART: Record<string, string> = typeof __ART_VER__ !== 'undefined' ? __ART_VER__ : {};
const artKey = (u: string) => u.replace(/^(?:\.?\/)+/, '');
/** is `path` a file of this build: true / false, undefined when the build has no map (dev) */
const hasArt = (path: string): boolean | undefined => (Object.keys(ART).length ? artKey(path) in ART : undefined);
const ver = (path: string) => (ART[artKey(path)] ? `${path}?v=${ART[artKey(path)]}` : path);

const PREF_KEY = 'fk_audio';
interface Prefs { sfx: number; music: number; muted: boolean }

class AudioEngine {
  ctx?: AudioContext;
  private master?: GainNode;
  private sfxBus?: GainNode;
  private musicBus?: GainNode;
  private noiseBuf?: AudioBuffer;
  private verb?: ConvolverNode;
  private last = new Map<Sfx, number>();
  private mode: MusicMode = 'off';
  private wanted: MusicMode = 'off';
  private musicTimer?: number;
  /** recorded music (public/assets/music/<mode>.mp3): the element once asked for, null when the file is missing or broken */
  private tracks = new Map<MusicMode, HTMLAudioElement | null>();
  private playing?: HTMLAudioElement;
  /** the title screen holds its theme: what the game asks for meanwhile is kept in `after` (titleMusic) */
  private held = false;
  private after: MusicMode = 'off';
  /** an end-of-battle piece is playing: the calm screen music asked for meanwhile, started when the piece is over */
  private queued?: MusicMode;
  private onceTimer?: number;
  private step = 0;
  prefs: Prefs = { sfx: 0.7, music: 0.4, muted: false };
  /** recorded sounds (public/assets/sfx, see CREDITS.md), decoded once; a sound with no recording (or before it is loaded) is synthesised */
  private rec = new Map<string, AudioBuffer[]>();

  constructor() {
    try { Object.assign(this.prefs, JSON.parse(localStorage.getItem(PREF_KEY) ?? '{}')); } catch { /* defaults */ }
    // Browsers keep a page silent until the visitor's first real press. Which event counts differs: a mouse press
    // counts on pointerdown, a finger only when it lifts (pointerup / touchend / click), so all of them are heard.
    const EVS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;
    // The listeners stay for good. A phone can silence the page again at any time (iOS suspends or "interrupts" the
    // audio context when a piece of music ends, the screen locks or a call comes in) and refuses to start the next
    // piece of music from a timer: only a press may. So every press puts back whatever should be sounding.
    const unlock = () => {
      if (this.ctx?.state === 'running' && !this.playing?.paused) return;
      this.init();
      if (this.ctx && this.ctx.state !== 'running') void this.ctx.resume().catch(() => { /* next press */ });
      if (this.playing?.paused) void this.playing.play().catch(() => { /* still blocked */ });
    };
    for (const e of EVS) addEventListener(e, unlock);
    // back from another tab or app: the context may have been suspended meanwhile
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && this.ctx && this.ctx.state !== 'running') void this.ctx.resume().catch(() => { /* next press */ }); });
  }

  private init() {
    if (this.ctx) return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    this.master.connect(comp).connect(ctx.destination);
    this.sfxBus = ctx.createGain(); this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain(); this.musicBus.connect(this.master);
    // white noise source
    const n = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, n, n);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // small stone-hall reverb (decaying noise impulse)
    const len = Math.floor(n * 1.6);
    const ir = ctx.createBuffer(2, len, n);
    for (let c = 0; c < 2; c++) {
      const ch = ir.getChannelData(c);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    this.verb = ctx.createConvolver(); this.verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.22;
    this.verb.connect(wet).connect(this.master);
    this.applyPrefs();
    this.loadRecordings();
    if (this.wanted !== 'off') this.playMusic(this.wanted);
  }

  private loadRecordings() {
    const ctx = this.ctx!;
    for (const [name, n] of Object.entries(RECORDED)) {
      const list: AudioBuffer[] = [];
      this.rec.set(name, list);
      for (let i = 1; i <= n; i++) {
        void fetch(`/assets/sfx/${name}${i}.mp3`)
          .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
          .then(b => ctx.decodeAudioData(b))
          .then(buf => { list.push(buf); })
          .catch(() => { /* this take stays synthesised */ });
      }
    }
  }

  /** one random take of a recording, a little faster or slower each time so repeats do not sound stamped; false = none loaded */
  private sample(name: string, t: number, vol: number, rate = 1, verb = 0): boolean {
    const list = this.rec.get(name);
    if (!list?.length) return false;
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = list[Math.floor(Math.random() * list.length)];
    src.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g).connect(this.sfxBus!);
    if (verb) { const w = ctx.createGain(); w.gain.value = verb; g.connect(w).connect(this.verb!); }
    src.start(t);
    return true;
  }

  private applyPrefs() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master!.gain.setTargetAtTime(this.prefs.muted ? 0 : 1, t, 0.05);
    this.sfxBus!.gain.setTargetAtTime(this.prefs.sfx, t, 0.05);
    this.musicBus!.gain.setTargetAtTime(this.prefs.music * 0.5, t, 0.2);
  }

  /** a recorded track is a plain media element (it may start before the audio context exists): its own volume */
  private trackVol() {
    if (this.playing) this.playing.volume = this.prefs.muted ? 0 : Math.max(0, Math.min(1, this.prefs.music * 0.9));
  }

  setPrefs(p: Partial<Prefs>) {
    Object.assign(this.prefs, p);
    localStorage.setItem(PREF_KEY, JSON.stringify(this.prefs));
    this.trackVol();
    this.applyPrefs();
  }

  // ------------------------------------------------------------------ building blocks
  private env(g: GainNode, t: number, a: number, peak: number, dec: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  private tone(type: OscillatorType, f0: number, f1: number, t: number, dur: number, vol: number, o: { a?: number; verb?: number; bus?: GainNode; detune?: number } = {}) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator(); osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (o.detune) osc.detune.value = o.detune;
    const g = ctx.createGain();
    this.env(g, t, o.a ?? 0.005, vol, dur);
    osc.connect(g).connect(o.bus ?? this.sfxBus!);
    if (o.verb) { const s = ctx.createGain(); s.gain.value = o.verb; g.connect(s).connect(this.verb!); }
    osc.start(t); osc.stop(t + (o.a ?? 0.005) + dur + 0.05);
  }

  private noise(t: number, dur: number, vol: number, filt: BiquadFilterType, f0: number, f1 = f0, o: { q?: number; a?: number; verb?: number; bus?: GainNode } = {}) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf!;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    src.loop = dur > 1; // the noise buffer is 1 s long: long rumbles loop it instead of cutting off
    const f = ctx.createBiquadFilter(); f.type = filt; f.Q.value = o.q ?? 1;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    this.env(g, t, o.a ?? 0.003, vol, dur);
    src.connect(f).connect(g).connect(o.bus ?? this.sfxBus!);
    if (o.verb) { const s = ctx.createGain(); s.gain.value = o.verb; g.connect(s).connect(this.verb!); }
    src.start(t, Math.random() * 0.5); src.stop(t + (o.a ?? 0.003) + dur + 0.05);
  }

  /** a sound that grows to `vol` over most of `len`, then falls away (charges, choirs, wind) */
  private swell(type: OscillatorType | 'noise', f0: number, f1: number, t: number, len: number, vol: number, o: { peak?: number; verb?: number; detune?: number; filt?: BiquadFilterType; q?: number } = {}) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const pk = t + len * (o.peak ?? 0.85);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, pk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(this.sfxBus!);
    if (o.verb) { const s = ctx.createGain(); s.gain.value = o.verb; g.connect(s).connect(this.verb!); }
    let src: AudioScheduledSourceNode;
    if (type === 'noise') {
      const b = ctx.createBufferSource(); b.buffer = this.noiseBuf!; b.loop = true;
      const f = ctx.createBiquadFilter(); f.type = o.filt ?? 'bandpass'; f.Q.value = o.q ?? 1.2;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), pk);
      b.connect(f).connect(g); src = b;
    } else {
      const osc = ctx.createOscillator(); osc.type = type;
      osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), pk);
      if (o.detune) osc.detune.value = o.detune;
      osc.connect(g); src = osc;
    }
    src.start(t); src.stop(t + len + 0.05);
  }

  // ------------------------------------------------------------------ sfx
  /** a spell going off: the recording of its element when there is one (fire, ice, lightning, water, wind, earth, nature), else the plain magic sound */
  spell(element: string | undefined, delay = 0, vol = 1) {
    const ctx = this.ctx;
    if (!ctx || this.prefs.muted || ctx.state !== 'running') return;
    if (!element || !this.rec.get(element)?.length) return this.play('magic', delay, vol);
    const now = ctx.currentTime + delay;
    if (now - (this.last.get('magic') ?? -1) < (GAP.magic ?? 0.08)) return;
    this.last.set('magic', now);
    this.sample(element, now + 0.005, 0.42 * vol, 0.95 + Math.random() * 0.15, 0.2);
  }

  /** play a sound; `delay` in seconds. Each id is rate-limited so big fights don't turn into noise. */
  play(id: Sfx, delay = 0, vol = 1, p = 0) {
    const ctx = this.ctx;
    if (!ctx || this.prefs.muted || ctx.state !== 'running') return;
    const gap = GAP[id] ?? 0.04;
    const now = ctx.currentTime + delay;
    if (now - (this.last.get(id) ?? -1) < gap) return;
    this.last.set(id, now);
    const t = now + 0.005;
    const r = (a: number, b: number) => a + Math.random() * (b - a);
    const v = vol;
    switch (id) {
      case 'slash': // the blade through the air: a short whoosh that sweeps up, then down
        if (this.sample('swish', t, 0.5 * v)) break;
        this.noise(t, 0.11, 0.3 * v, 'bandpass', r(900, 1300), r(3800, 5200), { q: 1.8, a: 0.03 });
        this.noise(t + 0.05, 0.09, 0.16 * v, 'highpass', 5200, 2600, { a: 0.02 });
        break;
      case 'clash': { // steel on steel (p = weight 0..1: a heavier blow rings lower and longer)
        // recorded: a block, a critical or a heavy blow is blade on blade; a plain cut is the blade biting
        if (this.sample(p >= 0.5 || Math.random() < 0.35 ? 'clash' : 'blade', t, (0.5 + 0.25 * p) * v, 1 - 0.14 * p, 0.25)) {
          if (p > 0.5) this.tone('sine', 170, 60, t, 0.12, 0.3 * v);
          break;
        }
        // a struck blade is a stiff bar: its overtones are not harmonic, which is what makes it sound like metal and not a note
        const base = r(2300, 3100) * (1 - 0.38 * p), ring = (0.16 + 0.22 * p) * r(0.85, 1.2);
        const bar = [1, 1.47, 2.09, 2.56, 3.39, 4.12];
        bar.forEach((k, i) => this.tone(i % 2 ? 'triangle' : 'sine', base * k * r(0.985, 1.015), base * k * 0.985, t, ring / (1 + i * 0.35), (0.13 / (1 + i * 0.45)) * v,
          { a: 0.001, verb: 0.35, detune: r(-18, 18) }));
        // the bite of the edges meeting, and the scrape as they slide off
        this.noise(t, 0.025, 0.5 * v, 'highpass', 6500, 4000, { a: 0.001 });
        this.noise(t + 0.012, 0.07 + 0.05 * p, 0.2 * v, 'bandpass', r(5200, 7400), r(3000, 3800), { q: 5 });
        if (p > 0.5) this.tone('sine', 170, 60, t, 0.12, 0.3 * v); // the weight behind a heavy blow
        break;
      }
      case 'heavy':
        this.noise(t, 0.2, 0.45 * v, 'bandpass', 1800, 300, { q: 1 });
        this.tone('sine', 140, 45, t, 0.25, 0.5 * v);
        break;
      case 'bite':
        if (this.sample('bite', t, 0.6 * v)) break;
        this.noise(t, 0.09, 0.35 * v, 'highpass', 1500, 2500);
        this.tone('sawtooth', 220, 90, t, 0.08, 0.12 * v);
        break;
      case 'hit':
        this.noise(t, 0.07, 0.3 * v, 'lowpass', 2200, 500);
        this.tone('sine', r(150, 190), 60, t, 0.09, 0.35 * v);
        break;
      case 'crit':
        this.noise(t, 0.12, 0.4 * v, 'lowpass', 5000, 600);
        this.tone('sine', 220, 50, t, 0.18, 0.5 * v);
        this.tone('triangle', 1320, 1320, t + 0.01, 0.18, 0.07 * v, { verb: 0.6 });
        break;
      case 'miss':
        this.noise(t, 0.15, 0.18 * v, 'bandpass', 900, 2600, { q: 2, a: 0.04 });
        break;
      case 'bow':
        if (this.sample('bow', t, 0.55 * v, r(0.92, 1.12))) break;
        this.tone('triangle', r(480, 560), 200, t, 0.12, 0.18 * v);
        this.noise(t + 0.02, 0.16, 0.14 * v, 'bandpass', 3000, 1200, { q: 3, a: 0.03 });
        break;
      case 'magic':
        if (this.sample('magic', t, 0.45 * v, r(0.9, 1.15), 0.3)) break;
        for (let i = 0; i < 3; i++) this.tone('sine', 660 * (1 + i * 0.5), 990 * (1 + i * 0.5), t + i * 0.04, 0.22, 0.07 * v, { verb: 0.8 });
        this.noise(t, 0.25, 0.06 * v, 'bandpass', 4000, 7000, { q: 4, a: 0.05 });
        break;
      case 'holy':
        [784, 988, 1175, 1568].forEach((f, i) => this.tone('sine', f, f, t + i * 0.035, 0.55, 0.06 * v, { a: 0.02, verb: 1 }));
        break;
      case 'poison':
        for (let i = 0; i < 4; i++) this.tone('sine', r(180, 320), r(400, 700), t + i * 0.05, 0.06, 0.12 * v);
        break;
      case 'heal':
        if (this.sample('heal', t, 0.4 * v, 1, 0.2)) break;
        [523, 659, 784].forEach((f, i) => this.tone('triangle', f, f * 1.01, t + i * 0.06, 0.3, 0.07 * v, { a: 0.02, verb: 0.7 }));
        break;
      case 'barrier':
        this.tone('sine', 300, 600, t, 0.3, 0.12 * v, { a: 0.03, verb: 0.6 });
        this.tone('sine', 450, 900, t, 0.3, 0.06 * v, { a: 0.03 });
        break;
      case 'dash':
        this.noise(t, 0.3, 0.35 * v, 'bandpass', 400, 2400, { q: 1.2, a: 0.05 });
        this.tone('sine', 90, 50, t + 0.25, 0.3, 0.5 * v);
        break;
      case 'death':
        this.tone('sawtooth', 220, 55, t, 0.5, 0.12 * v, { verb: 0.5 });
        this.noise(t, 0.4, 0.15 * v, 'lowpass', 1200, 200);
        break;
      case 'ultimate':
        // rising shimmer + choir-ish fifth
        this.noise(t, 0.6, 0.18 * v, 'bandpass', 500, 6000, { q: 2, a: 0.4 });
        this.tone('sawtooth', 110, 220, t, 0.6, 0.06 * v, { a: 0.3, verb: 0.8 });
        this.tone('sawtooth', 165, 330, t, 0.6, 0.05 * v, { a: 0.3, verb: 0.8, detune: 8 });
        break;
      case 'boom':
        this.tone('sine', 120, 30, t, 0.7, 0.9 * v);
        this.noise(t, 0.6, 0.55 * v, 'lowpass', 3000, 120, { verb: 0.7 });
        this.noise(t, 0.12, 0.3 * v, 'highpass', 3000, 5000);
        break;
      case 'telegraph':
        this.tone('square', 440, 440, t, 0.12, 0.07 * v);
        this.tone('square', 440, 440, t + 0.18, 0.12, 0.07 * v);
        this.tone('sine', 70, 55, t, 0.6, 0.35 * v, { a: 0.1 });
        break;
      case 'phase':
        this.tone('sawtooth', 55, 40, t, 1.4, 0.25 * v, { a: 0.2, verb: 0.8 });
        this.tone('sawtooth', 82, 58, t, 1.4, 0.18 * v, { a: 0.2, verb: 0.8, detune: -10 });
        this.noise(t, 1.2, 0.25 * v, 'lowpass', 600, 80, { a: 0.3 });
        break;
      case 'click':
        this.tone('triangle', 900, 700, t, 0.04, 0.08 * v);
        break;
      case 'step':
        this.tone('sine', 400, 600, t, 0.08, 0.06 * v);
        break;
      case 'summon':
        this.noise(t, 0.8, 0.12 * v, 'bandpass', 300, 5000, { q: 3, a: 0.6 });
        [392, 523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, t + 0.5 + i * 0.07, 0.6, 0.07 * v, { verb: 1 }));
        break;
      case 'legend':
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone('sine', f, f, t + i * 0.06, 1.2, 0.08 * v, { a: 0.01, verb: 1.2 }));
        this.tone('sine', 131, 131, t, 1.5, 0.3 * v, { a: 0.05 });
        break;
      case 'win':
        [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.4]].forEach(([f, d]) => {
          this.tone('square', f, f, t + d, 0.35, 0.05 * v, { verb: 0.6 });
          this.tone('triangle', f / 2, f / 2, t + d, 0.4, 0.1 * v);
        });
        break;
      case 'loss':
        [[392, 0], [311, 0.3], [262, 0.6]].forEach(([f, d]) => this.tone('sawtooth', f, f * 0.98, t + d, 0.6, 0.06 * v, { a: 0.03, verb: 0.9 }));
        this.tone('sine', 65, 55, t, 1.6, 0.3 * v, { a: 0.1 });
        break;
      // ---------------------------------------------------------------- summoning altar
      case 'sm_gather': { // stones lift and glide in (p = glide length in s): rising whoosh + a glissando of chimes
        const len = Math.max(0.5, p);
        this.swell('noise', 400, 4200, t, len + 0.2, 0.26 * v, { q: 1.4, peak: 0.8, verb: 0.5 });
        [784, 988, 1175, 1397, 1568, 1976].forEach((f, i) => this.tone('triangle', f, f, t + i * len / 7, 0.5, 0.045 * v, { verb: 1 }));
        break;
      }
      case 'sm_absorb':   // the stones sink into the altar
        this.tone('sine', 200, 55, t, 0.35, 0.55 * v);
        this.noise(t, 0.25, 0.2 * v, 'lowpass', 2500, 200);
        this.tone('sine', 1568, 1568, t + 0.02, 0.9, 0.05 * v, { verb: 1.2 });
        break;
      case 'sm_charge': { // power builds: a rising drone, longer and darker per tier
        const len = [1.3, 2.2, 3.4][p] ?? 1.3;
        const base = [110, 82, 55][p] ?? 110;
        this.swell('sawtooth', base, base * 2, t, len, 0.07 * v, { verb: 0.6, detune: 7 });
        this.swell('sawtooth', base * 1.5, base * 3, t, len, 0.05 * v, { verb: 0.6, detune: -7 });
        this.swell('noise', 300, 3500, t, len, 0.14 * v, { q: 1.5 });
        if (p >= 2) this.swell('sine', 40, 32, t, len, 0.35 * v, { peak: 0.5 });
        break;
      }
      case 'sm_rune': {   // each rune lights with a rising bell
        const f = [523, 587, 659, 784, 880, 1047, 1175, 1319][p % 8];
        this.tone('sine', f, f, t, 0.7, 0.11 * v, { verb: 1 });
        this.tone('triangle', f * 2.01, f * 2.01, t, 0.25, 0.04 * v);
        this.tone('sine', 90, 60, t, 0.12, 0.2 * v);
        break;
      }
      case 'sm_pillar':   // the pillar of light: a roar of air and a bright chord
        this.noise(t, 1.4, 0.5 * v, 'lowpass', 300, 5000, { a: 0.08, verb: 0.8 });
        this.tone('sine', 110, 40, t, 1.2, 0.7 * v);
        [262, 330, 392, 523, 659].forEach(f => this.tone('triangle', f, f, t + 0.05, 1.5, 0.05 * v, { a: 0.1, verb: 1.2 }));
        break;
      case 'sm_wind':     // the storm rolls in
        this.swell('noise', 250, 900, t, 2.6, 0.32 * v, { q: 0.8, peak: 0.6 });
        this.swell('noise', 1200, 400, t + 0.4, 2.2, 0.12 * v, { q: 3, peak: 0.5 });
        break;
      case 'sm_thunder':  // crack + long rumble
        this.noise(t, 0.09, 0.7 * v, 'highpass', 1800, 4000);
        this.noise(t + 0.02, r(1.4, 2.0), 0.75 * v, 'lowpass', 1600, 70, { verb: 0.9 });
        this.tone('sine', r(65, 80), 28, t, 1.3, 0.6 * v);
        break;
      case 'sm_spot':     // the heavens open: a soft choir with shimmer
        for (const [f, d] of [[220, 6], [277, -6], [330, 5], [440, -5], [554, 4]]) {
          this.swell('triangle', f, f * 1.003, t, 2.4, 0.05 * v, { peak: 0.4, verb: 1.4, detune: d });
          this.swell('sine', f * 2, f * 2, t, 2.4, 0.025 * v, { peak: 0.5, verb: 1.4 });
        }
        this.swell('noise', 3000, 9000, t, 2.0, 0.06 * v, { q: 4, peak: 0.5 });
        break;
      case 'sm_fall':     // plunging from the sky
        this.tone('sine', 2600, 260, t, 0.8, 0.12 * v, { a: 0.02 });
        this.swell('noise', 4000, 500, t, 0.8, 0.25 * v, { q: 2, peak: 0.9 });
        break;
      case 'sm_land':     // the slam onto the altar
        this.tone('sine', 95, 24, t, 1.6, 1.0 * v);
        this.tone('square', 60, 30, t, 0.35, 0.18 * v);
        this.noise(t, 1.3, 0.85 * v, 'lowpass', 5000, 70, { verb: 1 });
        this.noise(t, 0.14, 0.5 * v, 'highpass', 2500, 6000);
        this.noise(t + 0.15, 1.2, 0.15 * v, 'bandpass', 900, 300, { q: 2 });   // debris
        break;
      case 'sm_appear': { // the knight arrives
        const n = [3, 4, 6][p] ?? 3;
        [523, 659, 784, 1047, 1319, 1568].slice(0, n).forEach((f, i) => this.tone('sine', f, f, t + i * 0.04, 0.9, 0.07 * v, { verb: 1.2 }));
        this.noise(t, 0.4, 0.12 * v, 'highpass', 4000, 9000, { a: 0.01 });
        this.tone('sine', 130, 65, t, 0.4, 0.3 * v);
        break;
      }
      case 'sm_spirit': { // the God-Knight's spirit (p = length in s): a low drone under a slow choir that brightens
        const len = Math.max(2, p);
        this.swell('sine', 55, 55, t, len, 0.3 * v, { peak: 0.55 });
        this.swell('sawtooth', 110, 110, t, len, 0.03 * v, { peak: 0.6, verb: 1, detune: 5 });
        for (const [f, d, k] of [[220, 7, 0.5], [262, -6, 0.6], [330, 5, 0.7], [392, -4, 0.8], [523, 3, 0.85]]) {
          this.swell('triangle', f, f * 1.003, t + len * 0.08 * (k - 0.5), len, 0.045 * v, { peak: k, verb: 1.6, detune: d });
          this.swell('sine', f * 2, f * 2.004, t, len, 0.018 * v, { peak: k, verb: 1.6 });
        }
        this.swell('noise', 2500, 8000, t + len * 0.3, len * 0.7, 0.05 * v, { q: 4, peak: 0.7 });
        break;
      }
      case 'sm_rise':     // rising to stand: a swelling shimmer
        this.swell('noise', 800, 7000, t, 1.3, 0.12 * v, { q: 2.5 });
        this.swell('triangle', 330, 660, t, 1.3, 0.05 * v, { verb: 1 });
        this.swell('triangle', 495, 990, t, 1.3, 0.035 * v, { verb: 1 });
        break;
      case 'sm_glint':
        this.tone('sine', 2637, 2637, t, 0.5, 0.06 * v, { verb: 1.2 });
        this.tone('sine', 3520, 3520, t + 0.04, 0.4, 0.04 * v, { verb: 1.2 });
        break;
      case 'sm_reveal':   // card sting, scaled by tier
        if (p <= 0) {
          [659, 988].forEach((f, i) => this.tone('triangle', f, f, t + i * 0.08, 0.6, 0.08 * v, { verb: 0.8 }));
          this.tone('sine', 196, 98, t, 0.3, 0.3 * v);
        } else if (p === 1) {
          this.tone('sine', 110, 40, t, 0.6, 0.7 * v);
          this.noise(t, 0.4, 0.3 * v, 'lowpass', 3000, 200);
          for (const f of [262, 330, 392, 523]) { this.tone('sawtooth', f, f, t, 0.9, 0.035 * v, { a: 0.02, verb: 1 }); this.tone('triangle', f * 2, f * 2, t, 1.0, 0.04 * v, { verb: 1 }); }
          [1047, 1319, 1568].forEach((f, i) => this.tone('sine', f, f, t + 0.12 + i * 0.06, 0.9, 0.05 * v, { verb: 1.2 }));
        } else {
          this.tone('sine', 80, 24, t, 1.6, 0.9 * v);
          this.noise(t, 1.2, 0.45 * v, 'lowpass', 6000, 80, { verb: 1 });
          for (const f of [220, 277, 330, 440, 554, 659]) { this.tone('sawtooth', f, f, t, 1.8, 0.03 * v, { a: 0.03, verb: 1.3, detune: 6 }); this.tone('triangle', f, f, t, 2.0, 0.04 * v, { verb: 1.3 }); }
          [880, 1109, 1319, 1760, 2217, 2637].forEach((f, i) => this.tone('sine', f, f, t + 0.1 + i * 0.07, 1.4, 0.045 * v, { verb: 1.4 }));
          this.swell('noise', 5000, 10000, t, 1.8, 0.1 * v, { q: 3, peak: 0.2 });
        }
        break;
      case 'sm_flip':     // ten-pull card turning over; rarer cards ring
        this.noise(t, 0.05, 0.25 * v, 'bandpass', 3200, 1600, { q: 2 });
        this.tone('triangle', 1200, 800, t, 0.05, 0.05 * v);
        if (p >= 2) this.tone('sine', [0, 0, 1047, 1319, 1568, 1976, 2349, 2637][p] ?? 1568, [0, 0, 1047, 1319, 1568, 1976, 2349, 2637][p] ?? 1568, t + 0.03, 0.5, 0.05 * v, { verb: 1 });
        if (p >= 3) {     // rare+ ring out: a rising arpeggio that grows with rarity, a shimmer, and a low thump from 4
          const base = [0, 0, 0, 659, 784, 880, 988, 1047][p] ?? 784;
          [1, 1.26, 1.5, 2].slice(0, p - 1).forEach((k, i) => this.tone('triangle', base * k, base * k, t + 0.06 + i * 0.07, 0.8, 0.05 * v, { verb: 1.3 }));
          this.swell('noise', 3000, 9000, t, 0.5 + p * 0.08, 0.05 * v, { q: 3, peak: 0.3 });
          if (p >= 4) this.tone('sine', 110, 55, t, 0.5, 0.25 * v);
        }
        break;
    }
  }

  // ------------------------------------------------------------------ music
  /**
   * The music of a screen. A recording at assets/music/<mode>.mp3 plays when the build has one (looped); a mode with
   * no recording, or one that fails to load, falls back to the procedural loop (drone + minor arpeggio; battle/boss
   * add a pulse and drums; the title uses the hub loop). Presentation only.
   */
  music(mode: MusicMode) {
    if (this.held) { this.after = mode; return; }
    // the victory / defeat piece keeps playing over the screen the player lands on; anything else cuts it
    if (this.onceTimer !== undefined && (mode === 'hub' || mode === 'summon')) { this.queued = mode; this.wanted = mode; return; }
    this.endOnce();
    this.playMusic(mode);
  }

  /**
   * A battle is over. With a recording (assets/music/victory.mp3 / defeat.mp3) that piece plays once, for at most
   * ONCE_MAX_MS, then the music of the screen the player is on by then; without one, the synthesised sting as before.
   */
  result(win: boolean) {
    const mode: MusicMode = win ? 'victory' : 'defeat';
    if (this.held || this.prefs.muted || !this.track(mode)) { this.play(win ? 'win' : 'loss', 0.3); return; }
    this.endOnce();
    this.playMusic(mode);
    const a = this.playing;
    if (!a) return;
    // nothing may have asked for music again by the time the piece ends (the hub was already shown, or the
    // player is still reading the result): the calm hub music then follows, the game never falls silent
    this.queued = 'hub';
    const over = () => {
      if (this.playing !== a || this.onceTimer === undefined) return;
      const next = this.queued ?? 'hub';
      this.endOnce();
      // a short fade when the piece is cut rather than finished
      const v0 = a.volume; let k = 0;
      const fade = window.setInterval(() => {
        k++;
        if (this.playing !== a || k >= 12 || a.ended) { clearInterval(fade); if (this.playing === a) this.playMusic(next); return; }
        a.volume = v0 * (1 - k / 12);
      }, 100);
    };
    a.addEventListener('ended', over, { once: true });
    this.onceTimer = window.setTimeout(over, ONCE_MAX_MS);
  }

  private endOnce() {
    if (this.onceTimer !== undefined) clearTimeout(this.onceTimer);
    this.onceTimer = undefined; this.queued = undefined;
  }

  /** music is wanted but the browser has not let it start yet (no tap or key on this page so far) */
  get waitingForTap(): boolean {
    if (this.prefs.muted) return false;
    if (this.playing) return this.playing.paused;
    return !this.ctx || this.ctx.state !== 'running';
  }

  /** หน้าแรก: hold the title theme until the player enters, then play what the game asked for meanwhile */
  titleMusic(on: boolean) {
    if (on) { this.held = false; this.after = this.wanted === 'title' ? 'off' : this.wanted; this.playMusic('title'); this.held = true; return; }
    if (!this.held) return;
    this.held = false;
    this.playMusic(this.after);
  }

  /** the recording of `mode`: the element, null = none (use the synth). Asked for once. */
  private track(mode: MusicMode): HTMLAudioElement | null {
    if (mode === 'off' || typeof Audio === 'undefined') return null;
    const have = this.tracks.get(mode);
    if (have !== undefined) return have;
    const path = `./assets/music/${mode}.mp3`;
    if (hasArt(path) === false) { this.tracks.set(mode, null); return null; }
    const a = new Audio();
    a.loop = !ONCE.has(mode); a.preload = ONCE.has(mode) ? 'none' : 'auto';
    a.addEventListener('error', () => {
      this.tracks.set(mode, null);
      if (this.playing === a) { this.playing = undefined; if (this.mode === mode) { this.mode = 'off'; this.playMusic(this.wanted); } }
    });
    a.src = ver(path);
    this.tracks.set(mode, a);
    return a;
  }

  private playMusic(mode: MusicMode) {
    this.wanted = mode;
    if (mode === this.mode) return;
    const file = this.track(mode);
    if (!file && ONCE.has(mode)) mode = 'off'; // no recording of an end-of-battle piece: silence, the sting plays instead
    if (!file && mode !== 'off' && !this.ctx) {
      // the synth needs the audio context (first gesture): init() comes back here. A recording that plays stops now.
      this.playing?.pause(); this.playing = undefined; this.mode = 'off';
      return;
    }
    this.mode = mode;
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = undefined;
    if (this.playing && this.playing !== file) this.playing.pause();
    this.playing = undefined;
    if (mode === 'off') return;
    if (file) {
      this.playing = file;
      this.trackVol();
      try { file.currentTime = 0; } catch { /* not loaded yet */ }
      void file.play().catch(() => { /* no gesture yet: the unlock handler starts it */ });
      return;
    }
    if (!this.ctx) return;
    const synth = mode === 'title' || mode === 'summon' ? 'hub' : mode;
    const bpm = synth === 'hub' ? 72 : synth === 'battle' ? 112 : 124;
    const spb = 60 / bpm / 2; // eighth notes
    let next = this.ctx.currentTime + 0.1;
    this.step = 0;
    const tick = () => {
      const ctx = this.ctx!;
      while (next < ctx.currentTime + 0.4) { this.musicStep(synth, next, spb); next += spb; this.step++; }
    };
    tick();
    this.musicTimer = window.setInterval(tick, 150);
  }

  private musicStep(mode: MusicMode, t: number, spb: number) {
    const s = this.step;
    const bus = this.musicBus!;
    // progressions (A minor / D minor modal)
    const prog = mode === 'boss' ? [[45, 52, 57, 60], [46, 53, 58, 61], [43, 50, 55, 58], [44, 51, 56, 59]]
      : [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]];
    const bar = Math.floor(s / 16) % prog.length;
    const ch = prog[bar];
    const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
    const in16 = s % 16;
    if (in16 === 0) {
      // pad: drone root + fifth, long and soft
      const dur = spb * 16;
      for (const m of [ch[0], ch[1]]) {
        this.tone('sawtooth', hz(m), hz(m), t, dur, 0.035, { a: spb * 4, bus, verb: 0.5, detune: 6 });
        this.tone('sawtooth', hz(m), hz(m), t, dur, 0.035, { a: spb * 4, bus, detune: -6 });
      }
      this.tone('sine', hz(ch[0] - 12), hz(ch[0] - 12), t, dur, mode === 'hub' ? 0.12 : 0.16, { a: spb * 2, bus });
    }
    // arpeggio
    const pat = mode === 'hub' ? [0, -1, 2, -1, 3, -1, 2, -1, 1, -1, 2, -1, 3, -1, -1, -1]
      : [0, 2, 3, 2, 1, 2, 3, 2, 0, 2, 3, 2, 1, 3, 2, 3];
    const n = pat[in16];
    if (n >= 0) this.tone('triangle', hz(ch[n] + 12), hz(ch[n] + 12), t, spb * 1.6, mode === 'hub' ? 0.04 : 0.03, { bus, verb: 0.9 });
    if (mode !== 'hub') {
      // drums: kick on 1 & 3 (boss: four-on-floor), snare on 2 & 4, hats
      const kick = mode === 'boss' ? in16 % 4 === 0 : in16 % 8 === 0 || in16 === 6;
      if (kick) { this.tone('sine', 110, 40, t, 0.18, 0.3, { bus }); }
      if (in16 % 8 === 4) this.noise(t, 0.12, 0.09, 'bandpass', 1800, 900, { bus, verb: 0.4 });
      if (in16 % 2 === 1) this.noise(t, 0.03, 0.025, 'highpass', 7000, 9000, { bus });
      // bass pulse
      if (in16 % 2 === 0) this.tone('square', hz(ch[0] - 24), hz(ch[0] - 24), t, spb * 0.8, 0.05, { bus });
    }
  }
}

/** recordings in public/assets/sfx: name -> number of takes (`<name><1..n>.mp3`); sources and licences in fateknight/CREDITS.md */
const RECORDED: Record<string, number> = {
  clash: 10, blade: 10, swish: 13, bite: 3, bow: 1, magic: 2, heal: 8,
  fire: 5, ice: 5, lightning: 5, water: 3, wind: 3, earth: 3, nature: 3, // spell impacts by element (AudioEngine.spell)
};

const GAP: Partial<Record<Sfx, number>> = {
  slash: 0.05, clash: 0.07, hit: 0.045, bite: 0.05, bow: 0.06, magic: 0.08, holy: 0.15, poison: 0.12, heal: 0.3, barrier: 0.15,
  sm_rune: 0.05, sm_flip: 0.025, sm_thunder: 0.08, sm_glint: 0.1,
  miss: 0.08, death: 0.1, boom: 0.12, ultimate: 0.3, telegraph: 0.3, phase: 1, click: 0.03, step: 0.05, crit: 0.06, heavy: 0.07,
};

export const audio = new AudioEngine();
(window as unknown as { __audio: AudioEngine }).__audio = audio;
