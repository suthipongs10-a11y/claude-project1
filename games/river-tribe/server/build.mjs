/* รวมไฟล์เกมทั้งหมดเป็นก้อนเดียว (pack/files.bin กับสารบัญ pack/index.json) ให้ worker.mjs ส่งเอง
   ไฟล์อยู่ใต้ /r/<เลขรุ่น>/ เบราว์เซอร์จึงจำไว้ได้ถาวร และเปลี่ยนรุ่นเองเมื่อไฟล์ใดไฟล์หนึ่งเปลี่ยน */
import { rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), game = join(here, '..'), out = join(here, 'pack');
const TYPE = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp' };
const basin = process.env.RIVER_BASIN !== 'off';      // RIVER_BASIN=off node build.mjs = รุ่นที่ยังปิดลุ่มน้ำ (อ่านเซฟที่มีลุ่มน้ำได้ ใช้เป็นรุ่นถอยกลับ)
const lake = process.env.RIVER_LAKE !== 'off';        // RIVER_LAKE=off แบบเดียวกันกับทะเลสาบและท่าเรือ
const files = [['js/online.js', Buffer.from(`window.RIVER_ONLINE = true;\nwindow.RIVER_BASIN = ${basin};\nwindow.RIVER_LAKE = ${lake};\n`)]];
const SKIP = ['assets/ground.webp', 'assets/watermask.webp', 'world/sample.js', 'world/start.js', 'world/basin/sim.js'];      // ผืนดินเดิมถูกแทนด้วย world/art/g*.webp  ที่เหลือเป็นของหน้าทดลอง
const walk = d => { for (const e of readdirSync(join(game, d), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const p = d + '/' + e.name; if (SKIP.includes(p)) continue; if (e.isDirectory()) walk(p); else if (TYPE[extname(p)]) files.push([p, readFileSync(join(game, p))]); else throw new Error('ไม่รู้จักชนิดไฟล์ ' + p); } };
['assets', 'css', 'js', 'world'].forEach(walk);
const page = readFileSync(join(game, 'index.html'), 'utf8'), tag = '<script src="assets/map.js"></script>'; if (!page.includes(tag)) throw new Error('ไม่พบจุดแทรกสวิตช์ออนไลน์ใน index.html');
const h = createHash('sha256'); for (const [p, b] of files) h.update(p).update(b); const rev = h.update(page).digest('hex').slice(0, 12);
const html = page.replace(tag, '<script src="js/online.js"></script>\n' + tag).replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<base href="/r/${rev}/">`)
  .replace('</title>', '</title>\n<meta name="description" content="แวะหมู่บ้านริมลำธารของเพื่อน ช่วยงาน ฝากกระทง และลอยของให้กัน">\n<meta property="og:title" content="เผ่าริมธาร">\n<meta property="og:description" content="แวะมาเที่ยวหมู่บ้านริมลำธาร กดเปิดได้เลย ไม่ต้องสมัคร">');
let at = 0; const list = {}; for (const [p, b] of files) { list[p] = [at, b.length, TYPE[extname(p)]]; at += b.length; }
const bin = Buffer.concat(files.map(f => f[1])); rmSync(out, { recursive: true, force: true }); mkdirSync(out);
writeFileSync(join(out, 'files.bin'), bin); writeFileSync(join(out, 'index.json'), JSON.stringify({ rev, html, list, basin, lake }));
console.log(`รุ่น ${rev}  ${files.length} ไฟล์  ${(bin.length / 1048576).toFixed(2)} MB  ลุ่มน้ำ${basin ? 'เปิด' : 'ปิด'}  ทะเลสาบ${lake ? 'เปิด' : 'ปิด'}`); if (bin.length > 20 * 1048576) throw new Error('ไฟล์เกมใหญ่เกิน 20 MB (Worker รับโค้ดก่อนบีบได้ 64 MB แต่อยู่ในหน่วยความจำ 128 MB) ลดขนาดภาพก่อน');
