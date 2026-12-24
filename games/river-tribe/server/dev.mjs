/* ตั้งค่าสำหรับทดสอบในเครื่อง: เหมือนของจริงทุกอย่าง ยกเว้นขยายเพดานการเรียก เพื่อให้รันชุดทดสอบหลายชุดพร้อมกันได้ */
import fs from 'node:fs';
const p = new URL('./', import.meta.url), s = fs.readFileSync(new URL('wrangler.jsonc', p), 'utf8');
fs.writeFileSync(new URL('wrangler.dev.jsonc', p), s.replace(/"limit": \d+/g, '"limit": 5000'));
