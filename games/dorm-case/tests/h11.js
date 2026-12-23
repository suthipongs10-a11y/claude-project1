// ตัวช่วยของชุดทดสอบซีซั่น 2 (s11 และ s12): เปิดหน้า เดินผ่านฉาก ไลน์ และกลางคืน · อาร์กิวเมนต์ที่สามคือรหัสตอน ค่าเริ่มต้น s11
const {INPAGE}=require('./lib');const {chromium}=require('playwright');
module.exports=async(q,w=420,ep='s11')=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:w,height:800}});await p.addInitScript(INPAGE);const errs=[];p.on('pageerror',e=>errs.push(e.stack.slice(0,500)));
 await p.goto('file://'+__dirname+'/../index.html'+(q||''));
 const boot=async()=>{await p.evaluate(ep=>{localStorage.clear();localStorage.setItem('dormcase_cur',ep)},ep);await p.reload();await p.evaluate(()=>{document.querySelector('[data-a=restart]')?.click();document.querySelector('[data-a=start]')?.click()})};
 const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__game.S)));
 const click=async sel=>{const r=await p.evaluate(sel=>{const e=document.querySelector(sel);if(!e||e.disabled)return e?'disabled':'missing';e.click();return ''},sel);if(r){const s=await S();throw new Error(sel+' '+r+' d'+s.day+' s'+s.slot+' '+s.phase+' '+s.node)}};
 const log=[];
 // เดินผ่านฉาก ไลน์ กลางคืน จนกลับมาเล่นได้
 const adv=async(picks={},stopDay)=>{for(let i=0;i<60;i++){const s=await S();
   if(s.phase==='node'){const i2=picks[s.node]??0;log.push(s.node+':'+i2);const ok=await p.evaluate(i=>{let b=document.querySelector(`[data-a=pick][data-i="${i}"]`);if(!b||b.disabled)b=document.querySelector('[data-a=pick]:not([disabled])');if(!b)return 0;b.click();return 1},i2);if(!ok)throw new Error('no pick '+s.node)}
   else if(s.phase==='chat'){await p.evaluate(()=>__chat('mediate'))}
   else if(s.phase==='dusk')await click('[data-a=dusk]');
   else if(s.phase==='sleep')await click('[data-a=sleep]');
   else if(s.phase==='mg'){throw new Error('mg')}
   else return s}
   throw new Error('adv loop '+(await S()).phase)};
 const seat=async(n,w,c)=>{await click(`#sheet [data-k=seat][data-n="${n}"]`);await click(`#sheet [data-k=who][data-v=${w}]`);await click(`#sheet [data-k=ev][data-v=${c}]`);await click('#sheet [data-k=put]')};
 return {seat,b,p,boot,S,click,adv,log,errs}};
