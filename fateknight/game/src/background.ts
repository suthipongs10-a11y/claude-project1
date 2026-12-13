import type Phaser from 'phaser';

/**
 * Keep playing while the tab is in the background.
 *
 * A hidden tab gets no animation frames, so the engine's loop (and with it every fight, scene timer and tween)
 * stands still, and the page's own timers are slowed to one a second, later one a minute. A worker's timer is
 * not slowed, so while the page gets no frames a worker ticks and this module (a) steps the game without drawing and
 * (b) runs the page timers that have come due. Nothing here touches the battle rules: a scene still advances
 * its fight by at most 0.1 s per step, exactly as on a slow frame.
 */

const TICK_MS = 50;
const STEP_MS = 100;       // one engine step never covers more than this (the scenes cap at the same value)
const CATCH_UP_MS = 2000;  // after a stall, replay at most this much per tick
const STARVED_MS = 300;    // no frame for this long: the page is in the background, the worker takes over

interface Pending { fn: (...a: unknown[]) => void; args: unknown[]; due: number; every?: number }
const pending = new Map<number, Pending>();
let shimmed = false;

/** page timers also fire from the worker tick while hidden; in a visible tab they behave exactly as before */
function shimTimers() {
  if (shimmed) return;
  shimmed = true;
  const nativeTimeout = window.setTimeout.bind(window);
  const nativeInterval = window.setInterval.bind(window);
  const nativeClearTimeout = window.clearTimeout.bind(window);
  const nativeClearInterval = window.clearInterval.bind(window);
  const w = window as unknown as Record<string, unknown>;
  w.setTimeout = (fn: unknown, ms?: number, ...args: unknown[]) => {
    if (typeof fn !== 'function') return nativeTimeout(fn as TimerHandler, ms, ...args);
    const id: number = nativeTimeout(() => { if (pending.delete(id)) (fn as Pending['fn'])(...args); }, ms);
    pending.set(id, { fn: fn as Pending['fn'], args, due: performance.now() + (ms ?? 0) });
    return id;
  };
  w.setInterval = (fn: unknown, ms?: number, ...args: unknown[]) => {
    if (typeof fn !== 'function') return nativeInterval(fn as TimerHandler, ms, ...args);
    const every = Math.max(4, ms ?? 0);
    const id: number = nativeInterval(() => {
      const e = pending.get(id);
      const now = performance.now();
      if (!e || now + 4 < e.due) return; // the worker tick already ran this turn
      e.due = now + every;
      e.fn(...e.args);
    }, ms);
    pending.set(id, { fn: fn as Pending['fn'], args, due: performance.now() + every, every });
    return id;
  };
  w.clearTimeout = (id?: number) => { if (id !== undefined) pending.delete(id); nativeClearTimeout(id); };
  w.clearInterval = (id?: number) => { if (id !== undefined) pending.delete(id); nativeClearInterval(id); };
  dropNative = (id, repeating) => (repeating ? nativeClearInterval : nativeClearTimeout)(id);
}
let dropNative: (id: number, repeating: boolean) => void = () => {};

function runDueTimers(now: number) {
  for (const [id, e] of [...pending]) {
    if (now < e.due || !pending.has(id)) continue;
    if (e.every) e.due = now + e.every;
    else { pending.delete(id); dropNative(id, false); }
    try { e.fn(...e.args); } catch (err) { console.error(err); }
  }
}

function makeTicker(onTick: () => void): { start(): void; stop(): void } {
  try {
    const src = `let t=0;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),${TICK_MS})}`;
    const worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    worker.onmessage = onTick;
    return { start: () => worker.postMessage(1), stop: () => worker.postMessage(0) };
  } catch {
    // no worker: the page's own (slowed) timer still moves the game on, about once a second
    let t = 0;
    return { start: () => { t = window.setInterval(onTick, TICK_MS); }, stop: () => window.clearInterval(t) };
  }
}

export function keepRunningInBackground(game: Phaser.Game) {
  shimTimers();
  // "in the background" is judged by the frames themselves, not only by document.hidden: a covered or
  // minimised window can stay "visible" and still get one frame a second
  let lastFrame = performance.now(); // the browser's last real frame
  let last = lastFrame;              // how far the game has been stepped
  let lastTick = 0;
  let starved = 0;
  let mine = false;
  game.events.on('step', () => { if (!mine) { lastFrame = last = performance.now(); starved = 0; } });
  const tick = () => {
    const now = performance.now();
    if (now - lastTick < TICK_MS / 2) return; // ticks that piled up behind a busy page count once
    lastTick = now;
    if (now - lastFrame < STARVED_MS) return;
    if (++starved < 2) return;
    let left = Math.min(CATCH_UP_MS, now - last);
    last = now;
    const loop = game.loop;
    mine = true;
    try {
      while (left >= 1) {
        const d = Math.min(STEP_MS, left);
        left -= d;
        loop.now = now; loop.time = now - left; loop.lastTime = loop.time; loop.delta = d; loop.rawDelta = d;
        game.headlessStep(loop.time, d);
      }
    } finally { mine = false; }
    runDueTimers(performance.now());
  };
  makeTicker(tick).start();
}
