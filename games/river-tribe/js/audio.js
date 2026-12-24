/* เสียงสังเคราะห์ทั้งหมดด้วย WebAudio: เอฟเฟกต์ ลำธาร และทำนองระนาดเบา ๆ */
(function () {
'use strict';
let ac, master, music, on = true, next = 0, step = 0, mood = 'home';
try { on = localStorage.getItem('river-tribe-sound') !== '0'; } catch (e) {}
const A = window.G.audio = { get on() { return on; } };
A.start = () => {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination);
  music = ac.createGain(); music.gain.value = .32; const d = ac.createDelay(); d.delayTime.value = .31; const f = ac.createGain(); f.gain.value = .3; music.connect(master); music.connect(d); d.connect(f); f.connect(d); f.connect(master);
  const n = noise(4), b = ac.createBiquadFilter(), g = ac.createGain(); n.loop = true; b.type = 'bandpass'; b.frequency.value = 620; b.Q.value = .5; g.gain.value = .035; n.connect(b); b.connect(g); g.connect(master); n.start(); A.stream = g;
  next = ac.currentTime + .4; setInterval(tick, 120);
};
A.stop = () => { if (ac) ac.suspend(); };
A.toggle = () => { on = !on; if (master) master.gain.setTargetAtTime(on ? .5 : 0, ac.currentTime, .05); try { localStorage.setItem('river-tribe-sound', on ? '1' : '0'); } catch (e) {} return on; };
A.mood = m => { mood = m; if (A.stream) A.stream.gain.setTargetAtTime(m === 'home' ? .035 : .008, ac.currentTime, .4); };
const noise = s => { const b = ac.createBuffer(1, ac.sampleRate * s, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ac.createBufferSource(); n.buffer = b; return n; };
function tone(f, t, d, v, type = 'sine', to, out = master) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); }
function hiss(t, d, v, f, type = 'lowpass', to) { const n = noise(d + .02), b = ac.createBiquadFilter(), g = ac.createGain(); b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(b); b.connect(g); g.connect(master); n.start(t); }
const P = [0, 2, 4, 7, 9], hz = (b, n) => b * 2 ** ((P[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
const TUNE = { home: [0, 2, 3, 5, 4, 3, 2, -1, 0, 3, 5, 7, 6, 5, 3, 4, 2, 3, 5, 4, 2, 1, 0, -1], battle: [0, 0, 3, 0, 5, 4, 3, 2, 0, 0, 4, 0, 6, 5, 3, 1], night: [4, 3, 1, -1, 1, 3, -1, -4, 0, 1, 3, 1, -1, -2, -4, -1] };
function tick() {
  if (ac.state !== 'running') return; const bt = mood === 'battle', L = bt ? .19 : .36;
  if (next < ac.currentTime - 1) next = ac.currentTime + .05;
  while (next < ac.currentTime + .3) {
    const q = TUNE[mood], n = q[step % q.length], base = bt ? 220 : 293.7;
    if (bt || step % 8 !== 7) { const f = hz(base, n); tone(f, next, bt ? .3 : .7, .15, 'triangle', 0, music); tone(f * 3.99, next, .09, .035, 'sine', 0, music); }
    if (step % (bt ? 4 : 8) === 0) tone(hz(base / 4, step % 16 ? 3 : 0), next, bt ? .5 : 1.8, .2, 'sine', 0, music);
    if (bt && step % 2 === 0) hiss(next, .05, .035, 5200, 'highpass');
    next += L; step++;
  }
}
const F = {
  click: t => tone(620, t, .06, .12, 'triangle', 480),
  collect: t => { [0, 2, 4].forEach((n, i) => tone(hz(587, n), t + i * .055, .16, .16, 'triangle')); hiss(t, .12, .08, 1800, 'bandpass', 700); },
  hammer: t => { tone(190, t, .09, .3, 'square', 90); hiss(t, .05, .2, 2600, 'bandpass'); },
  place: t => { tone(120, t, .16, .45, 'sine', 55); hiss(t, .14, .16, 700); },
  done: t => [0, 2, 4, 5, 7].forEach((n, i) => tone(hz(440, n), t + i * .08, .34, .17, 'triangle')),
  hit: t => { tone(170, t, .12, .5, 'square', 60); hiss(t, .1, .34, 1500, 'lowpass', 300); },
  big: t => { tone(95, t, .4, .8, 'sine', 30); hiss(t, .4, .5, 900, 'lowpass', 90); },
  throw: t => hiss(t, .16, .16, 900, 'bandpass', 3400),
  heal: t => [4, 5, 7, 9].forEach((n, i) => tone(hz(523, n), t + i * .06, .4, .09)),
  guard: t => { tone(880, t, .3, .13, 'triangle', 660); tone(1320, t, .24, .07, 'sine'); },
  warn: t => { tone(220, t, .14, .2, 'square', 200); tone(220, t + .18, .16, .2, 'square', 200); },
  win: t => [0, 2, 4, 5, 4, 5, 7, 9].forEach((n, i) => tone(hz(440, n), t + i * .11, .42, .2, 'triangle')),
  lose: t => [5, 4, 2, 0].forEach((n, i) => tone(hz(330, n), t + i * .2, .5, .17, 'triangle')),
  no: t => tone(200, t, .16, .16, 'square', 140),
};
A.play = k => { if (ac && on && F[k]) F[k](ac.currentTime + .005); };
})();
