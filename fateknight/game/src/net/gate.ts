/**
 * The online-only gate: what the player sees when a server build cannot start the game on a server-owned profile.
 * Plain DOM, no game code: it runs before the game exists. Three screens:
 *  - a blocking notice (cannot connect / session invalid) whose only way forward is "ลองใหม่" (a reload) -- the game
 *    never starts on a local save;
 *  - the start choice for a device that holds a local save while its account has no online profile;
 *  - a small "ขาดการเชื่อมต่อ" strip while a running game lost the server (it recovers by itself, net/authority.ts).
 */
import './net.css';

export type BlockKind = 'offline' | 'session' | 'server';

export const GATE_TH = {
  offlineTitle: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้',
  offlineText: 'เกมนี้เล่นออนไลน์เท่านั้น ตรวจสอบอินเทอร์เน็ตของคุณแล้วลองใหม่',
  serverTitle: 'เซิร์ฟเวอร์ยังไม่พร้อม',
  serverText: 'เซิร์ฟเวอร์ตอบกลับผิดพลาด รอสักครู่แล้วลองใหม่',
  sessionTitle: 'เซสชันหมดอายุ',
  sessionText: 'เข้าสู่ระบบบัญชีนี้ไม่ได้ ลองใหม่อีกครั้ง ถ้ายังไม่ได้ให้ติดต่อทีมงาน',
  sessionReset: 'ใช้บัญชีใหม่บนเครื่องนี้',
  sessionResetAsk: 'แตะอีกครั้งเพื่อยืนยัน — บัญชีเดิมจะเข้าไม่ได้ถ้าไม่มีรหัสย้ายเครื่องหรือ Google',
  retry: 'ลองใหม่',
  connecting: 'กำลังเชื่อมต่อเซิร์ฟเวอร์…',
  chooseTitle: 'เริ่มเล่นบนออนไลน์',
  chooseText: 'บัญชีนี้ยังไม่มีเซฟออนไลน์ และเครื่องนี้มีเซฟเดิมที่เล่นแบบออฟไลน์ไว้ เซฟในเครื่องจะไม่ถูกแตะต้องไม่ว่าเลือกแบบไหน',
  chooseNew: 'เริ่มใหม่บนออนไลน์',
  chooseImport: 'ย้ายเซฟนี้ขึ้นออนไลน์',
  chooseImportNote: 'ย้ายได้ครั้งเดียว เซิร์ฟเวอร์จะตรวจเซฟก่อนรับ',
  working: 'กำลังดำเนินการ…',
  linkLost: 'ขาดการเชื่อมต่อ — กำลังลองใหม่',
  linkNow: 'ลองเดี๋ยวนี้',
} as const;

type Kid = Node | string | null | undefined | false;
function el(tag: string, attrs: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElement {
  const [t, ...cls] = tag.split('.');
  const e = document.createElement(t || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else (e as unknown as Record<string, unknown>)[k] = v;
  }
  for (const c of kids) if (c) e.append(c);
  return e;
}

let gate: HTMLElement | undefined;
let busyTimer: ReturnType<typeof setTimeout> | undefined;

function mount(box: HTMLElement, cls = ''): HTMLElement {
  gate?.remove();
  gate = el('div.net-gate' + cls, { role: 'alertdialog', 'aria-modal': 'true' }, box);
  gate.dataset.gate = '1';
  document.body.append(gate);
  return gate;
}

/** a slow boot: say what is going on after a moment (a quick one never flashes it) */
export function gateConnecting(on: boolean, delayMs = 1200) {
  clearTimeout(busyTimer);
  if (!on) { if (gate?.dataset.gate === 'busy') { gate.remove(); gate = undefined; } return; }
  busyTimer = setTimeout(() => {
    if (gate && gate.dataset.gate !== 'busy') return; // a real notice is showing
    mount(el('div.box', {}, el('h2', {}, GATE_TH.connecting)));
    gate!.dataset.gate = 'busy';
  }, delayMs);
}

/**
 * The blocking notice. `reset` (session problems only) is a second way out for a device whose token no server
 * knows: it forgets the token (never the local save) after a second tap.
 */
export function gateBlock(kind: BlockKind, opts: { retry?: () => void; reset?: () => void } = {}) {
  clearTimeout(busyTimer);
  const title = kind === 'offline' ? GATE_TH.offlineTitle : kind === 'session' ? GATE_TH.sessionTitle : GATE_TH.serverTitle;
  const text = kind === 'offline' ? GATE_TH.offlineText : kind === 'session' ? GATE_TH.sessionText : GATE_TH.serverText;
  const btns = el('div.btns', {}, el('button.primary', { onclick: () => (opts.retry ?? (() => location.reload()))() }, GATE_TH.retry));
  if (kind === 'session' && opts.reset) {
    let asked = false;
    const b = el('button', { onclick: () => {
      if (!asked) { asked = true; b.textContent = GATE_TH.sessionResetAsk; return; }
      opts.reset!();
    } }, GATE_TH.sessionReset);
    btns.append(b);
  }
  mount(el('div.box', {}, el('h2', {}, title), el('p', {}, text), btns));
  gate!.dataset.gate = 'block:' + kind;
}

export interface ChoiceOpts {
  canImport: boolean;
  /** each returns a Thai error message, or undefined when it worked (the caller then starts the game) */
  onNew: () => Promise<string | undefined>;
  onImport: () => Promise<string | undefined>;
}

/** the start choice (a local save on this device, an account with no online profile). Resolves never: the caller moves on via the callbacks. */
export function gateChoose(o: ChoiceOpts) {
  clearTimeout(busyTimer);
  const msg = el('p.err', { hidden: true });
  const btns: HTMLButtonElement[] = [];
  const run = (fn: () => Promise<string | undefined>) => async () => {
    for (const b of btns) b.disabled = true;
    msg.hidden = true;
    const err = await fn().catch(() => GATE_TH.offlineTitle);
    if (err) { msg.textContent = err; msg.hidden = false; for (const b of btns) b.disabled = false; }
  };
  const bNew = el('button.primary', { onclick: run(o.onNew) }, GATE_TH.chooseNew) as HTMLButtonElement;
  btns.push(bNew);
  const kids: Kid[] = [bNew];
  if (o.canImport) {
    const bImp = el('button', { onclick: run(o.onImport) }, GATE_TH.chooseImport) as HTMLButtonElement;
    btns.push(bImp);
    kids.push(bImp, el('p.sub', {}, GATE_TH.chooseImportNote));
  }
  mount(el('div.box', {}, el('h2', {}, GATE_TH.chooseTitle), el('p', {}, GATE_TH.chooseText), msg, el('div.btns', {}, ...kids)));
  gate!.dataset.gate = 'choose';
}

/** remove whatever gate screen is showing (the game is about to start) */
export function gateClose() {
  clearTimeout(busyTimer);
  gate?.remove();
  gate = undefined;
}

let strip: HTMLElement | undefined;
let stripRetry: (() => void) | undefined;
/** the "ขาดการเชื่อมต่อ" strip of a running game; `retry` asks for an immediate resync */
export function linkStrip(lost: boolean, retry?: () => void) {
  stripRetry = retry;
  if (!lost) { if (strip) strip.hidden = true; return; }
  if (!strip) {
    strip = el('div.net-link', { role: 'status' }, el('span', {}, GATE_TH.linkLost), el('button', { onclick: () => stripRetry?.() }, GATE_TH.linkNow));
    document.body.append(strip);
  }
  strip.hidden = false;
}
