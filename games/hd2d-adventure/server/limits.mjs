// How much one stranger may do: two small counters that everything else in this folder uses, and how addresses are told apart.
import net from 'node:net';

/** fills up at `rate` a second to at most `burst`. take(n) always takes and answers how many ms one has to wait until the debt is paid (0 = none) */
export class Bucket {
  constructor(rate, burst) { this.rate = rate; this.burst = this.level = burst; this.t = performance.now(); }
  fill() { const now = performance.now(); this.level = Math.min(this.burst, this.level + (now - this.t) / 1000 * this.rate); this.t = now; return this.level; }
  take(n = 1) { this.level = this.fill() - n; return this.level >= 0 ? 0 : -this.level / this.rate * 1000; }
  /** takes only if there is enough */
  may(n = 1) { if (this.fill() < n) return false; this.level -= n; return true; }
}

/** counts by name ('login from here', ...): at most `max` within `ms`, leaking away evenly. Kept in memory: a restart forgives */
export class Tally {
  constructor(most = 50000) { this.map = new Map(); this.most = most; }
  /** counts one more. 0 = fine, else the seconds to wait (and then it is not counted) */
  hit(key, max, ms) { const now = performance.now(), e = this.map.get(key), n = e ? Math.max(0, e.n - (now - e.t) * max / ms) : 0; if (n + 1 > max + 1e-9) return Math.max(1, Math.ceil((n + 1 - max) * ms / max / 1000)); this.map.delete(key); this.map.set(key, { n: n + 1, t: now, max, ms }); if (this.map.size > this.most) this.sweep(); return 0; }
  /** it was all right after all: take one back */
  back(key) { const e = this.map.get(key); if (e) e.n = Math.max(0, e.n - 1); }
  sweep() { const now = performance.now(); for (const [k, e] of this.map) if (e.n - (now - e.t) * e.max / e.ms <= 0) this.map.delete(k); /* still too many: the oldest go */ for (const k of this.map.keys()) { if (this.map.size <= this.most * 0.9) break; this.map.delete(k); } }
}

export const plain = a => String(a || '').replace(/^::ffff:(?=\d+\.)/i, '').replace(/%.*$/, '');
const LOOP = /^(127\.|::1$)/, HOME = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd][0-9a-f]{2}:)/i;
/** who is asking. A proxy in front of us is believed, and only its own word: the last entry of X-Forwarded-For; whatever stands before that came from the
 *  visitor. proxy: 'loopback' = one on this machine, 'private' = also one in a private network (docker), 'none' */
export function address(req, proxy) { const a = plain(req.socket.remoteAddress); if (proxy !== 'none' && (proxy === 'private' ? HOME : LOOP).test(a)) { const x = plain(String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()); if (net.isIP(x)) return x; } return a; }
/** one household = one IPv4 address or one IPv6 /64 network */
export function house(ip) { if (net.isIP(ip) !== 6) return ip; const [a, b] = ip.toLowerCase().split('::'), L = a ? a.split(':') : [], R = b ? b.split(':') : []; while (b !== undefined && L.length + R.length < 8) L.push('0'); return [...L, ...R].slice(0, 4).map(s => parseInt(s, 16).toString(16)).join(':') + '::/64'; }
/** a machine of our own: a proxy that does not say who asks. Then everybody looks like one, and limits for one would hit all */
export const local = ip => LOOP.test(ip);
