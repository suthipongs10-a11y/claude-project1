// virtual clock + supersampled WebGL canvas + sfx log. __v.live=true runs with real time; __v.step(ms) advances one frame.
(() => {
  const SS = window.__SS || 1.5;
  const rNow = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window), rST = window.setTimeout.bind(window), rSI = window.setInterval.bind(window);
  const base = Date.now(); let v = rNow(), last = rNow(), id = 1; let timers = new Map(), rafs = new Map();
  performance.now = () => v; const D = Date; const vd = () => Math.floor(base + v);
  class FD extends D { constructor(...a) { a.length ? super(...a) : super(vd()); } static now() { return vd(); } } window.Date = FD;
  window.setTimeout = (f, ms = 0, ...a) => { const i = id++; timers.set(i, { t: v + Math.max(0, +ms || 0), f, a }); return i; };
  window.setInterval = (f, ms = 0, ...a) => { const i = id++; timers.set(i, { t: v + Math.max(4, +ms || 0), f, a, every: Math.max(4, +ms || 0) }); return i; };
  window.clearTimeout = window.clearInterval = i => { timers.delete(i); };
  window.requestAnimationFrame = f => { const i = id++; rafs.set(i, f); return i; }; window.cancelAnimationFrame = i => { rafs.delete(i); };
  const call = (f, ...a) => { try { typeof f === 'function' ? f(...a) : 0; } catch (e) { rST(() => { throw e; }); } };
  function timersTo(t) { for (let n = 0; n < 4000; n++) { let b = null, bi; for (const [i, x] of timers) if (x.t <= t && (!b || x.t < b.t)) { b = x; bi = i; } if (!b) break; v = Math.max(v, b.t); if (b.every) b.t = v + b.every; else timers.delete(bi); call(b.f, ...b.a); } v = t; }
  function frame() { const r = rafs; rafs = new Map(); for (const f of r.values()) call(f, v); }
  const V = window.__v = { live: true, sfx: [], bufs: new Map(), t0: 0, now: () => v,
    step(ms) { timersTo(v + ms); for (const a of document.getAnimations()) { try { if (a.playState === 'running' || a.__p) { if (!a.__p) { a.pause(); a.__p = 1; } const e = a.effect && a.effect.getComputedTiming().endTime; const c = (a.currentTime || 0) + ms * (a.playbackRate || 1); if (e !== undefined && e !== Infinity && c >= e) { a.__p = 0; a.finish(); } else a.currentTime = c; } } catch (e) {} } frame(); },
    freeze() { V.live = false; V.t0 = v; V.sfx.length = 0; } };
  rSI(() => { const n = rNow(); if (V.live) timersTo(v + Math.min(200, n - last)); last = n; }, 4);
  (function l() { rRAF(l); if (V.live) frame(); })();
  // canvas supersampling
  const P = HTMLCanvasElement.prototype, gc = P.getContext, dw = Object.getOwnPropertyDescriptor(P, 'width'), dh = Object.getOwnPropertyDescriptor(P, 'height');
  P.getContext = function (k, o) {
    const has = this.__gl; const g = gc.call(this, k, k.startsWith('webgl') ? { ...o, preserveDrawingBuffer: true } : o);
    if (g && k.startsWith('webgl') && !has && !window.__glc && dw.get.call(this) >= 1000) { window.__glc = this; const c = this; this.__gl = g; let lw = dw.get.call(c), lh = dh.get.call(c);
      Object.defineProperty(c, 'width', { get: () => lw, set: x => { lw = x; dw.set.call(c, Math.round(x * SS)); } }); Object.defineProperty(c, 'height', { get: () => lh, set: x => { lh = x; dh.set.call(c, Math.round(x * SS)); } });
      c.width = lw; c.height = lh;
      Object.defineProperty(g, 'drawingBufferWidth', { get: () => lw }); Object.defineProperty(g, 'drawingBufferHeight', { get: () => lh });
      let fb = null; const vp = g.viewport.bind(g), sc = g.scissor.bind(g), bf = g.bindFramebuffer.bind(g); let lv = [0,0,lw,lh], ls = [0,0,lw,lh];
      const av = () => { const s = fb ? 1 : SS; vp(...lv.map(x => Math.round(x * s))); sc(...ls.map(x => Math.round(x * s))); };
      g.viewport = (...a) => { lv = a; av(); }; g.scissor = (...a) => { ls = a; av(); }; g.bindFramebuffer = (t, f) => { bf(t, f); if (!!f !== !!fb) { fb = f; av(); } fb = f; };
    } return g; };
  // sound log
  const AC = window.BaseAudioContext && BaseAudioContext.prototype; if (AC) { const o = AC.createBufferSource; AC.createBufferSource = function () { const s = o.call(this), st = s.start; s.start = function (...a) { if (s.buffer && !s.loop && s.buffer.duration < 12) { if (!V.bufs.has(s.buffer)) V.bufs.set(s.buffer, V.bufs.size); V.sfx.push({ t: v - V.t0, b: V.bufs.get(s.buffer), r: s.playbackRate.value, d: a[0] ? Math.max(0, a[0] - s.context.currentTime) : 0 }); } try { return st.apply(this, a); } catch (e) {} }; return s; }; }
})();
