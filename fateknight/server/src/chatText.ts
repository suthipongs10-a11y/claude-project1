/**
 * World chat text (src/social.ts): what a player typed, made safe to store and show. Pure functions.
 *
 *  - plain text only: Unicode NFC; control characters (C0, C1), bidi overrides / isolates, zero-width and other
 *    invisible format characters removed; tabs / newlines become spaces; runs of spaces squeezed; HTML-like tags
 *    `<...>` removed (the client renders chat with textContent, so markup is inert anyway; this keeps it readable)
 *  - links are replaced with "[ลิงก์]" (no phishing through the chat)
 *  - at most CHAT.maxLen characters (code points) after cleaning; empty after cleaning = refused
 *  - rude words masked with ＊ (src/chatWords.ts)
 */
import { BAD_EN, BAD_TH, SAFE_TH } from './chatWords.js';

export const CHAT_MAX_LEN = 200;

// C0/C1 controls, bidi embeddings/overrides/isolates, zero-width & word joiners, BOM, interlinear annotation,
// soft hyphen, Mongolian vowel separator, tag characters, variation selectors' supplement left alone (emoji need them)
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00ad\u061c\u115f\u1160\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufeff\ufff9-\ufffb]|\uDB40[\uDC00-\uDC7F]/g;
const SPACES = /[\t\n\r\u000B\u000C\u0085\u2028\u2029\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]+/g;
const TAG = /<\/?[a-zA-Z!][^<>]{0,200}>/g;
const LINK = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]{2,}\.(?:com|net|org|io|gg|me|co|xyz|ru|cn|th|ly|app|link|site|top|shop)(?:\/\S*)?\b/gi;

export interface Cleaned { ok: boolean; text: string; why?: string }

export function cleanText(raw: unknown, maxLen = CHAT_MAX_LEN): Cleaned {
  if (typeof raw !== 'string') return { ok: false, text: '', why: 'ข้อความไม่ถูกต้อง' };
  if (raw.length > maxLen * 8) return { ok: false, text: '', why: `ข้อความยาวเกิน ${maxLen} ตัวอักษร` };
  let t = raw.normalize('NFC').replace(INVISIBLE, '').replace(SPACES, ' ').replace(TAG, '').replace(LINK, '[ลิงก์]');
  // Thai combining marks piled up (zalgo-like) are trimmed to two per base character
  t = t.replace(/([\u0e31\u0e34-\u0e3a\u0e47-\u0e4e\u0300-\u036f]{3,})/g, m => m.slice(0, 2));
  t = t.replace(/ {2,}/g, ' ').trim();
  if (!t) return { ok: false, text: '', why: 'พิมพ์ข้อความก่อนส่ง' };
  if ([...t].length > maxLen) return { ok: false, text: '', why: `ข้อความยาวเกิน ${maxLen} ตัวอักษร` };
  return { ok: true, text: maskWords(t) };
}

const FOLD: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };
const fold = (w: string) => w.toLowerCase().replace(/[013457@$!]/g, c => FOLD[c]).replace(/(.)\1+/g, '$1');
const EN = new Set(BAD_EN.map(fold));
const enBad = (w: string) => {
  const f = fold(w);
  if (EN.has(f)) return true;
  for (const suf of ['s', 'es', 'ed', 'ing', 'er']) if (f.endsWith(suf) && EN.has(f.slice(0, -suf.length))) return true;
  return false;
};
const star = (s: string) => '＊'.repeat([...s].length);

/** mask rude words (Thai anywhere inside the text except inside SAFE_TH words; English as whole words) */
export function maskWords(text: string): string {
  // protect the safe words with placeholders first
  const kept: string[] = [];
  let t = text;
  for (const w of SAFE_TH) t = t.split(w).join(`\u0001${kept.push(w) - 1}\u0002`);
  for (const w of [...BAD_TH].sort((a, b) => b.length - a.length)) t = t.split(w).join(star(w));
  t = t.replace(/\u0001(\d+)\u0002/g, (_, i) => kept[Number(i)]);
  return t.replace(/[A-Za-z0-9@$!]{2,}/g, w => (enBad(w) ? star(w) : w));
}
