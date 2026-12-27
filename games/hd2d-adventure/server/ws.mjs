// WebSocket by hand (RFC 6455) on a socket that node:http has handed over. Knows nothing of the game: it turns bytes into texts, keeps the line alive,
// slows down whoever sends too much, and gives up on whoever does not read.
import crypto from 'node:crypto';
import { Bucket } from './limits.mjs';

const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const codeOk = c => (c >= 1000 && c <= 1003) || (c >= 1007 && c <= 1014) || (c >= 3000 && c <= 4999);

/** one whole frame, unmasked as a server sends it: built once, sent to many */
export function frame(data, op = 1) { const p = typeof data === 'string' ? Buffer.from(data) : data, n = p.length, h = n < 126 ? 2 : n < 65536 ? 4 : 10, b = Buffer.allocUnsafe(h + n); b[0] = 0x80 | op; if (h === 2) b[1] = n; else if (h === 4) { b[1] = 126; b.writeUInt16BE(n, 2); } else { b[1] = 127; b.writeUInt32BE(0, 2); b.writeUInt32BE(n, 6); } p.copy(b, h); return b; }

/** says no to an upgrade in plain HTTP */
export function refuse(socket, code, text, more = '') { if (socket.destroyed) return; socket.end(`HTTP/1.1 ${code} ${text}\r\nConnection: close\r\nContent-Type: text/plain\r\nContent-Length: ${text.length}\r\n${more}\r\n${text}`); setTimeout(() => socket.destroy(), 500).unref(); }

/** the handshake. true = the socket now speaks WebSocket */
export function greet(req, socket) {
  const h = req.headers, key = h['sec-websocket-key']; if (req.method !== 'GET' || req.httpVersion !== '1.1' || String(h.upgrade).toLowerCase() !== 'websocket' || !/(^|,)\s*upgrade\s*(,|$)/i.test(h.connection || '')) { refuse(socket, 400, 'Bad Request'); return false; }
  if (h['sec-websocket-version'] !== '13') { refuse(socket, 426, 'Upgrade Required', 'Sec-WebSocket-Version: 13\r\n'); return false; } if (!/^[A-Za-z0-9+/]{21}[AQgw]==$/.test(key || '')) { refuse(socket, 400, 'Bad Request'); return false; }
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); return true; }

export class Wire {
  /** o: { max: longest message, heap: most bytes that may wait for a slow reader, rate, burst: how much work a second it may cause (1 = a small message),
   *  patience: ms of being slowed down until it is closed, text(string) -> extra cost, end(code or 0, kicked), drain() } */
  constructor(socket, head, o) {
    Object.assign(this, { socket, o, shut: false, kicked: false, code: 0, over: false, heard: Date.now(), said: Date.now() /* the last whole message; heard: any sign of life, the answers of the browser to our pings too */, purse: new Bucket(o.rate, o.burst), gap: 0, gapT: 0, slow: 0, slowT: 0, stops: 0, held: null, h: Buffer.alloc(14), hn: 0, body: null, bn: 0, op: 0, fin: false, parts: null, size: 0, kind: 0 });
    socket.setTimeout(0); socket.setNoDelay(true); socket.setKeepAlive(true, 60000);
    socket.on('error', () => { }); socket.on('close', () => this.finish()); /* http sockets stay half open: a line that ended without a word is dead */ socket.on('end', () => socket.destroy()); socket.on('drain', () => { if (!this.shut) o.drain?.(); });
    socket.on('data', b => this.feed(b)); if (head?.length) this.feed(head); }

  // ---- reading
  feed(b) { if (this.shut) return; this.heard = Date.now(); this.charge(0.04); /* a message drop by drop is work, too */ this.held = this.held ? Buffer.concat([this.held, b]) : b; if (!this.stops) this.eat(); }
  eat() { const b = this.held; let i = 0; this.held = null; while (b && i < b.length && !this.shut) { if (this.stops) { this.held = i ? b.subarray(i) : b; return; } i = this.bite(b, i); } }
  /** takes what belongs to the frame that is being read. The place for the body is made once and filled in place, so tiny packets cost nothing extra */
  bite(b, i) {
    if (!this.body) { const h = this.h; let want = this.want(); while (i < b.length && this.hn < want) { h[this.hn++] = b[i++]; if (this.hn === 2 && !this.look()) return b.length; want = this.want(); } if (this.hn < want) return i;
      const l = h[1] & 127, n = l < 126 ? l : l === 126 ? h.readUInt16BE(2) : h.readUInt32BE(2) ? Infinity : h.readUInt32BE(6); if (n + (this.op < 8 ? this.size : 0) > this.o.max) { this.close(1009, 'too big'); return b.length; } this.body = Buffer.allocUnsafe(n); this.bn = 0; }
    const p = this.body, n = Math.min(p.length - this.bn, b.length - i), m = this.hn - 4, h = this.h; for (let k = 0; k < n; k++) p[this.bn + k] = b[i + k] ^ h[m + (this.bn + k & 3)]; this.bn += n; i += n; if (this.bn === p.length) { this.body = null; this.hn = 0; this.whole(p); } return i; }
  want() { if (this.hn < 2) return 2; const l = this.h[1] & 127; return 6 + (l === 126 ? 2 : l === 127 ? 8 : 0); }
  /** the first two bytes tell most of what can be wrong */
  look() { const [a, b] = this.h, op = this.op = a & 15; this.fin = a > 127; const bad = a & 0x70 ? 'reserved bits' : !(b & 128) ? 'not masked' : op > 10 || (op > 2 && op < 8) ? 'opcode' : op >= 8 && (!this.fin || (b & 127) > 125) ? 'control frame' : op === 0 && !this.kind ? 'nothing to go on with' : op > 0 && op < 8 && this.kind ? 'a new message inside another' : ''; if (bad) { this.close(1002, bad); return false; } if (op === 2) { this.close(1003, 'text only'); return false; } return true; }
  whole(p) {
    if (this.op === 8) return this.bye(p); let cost = 0.5 + p.length / 1024; if (this.op === 9) this.send(frame(p, 10));
    else if (this.op < 8) { if (this.op) this.kind = this.op; this.size += p.length; if (!this.fin || this.parts) { this.parts ||= []; if (p.length) this.parts.push(p); /* thousands of little pieces: put together now and then */ if (this.parts.length > 64) this.parts = [Buffer.concat(this.parts)]; }
      if (this.fin) { const t = Date.now(); const n = t - this.said; if (n > 500 && !(t - this.gapT < 2500 && n < this.gap)) { this.gap = n; this.gapT = t; /* it was silent for so long until now (wild.mjs: pay) */ } this.said = t; const q = this.parts ? Buffer.concat(this.parts) : p; this.parts = null; this.kind = this.size = 0; let s; try { s = utf8.decode(q); } catch { return this.close(1007, 'not utf-8'); } try { cost += this.o.text(s) || 0; } catch (e) { this.o.fail?.(e); return this.close(1011, 'sorry'); } } }
    this.charge(cost); }
  bye(p) { let code = 1005; if (p.length) { code = p.length > 1 ? p.readUInt16BE(0) : 0; let ok = codeOk(code); try { utf8.decode(p.subarray(2)); } catch { ok = false; } if (!ok) return this.close(1002, 'close code'); } this.code = code; this.finalize(code === 1005 ? Buffer.alloc(0) : p.subarray(0, 2)); }

  // ---- too much, too fast
  /** nothing is thrown away: it is read later. Who owes more and more is sent away */
  charge(n) { const wait = this.purse.take(n); if (!wait || this.shut) return; if (this.timer) return void (this.until = performance.now() + wait); const now = performance.now(); this.slow = Math.max(0, this.slow - (now - this.slowT) / 4) + wait; this.slowT = now; if (this.slow > this.o.patience) return this.close(1008, 'too much'); this.stop(); this.until = now + wait; const go = () => { const left = this.until - performance.now(); if (left > 1) { this.timer = setTimeout(go, left); return; } this.timer = 0; this.go(); }; this.timer = setTimeout(go, wait); }
  /** do not read on for now; go() as often as stop() */
  stop() { if (!this.stops++) this.socket.pause(); }
  go() { if (--this.stops || this.shut) return; this.heard = Date.now(); if (this.held) this.eat(); if (!this.stops && !this.shut) this.socket.resume(); }

  // ---- writing
  /** bytes that wait because the other side does not take them */
  get waiting() { return this.socket.writableLength; }
  send(b) { if (this.shut || this.socket.destroyed) return false; if (this.waiting > this.o.heap) { this.socket.destroy(); return false; } this.socket.write(b); return true; }
  ping() { this.send(frame('', 9)); }
  /** we end it. kicked: not to be waited for */
  close(code, why = '') { if (this.shut) return; this.kicked = true; const p = Buffer.alloc(2 + Buffer.byteLength(why)); p.writeUInt16BE(code, 0); p.write(why, 2); this.why = `${code} ${why}`; this.finalize(p); }
  finalize(p) { if (this.shut) return; this.shut = true; clearTimeout(this.timer); this.timer = 0; this.held = this.body = this.parts = null; const s = this.socket; if (!s.destroyed) { s.end(frame(p, 8)); /* read to the end, or the last word is lost with the line */ s.resume(); setTimeout(() => s.destroy(), 2000).unref(); } this.finish(); }
  finish() { if (this.over) return; this.over = true; this.shut = true; clearTimeout(this.timer); this.timer = 0; this.o.end(this.code, this.kicked); }
}
