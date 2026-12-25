// node tests/rewind.js [s1,s17]  ย้อนกลับไปกลางคดี: เก็บต้นวันสองจุด จบแล้วมีปุ่ม กลับไปแล้วสถานะตรงกับวันนั้น เล่นต่อได้ รอบใหม่ไม่เห็นของรอบเก่า ตอนจบดีที่สุดไม่มีปุ่ม เซฟหลักไม่หาย ไม่ล้นจอ 320/420
// SHOTS=<โฟลเดอร์> เก็บภาพ
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),{INPAGE}=require('./lib'),SH=process.env.SHOTS||'';
const EPS=(process.argv[2]||fs.readdirSync(R).map(f=>(f.match(/^case(\d+)\.js$/)||[])[1]).filter(Boolean).sort((a,b)=>a-b).map(n=>'s'+n).join()).split(',');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
(async()=>{const b=await chromium.launch();
const one=async id=>{const c=await b.newContext({viewport:{width:360,height:740}}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(INPAGE);
  await p.goto('file://'+path.join(R,'index.html')+'?norand=1&nomg=1&nostat=1&ep='+id);await p.waitForFunction(id=>window.CASE&&CASE.id===id&&CASE.C&&window.__game.S,id);
  const go=async m=>p.evaluate(m=>{const G=()=>__game.S;let marks={},t=0;const q=s=>[...document.querySelectorAll(s)].filter(b=>!b.disabled);const sum=()=>JSON.stringify([G().day,G().hr,G().slot,G().money,G().trust,G().heat,G().cond,G().clues.slice().sort(),G().flags,G().rs]);
    // เดินผ่านวันด้วยการทำอย่างแรกที่ทำได้ ค่าพื้นเติมให้ทุกก้าว เพื่อไม่จบก่อนถึงวันเป้าหมาย
    const D=[CASE.days-3,CASE.days-2].filter(d=>d>1);
    while(t++<900&&G().phase!=='end'&&G().day<=D[D.length-1]){const S=G();S.trust=Math.max(S.trust,60);S.cond=Math.max(S.cond,60);S.heat=Math.min(S.heat,20);
      if(S.phase==='chat'){__chat('mediate');continue}
      const b=q('[data-a=start]')[0]||(m&1?q('#main [data-a=pick]').pop():q('#main [data-a=pick]')[0])||q('#main [data-a=dusk],#main [data-a=sleep],#main [data-a=chatdone]')[0];if(b){b.click();}
      else if(q('#sheet [data-a=close]').length)q('#sheet [data-a=close]')[0].click();
      else if(S.phase==='play'&&m>1&&!CASE.clock){S.phase='sleep';S.node=null;__game.render()}
      else if(S.phase==='play'){document.querySelector('[data-tab=dorm]').click();const a=q('#main [data-a=ins]')[0]||q('#main [data-a=act]')[0]||q('#main [data-a=wait],#main [data-a=rest]')[0];if(a)a.click();else{const e=q('#main button').filter(x=>!/tab|sheet|menu/.test(x.dataset.a||''));if(e[0])e[0].click()}}
      else if(S.phase==='mg'){__mg.skip()}
      else break;
      const r=JSON.parse(localStorage.getItem(CASE.save+'_rw')||'null');if(r&&r.sd===G().seed)for(const d of Object.keys(r.s))if(!marks[d]){const x=r.s[d];marks[d]=JSON.stringify([x.day,x.hr,x.slot,x.money,x.trust,x.heat,x.cond,x.clues.slice().sort(),x.flags,x.rs])}}
    return {marks,D,day:G().day,ph:G().phase,t,size:(localStorage.getItem(CASE.save+'_rw')||'').length}},m);
  // ตัวเดินจบก่อนถึงวันเป้าหมาย: เริ่มใหม่ด้วยวิธีถัดไป (0 เลือกข้อแรก 1 เลือกข้อท้าย 2/3 ข้ามกลางวัน)
  const full=r=>r.D.every(d=>r.marks[d]);let r,M=0;for(;M<4;M++){r=await go(M);if(full(r))break;await p.evaluate(()=>{const S=__game.S;S.phase='end';S.end={id:Object.keys(CASE.ENDS).find(e=>!CASE.good.includes(e)&&e!=='goat')};__game.hub=false;__game.render();document.querySelector('[data-a=restart]').click()})}
  ok(r.D.every(d=>r.marks[d]),id+' เก็บครบสองจุด '+JSON.stringify([r.D,Object.keys(r.marks),r.day,r.ph,r.t]));ok(r.size<250000,id+' ขนาด '+r.size);
  if(!Object.keys(r.marks).length){await c.close();return}
  const end=e=>p.evaluate(e=>{const S=__game.S;S.phase='end';S.node=null;S.mga=null;S.end={id:e};localStorage.setItem(CASE.save,JSON.stringify(S));__game.hub=false;__game.render()},e);
  const bad=await p.evaluate(()=>Object.keys(CASE.ENDS).find(e=>!CASE.good.includes(e)&&e!=='goat')),best=await p.evaluate(()=>CASE.ENDS.best?'best':CASE.good[0]);
  await end(best);ok(await p.locator('[data-a=rewind]').count()===0,id+' ตอนจบดีที่สุดไม่มีปุ่มย้อน');
  await end(bad);ok(await p.locator('[data-a=rewind]').count()===r.D.length,id+' ปุ่มย้อนครบ');
  for(const w of [320,420]){await p.setViewportSize({width:w,height:740});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+' ล้นจอ '+w)}await p.setViewportSize({width:360,height:740});
  if(SH){await p.evaluate(()=>document.querySelector('.card.rw').scrollIntoView());await p.screenshot({path:path.join(SH,'rw_'+id+'.png')})}
  const tx=await p.locator('.card.rw').innerText();ok(!/undefined|NaN|null/.test(await p.locator('#main').innerText())&&/เกณฑ์ปิดคดีเท่าเดิม/.test(tx),id+' ข้อความการ์ด');
  // โหลดหน้าใหม่แล้วปุ่มยังอยู่
  await p.goto('file://'+path.join(R,'index.html')+'?norand=1&nomg=1&nostat=1');await p.waitForFunction(()=>window.__game&&__game.S&&__game.S.phase==='end');ok(await p.locator('[data-a=rewind]').count()===r.D.length,id+' ปุ่มยังอยู่หลังรีเฟรช');
  const d=r.D[0];await p.click(`[data-a=rewind][data-d="${d}"]`);
  const s=await p.evaluate(()=>{const x=__game.S;return {m:JSON.stringify([x.day,x.hr,x.slot,x.money,x.trust,x.heat,x.cond,x.clues.slice().sort(),x.flags,x.rs]),ph:x.phase,rw:x.rw,end:x.end,sv:JSON.parse(localStorage.getItem(CASE.save)).day,k:Object.keys(JSON.parse(localStorage.getItem(CASE.save+'_rw')).s)}});
  ok(s.m===r.marks[d],id+' สถานะตรงกับต้นวัน '+d);ok(s.ph!=='end'&&!s.end&&s.rw===1&&s.sv===d,id+' เล่นต่อจากวันนั้น '+JSON.stringify([s.ph,s.rw,s.sv]));ok(s.k.length===1&&+s.k[0]===d,id+' จุดหลังจากนั้นถูกทิ้ง '+s.k);
  let r2=await go(M);for(const m of [0,1,2,3])if(!full(r2)&&r2.ph==='end'){await p.click(`[data-a=rewind][data-d="${d}"]`).catch(()=>{});r2=await go(m)}ok(r2.D.every(x=>r2.marks[x])&&r2.day>d,id+' เดินต่อแล้วเก็บจุดถัดไปใหม่ '+JSON.stringify([r2.day,r2.ph]));
  // เริ่มรอบใหม่: ของรอบเก่าไม่โผล่ (เมล็ดคนละตัว)
  await end(bad);await p.click('[data-a=restart]');await end(bad);ok(await p.locator('[data-a=rewind]').count()===0,id+' รอบใหม่ไม่เห็นจุดของรอบเก่า');
  ok(!errs.length,id+' error '+errs.slice(0,2));console.log('ok  ',id,'จุด',r.D.join('/'),'ขนาด',Math.round(r.size/1024)+'KB');await c.close()};
for(let i=0;i<EPS.length;i+=4)await Promise.all(EPS.slice(i,i+4).map(e=>one(e).catch(x=>{ok(false,e+' '+String(x.message).slice(0,200))})));
// เก็บไม่เกินสามตอนล่าสุด
{const p=await b.newPage();await p.addInitScript(INPAGE);await p.goto('file://'+path.join(R,'index.html')+'?nostat=1&norand=1&nomg=1&ep=s1');await p.waitForFunction(()=>window.__game&&__game.S);
 await p.evaluate(()=>{['s2','s3','s4','s5'].forEach((e,i)=>localStorage.setItem(CASES[e].save+'_rw',JSON.stringify({sd:1,ts:1000+i,s:{}})));document.querySelector('[data-a=start]').click();const S=__game.S;S.day=3;S.phase='sleep';S.node=null;S.trust=80;S.cond=80;__game.render();document.querySelector('[data-a=sleep]').click()});
 const k=await p.evaluate(()=>['s1','s2','s3','s4','s5'].filter(e=>localStorage.getItem(CASES[e].save+'_rw')));ok(k.join()==='s1,s4,s5','เก็บไม่เกินสามตอนล่าสุด '+k)}
console.log('rewind: pass',pass,'fail',fail);await b.close();process.exitCode=fail?1:0})()
