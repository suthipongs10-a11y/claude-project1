/* สร้าง world.html (หน้าทดลอง: เซฟแยกจากเกมจริง และเริ่มจากหมู่บ้านตัวอย่างได้) จาก index.html: node tools/world-page.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url), h = readFileSync(new URL('index.html', root), 'utf8'), rep = (t, a, b) => { if (t.split(a).length !== 2) throw new Error('หาจุดแทรกไม่เจอหรือซ้ำ: ' + a); return t.replace(a, () => b); };
let t = h.replace(/<title>.*?<\/title>/, '<title>เผ่าริมธาร แผนที่เปิด</title>').replace(/<meta name="claude:search".*?>/, '<meta name="claude:search" content="หน้าทดลองของเกมเผ่าริมธาร หมู่บ้านต่อกับป่าเป็นแผนที่ผืนเดียว พาชาวบ้านสามคนปูทางข้ามเหว อ้อมภูเขา เจอโจรกับเสือ แล้วออกไปลุ่มน้ำที่แปดหมู่บ้านใช้ร่วมกัน ช่วยเพื่อนบ้านจำลองซ่อมตลาด ปูถนนเกวียน และสร้างสะพานใหญ่ ภาพพิกเซลมุมเฉียง 2.5D แนวเกมสร้างหมู่บ้าน">');
t = rep(t, '<script src="world/rules.js"></script>', '<script src="world/rules.js"></script>\n<script src="world/sample.js"></script>'); t = rep(t, '<script src="world/basin/basin.js"></script>', '<script src="world/basin/basin.js"></script>\n<script src="world/basin/sim.js"></script>');
t = rep(t, '<script src="js/main.js"></script>', '<script src="js/main.js"></script>\n<script src="world/start.js"></script>');
writeFileSync(new URL('world.html', root), t); console.log('world.html', t.length);
