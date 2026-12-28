// The clock of a page that nobody looks at. A browser stops drawing a hidden page and lets its timers sleep for a second, later for a whole minute;
// a worker goes on counting. It says so in short steps, and whatever has to keep its time is rung from there.
const due = new Set(), run = fn => { try { fn(); } catch (e) { console.error(e); } };
const ring = q => { if (!due.delete(q)) return; clearTimeout(q.id); run(q.fn); };
/** setTimeout that also comes in time on a hidden page. drop() takes it back; undefined and 0 are fine there */
export const later = (fn, ms = 0) => { const q = { fn, at: performance.now() + ms, id: 0 }; q.id = setTimeout(() => ring(q), ms); due.add(q); return q; };
export const drop = q => { if (!q) return; if (q.end) { q.off = true; drop(q.end); } due.delete(q); clearTimeout(q.id); };
/** setInterval of the same kind; drop() ends it */
export const every = (fn, ms) => { const q = { id: 0, off: false, end: null }, go = () => { q.end = later(() => { if (q.off) return; go(); fn(); }, ms); }; go(); return q; };
export const nap = (ms = 0) => new Promise(r => later(r, ms));
/** rings whatever is due; what is set meanwhile waits for the next time */
export const chime = (now = performance.now()) => { for (const q of [...due]) if (q.at <= now) ring(q); };

const COUNT = 'let t=0;onmessage=e=>{clearInterval(t);t=e.data?setInterval(()=>postMessage(0),e.data):0}';
/** calls fn every ms milliseconds, from a worker if the page may have one */
export class Pulse {
  constructor(fn) {
    this.fn = fn; this.ms = 0; this.t = 0; this.w = null; try { const u = URL.createObjectURL(new Blob([COUNT], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = () => { URL.revokeObjectURL(u); fn(); }; w.onerror = e => { e.preventDefault?.(); this.w = null; const ms = this.ms; this.ms = 0; this.rate(ms); }; this.w = w; } catch { /* then the timers of the page, as well as they can */ } }
  rate(ms) { if (ms === this.ms) return; this.ms = ms; if (this.w) return this.w.postMessage(ms); clearInterval(this.t); this.t = ms ? setInterval(this.fn, ms) : 0; }
}
