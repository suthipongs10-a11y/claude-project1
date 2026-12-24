/* คัดลอกเกมไปเป็นไฟล์เว็บของเซิร์ฟเวอร์ (server/public) แล้วเปิดสวิตช์ออนไลน์ */
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), game = join(here, '..'), out = join(here, 'public');
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const d of ['assets', 'css', 'js']) cpSync(join(game, d), join(out, d), { recursive: true });
let h = readFileSync(join(game, 'index.html'), 'utf8'); const tag = '<script src="assets/map.js"></script>';
if (!h.includes(tag)) throw new Error('ไม่พบจุดแทรกสวิตช์ออนไลน์ใน index.html');
writeFileSync(join(out, 'js/online.js'), 'window.RIVER_ONLINE = true;\n');
h = h.replace(tag, '<script src="js/online.js"></script>\n' + tag).replace('</title>', '</title>\n<meta name="description" content="แวะหมู่บ้านริมลำธารของเพื่อน ช่วยงาน ฝากกระทง และลอยของให้กัน">\n<meta property="og:title" content="เผ่าริมธาร">\n<meta property="og:description" content="แวะมาเที่ยวหมู่บ้านริมลำธาร กดเปิดได้เลย ไม่ต้องสมัคร">');
writeFileSync(join(out, 'index.html'), h);
writeFileSync(join(out, '_headers'), `/*
  Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Robots-Tag: noindex
`);
console.log('พร้อมที่', out);
