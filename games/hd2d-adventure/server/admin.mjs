// What the owner of the server can do for the players, from the command line: the command `phasai` stops the game for the changes and calls this.
//   DATA=/var/lib/phasai node admin.mjs list | pass <name> | saves <name> [version to go back to] | somsee [new | off]
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { Accounts, idOf, name } from './accounts.mjs';
import { Tally } from './limits.mjs';
import { newKey } from './somsee.mjs';
import { postIn, putPost, rescue } from '../src/cast.js';

const [cmd, who, rev] = process.argv.slice(2), dir = process.env.DATA || './data', A = new Accounts({ dir, tally: new Tally(), log() { } }), when = t => t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '-', die = s => { console.error(s); process.exit(1); };
/** one line about a save: what one needs to recognise it */
const about = s => { const m = s?.me, t = m?.t; const more = s?.cast?.L ? Object.values(s.cast.L).map(q => `${q.t?.name || 'ไม่มีชื่อ'} เลเวล ${q.l?.[0] ?? '?'}`) : []; return (m ? `${t?.name || 'ไม่มีชื่อ'} เลเวล ${m.l?.[0] ?? '?'} เงิน ${t?.gold ?? '?'}` : 'ยังไม่มีตัวละคร') + (more.length ? ` และ ${more.join(', ')}` : ''); };
const find = async () => { if (!name(who)) die('ชื่อบัญชีไม่ถูกต้อง'); const id = idOf(who), q = await A.read(id); if (!q) die(`ไม่มีบัญชีชื่อ ${who}`); return [id, q]; };
if (cmd === 'list') { const L = []; for (const f of await fs.readdir(path.join(dir, 'accounts')).catch(() => [])) if (/^[0-9a-f]{40}\.json$/.test(f)) try { L.push(await A.read(f.slice(0, 40))); } catch { console.log(`ไฟล์เสีย ${f}`); } L.sort((a, b) => (b.seen || 0) - (a.seen || 0)); const G = L.filter(q => q.guest).length; for (const q of L) if (!q.guest) console.log(`${q.name}\t${about(q.saves)}\tเข้าล่าสุด ${when(q.seen)}`); console.log(`รวม ${L.length - G} บัญชี และคนที่เล่นโดยยังไม่สมัครอีก ${G} คน`); }
else if (cmd === 'pass') { const [id, q] = await find(), p = Array.from(crypto.randomBytes(10), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); q.pw = await A.seal(p); q.keys = []; await A.write(id, q); console.log(`รหัสผ่านใหม่ของ ${q.name} คือ  ${p}\nให้เจ้าตัวเข้าเกมแล้วเปลี่ยนเป็นรหัสของตัวเอง ทุกเครื่องที่เคยเข้าไว้ต้องเข้าใหม่`); }
else if (cmd === 'saves') { const [id, q] = await find(); if (rev === undefined) { console.log(`เซฟของ ${q.name}\n  ตอนนี้  ${when(q.at)}\t${about(q.saves)}`); for (const o of q.old || []) console.log(`  ${o.rev}\t${when(o.at)}\t${about(o.saves)}`); if (q.old?.length) console.log(`กู้เซฟเก่าด้วย  phasai saves ${q.name} <เลขหน้าบรรทัด>`); } else { const o = (q.old || []).find(o => String(o.rev) === rev); if (!o) die(`ไม่มีเซฟเลข ${rev}`); /* whoever was made since then stays */ const no = rescue(o.saves, q.saves); if (no.length) die(`กู้ไม่ได้ เซฟเลข ${rev} ไม่มีช่องว่างพอสำหรับตัวละครที่สร้างทีหลัง คือ ${no.map(p => p.t.name).join(', ')} ให้เจ้าของบัญชีลบตัวที่ไม่ใช้ก่อน`); A.keep(q); /* what he has had of the owner's letters, codes and diamonds is no part of the past: else it would come twice, or what he paid for would be gone */ const post = postIn(q.saves); q.saves = o.saves; putPost(q.saves, post); q.rev++; q.at = Date.now(); q.sid = null; q.n = 0; await A.write(id, q); console.log(`กู้เซฟเลข ${rev} ให้ ${q.name} แล้ว: ${about(q.saves)}\nให้เจ้าตัวโหลดหน้าเกมใหม่แล้วกดเล่นต่อ ของที่ขายหรือแลกให้คนอื่นไปหลังเซฟนี้จะกลับมาด้วย`); } }
/* the key to the page of the owner. The running server looks at the file each time: nothing has to be started anew */
else if (cmd === 'somsee') { const f = path.join(dir, 'somsee-key.json'); if (who === 'off') { await fs.rm(f, { force: true }); console.log('ปิดหน้า somsee.html แล้ว ทุกเครื่องที่เข้าไว้ใช้ไม่ได้ทันที'); } else if (who === 'new') console.log(await newKey(A, dir)); else console.log(await fs.stat(f).then(s => `มีกุญแจแล้ว สร้างเมื่อ ${when(s.mtimeMs)}`, () => 'ยังไม่มีกุญแจ')); }
else die('list | pass <name> | saves <name> [version]');
