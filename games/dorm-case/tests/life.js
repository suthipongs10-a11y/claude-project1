// node tests/life.js  ทดสอบระบบชีวิตในหอทั้งสองซีซัน: ป้ายผลบนปุ่ม วิธีเล่น ไลน์กลุ่ม เรื่องส่วนตัว บิลสุ่ม ย้ายเครื่อง เปิดในแอป และปุ่มเลี้ยงกาแฟ
const {INPAGE,S2E}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const errs=[];let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
const URL='file://'+process.cwd()+'/index.html';
const mk=async(o)=>{const ctx=await b.newContext(o||{});const p=await ctx.newPage();await p.addInitScript(INPAGE);p.on('pageerror',e=>{errs.push(e.message);if(process.env.STK)console.log('STACK',e.stack)});return p};
const p=await mk();
// เปิดเกมใหม่ของซีซัน id ที่ไม่มีเซฟ q = query string
const boot=async(id,q='',pg=p)=>{await pg.goto(URL+q);await pg.evaluate(id=>{localStorage.clear();localStorage.setItem('dormcase_cur',id)},id);await pg.reload();
  if(await pg.evaluate(()=>__game.S.phase)!=='intro')throw new Error('boot: save not cleared');await pg.click('[data-a=start]')};
const snap=pg=>pg.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('dormcase'))o[k]=localStorage.getItem(k)}return o});

for(const id of (process.env.EPS||'s1,s2,s3,s4'+S2E).split(',')){
 // ---------- 1. ป้ายผลบนปุ่มทุกฉาก ----------
 await boot(id,'?norand=1');
 const lab=await p.evaluate(()=>{const S=__game.S,C=CASE.C,bad=[],noS=[];let n=0;
   const words=Object.keys(C).flatMap(k=>[k,C[k].t]).filter(w=>w&&w.length>=4);
   const ids=[...Object.keys(CASE.N),...__game.evIds()];
   for(const id of ids){Object.assign(S,{phase:'node',node:id,after:'play',day:4,trust:50,money:1500,heat:20,cond:50});let nd;try{nd=__game.node(id)}catch(e){bad.push(id+': node throws '+e.message);continue}
     // ฉากที่ไม่แสดงป้ายผล (mute) ต้องไม่มีผลจริงๆ
     if(nd.mute){nd.choices.forEach(c=>{if(Object.keys(c.r[1]||{}).length)bad.push(id+': muted choice has an effect')});continue}
     (nd.choices||[]).forEach(c=>{if(typeof c.r==='function'&&!c.s&&!c.off)noS.push(id+':'+c.l)});
     __game.render();const bs=[...document.querySelectorAll('[data-a=pick]')];
     bs.forEach(x=>{n++;const s=x.querySelector('small.fx'),t=s?s.textContent.trim():'';if(!t)bad.push(id+': no label on '+x.textContent.slice(0,20));
       const leak=!x.disabled&&words.find(w=>t.includes(w));if(leak)bad.push(id+': label names clue '+leak)})}
   return {n,bad,noS,ids:ids.length}});
 ok(lab.n>40&&!lab.bad.length,id+' labels '+lab.n+' buttons in '+lab.ids+' nodes '+lab.bad.slice(0,5).join(' | '));
 ok(!lab.noS.length,id+' function results without s: '+lab.noS.slice(0,5).join(' | '));
 console.log(`ok  (1) ${id} ป้ายผล ${lab.n} ปุ่มใน ${lab.ids} ฉาก`);
 // คุยกับคน: ปุ่มถามดีบอกเกณฑ์ ปุ่มกดดันบอกถูกจับตา ปุ่มกล่าวหาว่าโกหกบอกผลถ้าผิดชิ้น
 const tl=await p.evaluate(()=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,slot:0,day:1});__game.render();document.querySelector('[data-tab=people]').click();
   const t=[...document.querySelectorAll('[data-a=talk]')].find(x=>!x.disabled);t.click();return [...document.querySelectorAll('[data-a=ans],[data-a=lie],[data-a=back]')].map(x=>x.dataset.a+'/'+(x.dataset.k||'')+'='+(x.querySelector('small')?.textContent||''))});
 ok(tl.length&&tl.every(x=>!x.endsWith('=')),id+' talk labels '+tl.join(' | '));
 ok(tl.some(x=>/ไว้ใจ/.test(x)),id+' talk shows trust gate/effect '+tl.join(' | '));

 // ---------- 3. ไลน์กลุ่ม ----------
 await boot(id,'?seed=11');
 const ch=await p.evaluate(()=>{const S=__game.S,Q=CASE.chat,out={bad:[],n:0,q:0,ids:[],fx:[]};
   const QFX={mediate:{money:-200,trust:4},fine:{money:250,trust:-2},ignore:{},stir:{heat:4,trust:-1}};
   const keys=['mediate','fine','ignore','stir'];
   for(let d=1;d<=6;d++){Object.assign(S,{day:d,slot:3,phase:'dusk',node:null,money:3000,trust:50,heat:30,cond:50});__game.render();const u0=S.chatUsed.length;
     document.querySelector('[data-a=dusk]').click();if(S.phase!=='chat'){out.bad.push('day '+d+' no chat phase '+S.phase);continue}
     const c=S.chat,used=S.chatUsed.slice(u0);out.n+=c.ms.length;
     const nm=c.ms.filter(m=>m[0]!=='del').length;if(nm<3||nm>5)out.bad.push('day '+d+' lines '+nm);
     // แต่ละบรรทัดมาจากแม่แบบที่เงื่อนไขเป็นจริงตอนนี้
     Q.lines.filter(x=>used.includes(x.id)).forEach(x=>{if(x.when){let v;try{v=x.when(S)}catch(e){v=false}if(!v)out.bad.push('day '+d+' template '+x.id+' when false')}});
     const sh=document.querySelector('.chat').getBoundingClientRect();if(sh.width>480)out.bad.push('chat wider than column');
     if(c.q){out.q++;const q=Q.quarrels.find(x=>x.id===c.q),k=keys[d%4],btn=document.querySelector(`[data-a=qans][data-k=${k}]`);
       if(btn&&!btn.disabled){const fx={...QFX[k],...((q.fx||{})[k]||{})},b0={money:S.money,trust:S.trust,heat:S.heat},lbl=btn.querySelector('small').textContent;btn.click();
         const got={money:S.money-b0.money,trust:S.trust-b0.trust,heat:S.heat-b0.heat};
         for(const s of ['money','trust','heat'])if((fx[s]||0)!==got[s])out.bad.push(q.id+' '+k+' '+s+' shown '+(fx[s]||0)+' got '+got[s]);
         out.fx.push(k);if(fx.money&&!lbl.includes(Math.abs(fx.money).toLocaleString()))out.bad.push(q.id+' label lacks money '+lbl)}
       else{const x=[...document.querySelectorAll('[data-a=qans]')].find(x=>!x.disabled);x&&x.click()}}
     const dm=[...document.querySelectorAll('[data-a=dmans]')];if(dm.length)dm[dm.length-1].click();
     document.querySelector('[data-a=chatdone]')?.click();
     // แชตส่วนตัว (บางคืน) ขึ้นหลังปิดกลุ่ม: ตอบข้อแรกแล้วปิดโทรศัพท์
     if(S.phase==='chat'&&S.chat.pvOpen){document.querySelector('[data-a=pmans]')?.click();document.querySelector('[data-a=chatdone]')?.click()}
     if(S.phase==='chat')out.bad.push('day '+d+' chat did not close')}
   const all=S.chatUsed;out.dup=all.filter((x,i)=>all.indexOf(x)!==i);out.log=S.chatLog.length;out.lines=Q.lines.length;out.quarrels=Q.quarrels.length;return out});
 ok(!ch.bad.length,id+' chat '+ch.bad.slice(0,5).join(' | '));
 ok(!ch.dup.length,id+' chat repeats '+ch.dup.join(','));
 ok(ch.log===6&&ch.lines>=30&&ch.quarrels>=10&&ch.q>=3,id+' chat counts '+JSON.stringify({log:ch.log,lines:ch.lines,q:ch.quarrels,seen:ch.q}));
 // อ่านย้อนหลังจากแท็บหอพัก
 const back=await p.evaluate(()=>{const S=__game.S;Object.assign(S,{phase:'play',slot:0});__game.render();document.querySelector('[data-tab=dorm]').click();
   const b=document.querySelector('[data-a=sheet][data-s=chatlog]');if(!b)return 0;b.click();return document.querySelectorAll('#sheet .msg').length});
 ok(back>=ch.n,id+' chat log sheet '+back+' / '+ch.n);
 console.log(`ok  (3) ${id} ไลน์ 6 คืน ${ch.n} ข้อความ เรื่องร้องเรียน ${ch.q} เรื่อง ตอบ ${ch.fx.join(',')} · แม่แบบ ${ch.lines} เรื่องร้องเรียน ${ch.quarrels}`);

 // ---------- 4. เรื่องส่วนตัว: จบได้ทุกเรื่อง รางวัลเข้า และพังได้ ----------
 const arcs=await p.evaluate(()=>Object.keys(CASE.arcs));
 ok(arcs.length>=5&&arcs.length<=6,id+' arcs '+arcs.length);
 for(const w of arcs){await boot(id,'?norand=1');
  const r=await p.evaluate(w=>{const S=__game.S,A=CASE.arcs,bad=[];
    const prep=d=>{Object.assign(S,{day:d,trust:70,money:3000,heat:10,cond:60,slot:0,phase:'play',node:null});if(/^s(1[7-9]|[2-4]\d)$/.test(CASE.id))S.hr=(d-1)*6+5;if(CASE.id==='s29')S.w3={w:{sri:'a',ote:'a',diw:'b',mild:'b',may:'c'}[w],at:S.hr,u:{}};// คนที่คุยได้ขึ้นกับว่าเล่นเป็นใคร

      // ช่วงแรกที่เจ้าของเรื่องว่าง: บางคนในคดีซีซั่น 2 ยังไม่ตื่นตอนเช้า (P.avail)
      const av=CASE.P[w].avail;if(av)while(S.slot<2&&!av(S))S.slot++;S.talk[w]=Math.max(S.talk[w]||0,1);S.gentle[w]=1};
    Object.keys(A).forEach(x=>{if(x!==w)S.arc[x]={b:0,f:1}});
    prep(2);S.slot=3;S.phase='dusk';__game.render();document.querySelector('[data-a=dusk]').click();
    if(!S.chat||S.chat.dm!==w)return {bad:['no DM from '+w+' '+JSON.stringify(S.chat&&S.chat.dm)]};
    document.querySelector('[data-a=qans]:not([disabled])')?.click();
    const nx=A[w].beats[0].opts.findIndex(o=>o.go==='next');document.querySelectorAll('[data-a=dmans]')[nx].click();document.querySelector('[data-a=chatdone]').click();
    for(let bi=1;bi<A[w].beats.length;bi++){prep(2+bi);__game.render();document.querySelector('[data-tab=people]').click();
      const ab=document.querySelector(`[data-a=arc][data-w=${w}]`);if(!ab||ab.disabled){bad.push('beat '+bi+' button missing');break}ab.click();
      const i=A[w].beats[bi].opts.findIndex(o=>o.go==='next'),s0=S.slot;document.querySelectorAll('[data-a=arcopt]')[i].click();if(S.slot!==s0)bad.push('beat '+bi+' spent a slot')}
    const k=A[w].reward.kind,st=S.arc[w]||{};const book=JSON.parse(localStorage.getItem(CASE.save+'_arcs')||'{}')[w]||{};
    const rw=k==='stand'?S.ally===5:k==='tip'?!!S.arcR.by_tip:S.arcR[k]===w;
    __game.render();document.querySelector('[data-tab=people]').click();const still=!!document.querySelector(`[data-a=arc][data-w=${w}]`);
    return {bad,b:st.b,n:A[w].beats.length,k,rw,book,still}},w);
  ok(!r.bad.length&&r.b===r.n&&r.rw&&r.book.done===1&&!r.still,id+' arc '+w+' complete '+JSON.stringify(r));
  // พัง: เลือกทางที่ปิดเรื่อง แล้วตอนจบต้องเล่าผล
  await boot(id,'?norand=1');
  const f=await p.evaluate(w=>{const S=__game.S,A=CASE.arcs;Object.keys(A).forEach(x=>{if(x!==w)S.arc[x]={b:0,f:1}});
    Object.assign(S,{day:2,trust:70,money:3000,slot:3,phase:'dusk'});if(/^s(1[7-9]|[2-4]\d)$/.test(CASE.id))S.hr=11;if(CASE.id==='s29')S.w3={w:{sri:'a',ote:'a',diw:'b',mild:'b',may:'c'}[w],at:11,u:{}};S.talk[w]=1;S.gentle[w]=1;__game.render();document.querySelector('[data-a=dusk]').click();
    if(!S.chat||S.chat.dm!==w)return {err:'no dm'};document.querySelector('[data-a=qans]:not([disabled])')?.click();
    const fi=A[w].beats[0].opts.findIndex(o=>o.go==='fail');if(fi<0)return {err:'no fail option'};document.querySelectorAll('[data-a=dmans]')[fi].click();document.querySelector('[data-a=chatdone]').click();
    Object.assign(S,{day:3,phase:'play',slot:0,node:null});__game.render();document.querySelector('[data-tab=people]').click();
    return {f:S.arc[w].f,btn:!!document.querySelector(`[data-a=arc][data-w=${w}]`),fail:typeof A[w].fail==='function'?A[w].fail(S):A[w].fail}},w);
  ok(f.f===1&&!f.btn,id+' arc '+w+' fail '+JSON.stringify(f).slice(0,120));
  if(w===arcs[0]){await p.evaluate(()=>{Object.assign(__game.S,{day:7,slot:3,phase:'accuse',tab:'file'});__game.render();__fill({doer:Object.keys(CASE.GOAT)[0],boss:'none'});__submit()});
    const end=await p.locator('#main').innerText();ok(end.includes(f.fail.slice(0,20)),id+' fail epilogue shown');}
 }
 console.log(`ok  (4) ${id} เรื่องส่วนตัว ${arcs.join(',')} จบได้และพังได้`);

 // ---------- 5. บิลและแขกสุ่ม: เมล็ดเดียวกันได้ลำดับเดียวกัน ----------
 const runEv=async seed=>{await boot(id,'?seed='+seed);return p.evaluate(()=>{const S=__game.S,ev=[];
   for(let d=1;d<7;d++){Object.assign(S,{slot:3,phase:'sleep',node:null,trust:50,money:3000});__game.render();document.querySelector('[data-tab=dorm]').click();document.querySelector('[data-a=sleep]')?.click();
     ev.push(S.ev?S.ev.id:'-');let g=0;while(S.phase==='node'&&g++<6){const c=[...document.querySelectorAll('[data-a=pick]')].find(x=>!x.disabled);if(!c)break;c.click()}}
   return ev.join(' ')})};
 const e1=await runEv(42),e2=await runEv(42),others=[];for(const s of [43,44,45])others.push(await runEv(s));
 // ตอนคืนเดียวที่ไม่มีเหตุสุ่มเลย (ownEvents และ events ว่าง เช่น s14) ไม่มีลำดับให้ต่างกันและไม่มีบิลผัดไว้
 const noEv=await p.evaluate(()=>!!CASE.ownEvents&&!(CASE.events||[]).length);
 ok(e1===e2,id+' same seed same events '+e1+' / '+e2);if(noEv)ok(e1.split(' ').every(x=>x==='-'),id+' no random events in this episode '+e1);else ok(others.some(x=>x!==e1),id+' different seeds differ '+[e1,...others].join(' / '));
 const nr=await (async()=>{await boot(id,'?norand=1&seed=42');return p.evaluate(()=>{const S=__game.S;let n=0;for(let d=1;d<7;d++){Object.assign(S,{slot:3,phase:'sleep',node:null});__game.render();document.querySelector('[data-tab=dorm]').click();document.querySelector('[data-a=sleep]')?.click();if(S.ev)n++;
   let g=0;while(S.phase==='node'&&g++<6){const c=[...document.querySelectorAll('[data-a=pick]')].find(x=>!x.disabled);if(!c)break;c.click()}}return n})})();
 ok(nr===0,id+' norand=1 gives no events '+nr);
 // บิลที่ผัดไว้มาถึงตามวัน
 await boot(id,'?norand=1');
 const late=await p.evaluate(()=>{const S=__game.S,ids=__game.evIds();let got=null;
   for(const nid of ids){Object.assign(S,{day:3,phase:'node',node:nid,after:'play',money:3000,trust:50,cond:50});const n=__game.node(nid),i=(n.choices||[]).findIndex(c=>c.later);if(i<0)continue;
     __game.render();const lbl=document.querySelectorAll('[data-a=pick]')[i].querySelector('small').textContent;document.querySelectorAll('[data-a=pick]')[i].click();
     const c=n.choices[i],due=S.due.slice(),m0=S.money;
     for(let k=0;k<c.later.d;k++){Object.assign(S,{slot:3,phase:'sleep',node:null});__game.render();document.querySelector('[data-tab=dorm]').click();const mb=S.money;document.querySelector('[data-a=sleep]').click()}
     got={clock:!!CASE.clock,nid,lbl,d:c.later.d,due:due.length,arrived:(S.last.due||[]).map(x=>x.t),want:c.later.t,left:S.due.length};break}
   return got});
 if(noEv&&!late)console.log('--   '+id+' ไม่มีบิลผัดไว้ ข้าม');else ok(late&&late.due===1&&late.arrived.includes(late.want)&&late.left===0&&late.lbl.includes(late.clock?'ราว '+late.d*12+' ชม. ต่อมา':'อีก '+late.d+' วัน'),id+' delayed bill '+JSON.stringify(late));
 console.log(`ok  (5) ${id} เหตุสุ่ม เมล็ด 42: ${e1} · บิลผัด ${late&&late.nid} มาถึงหลัง ${late&&late.d} วัน`);
}

// ---------- 2. วิธีเล่น: ขึ้นครั้งแรก ข้ามได้ ไม่แตะสถานะ เปิดซ้ำได้จากเมนู ----------
{await p.goto(URL+'?tut=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s1')});await p.reload();
 await p.click('[data-a=start]');for(let i=0;i<3;i++)await p.locator('[data-a=pick]').first().click();await p.click('[data-a=howto]');ok(await p.locator('#tut .tutbox').count()===1&&await p.locator('#tut.one').count()===0,'full tutorial opens from the dorm tab');
 const s0=await p.evaluate(()=>JSON.stringify(__game.S));
 await p.click('[data-a=tutnext]');await p.click('[data-a=tutnext]');ok((await p.locator('#tut .tutrow span').innerText()).startsWith('3/'),'tutorial step 3');
 await p.click('[data-a=tutskip]');ok(await p.locator('#tut').count()===0,'tutorial skipped');
 ok(await p.evaluate(()=>localStorage.getItem('dormcase_tut'))==='1','tutorial flag saved');
 ok(await p.evaluate(()=>JSON.stringify(__game.S))===s0,'tutorial did not change state');
 await p.evaluate(()=>document.querySelector('[data-tab=dorm]').click());await p.click('#main [data-a=howto]');ok(await p.locator('#tut .tutbox').count()===1,'dorm tab howto replays tutorial');
 for(let i=0;i<5;i++)await p.click('[data-a=tutnext]');ok(await p.locator('#tut').count()===0,'tutorial finishes after 5 steps');
 ok(await p.evaluate(()=>JSON.stringify(__game.S))===s0.replace('"tab":"'+JSON.parse(s0).tab+'"','"tab":"dorm"'),'replay did not change state');
 await p.evaluate(()=>{__game.S.phase='intro';__game.render();document.querySelector('[data-a=menu]').click()});await p.click('[data-a=howto]');ok(await p.locator('#tut .tutbox').count()===1,'menu howto replays tutorial');await p.click('[data-a=tutskip]');
 // ผู้เล่นเก่า (มีตอนจบแล้ว ไม่มีธง) ไม่ต้องเห็น
 await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s1');localStorage.setItem('dormcase2_ends','["goat"]')});await p.reload();await p.click('[data-a=start]');
 ok(await p.locator('#tut').count()===0,'returning player does not see tutorial');
 console.log('ok  (2) วิธีเล่น ห้าขั้น ข้ามได้ ไม่แตะสถานะ เปิดซ้ำจากเมนูได้');}

// ---------- 6. ย้ายเครื่อง ----------
{await boot('s2');await p.evaluate(()=>{Object.assign(__game.S,{day:3,money:1234});localStorage.setItem(CASE.save,JSON.stringify(__game.S));localStorage.setItem('dormcase2_ends','["goat","hand"]');localStorage.setItem('dormcase_ach','{"x":1}');__game.render()});
 await p.evaluate(()=>{__game.S.phase='intro';__game.render();document.querySelector('[data-a=menu]').click()});
 const before=await snap(p);await p.click('[data-a=port]');await p.waitForFunction(()=>/^DC1/.test(document.querySelector('#pcode')?.value||''));
 const code=await p.$eval('#pcode',x=>x.value);ok(/^DC1[jz]\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/.test(code),'export code format '+code.slice(0,12));
 await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s1')});await p.reload();
 await p.evaluate(()=>document.querySelector('[data-a=menu]').click());await p.click('[data-a=port]');
 const bad=code.slice(0,20)+(code[20]==='A'?'B':'A')+code.slice(21);await p.fill('#pin',bad);await p.click('[data-a=pimp]');await p.waitForSelector('#pmsg');
 ok(await p.locator('[data-a=pok]').count()===0,'corrupted code rejected');
 await p.fill('#pin','hello');await p.click('[data-a=pimp]');await p.waitForFunction(()=>document.querySelector('#pmsg')?.textContent.includes('DC1'));ok(await p.locator('[data-a=pok]').count()===0,'non-code rejected');
 await p.fill('#pin',code);await p.click('[data-a=pimp]');await p.waitForSelector('[data-a=pok]');
 await Promise.all([p.waitForNavigation(),p.click('[data-a=pok]')]);
 const after=await snap(p);ok(JSON.stringify(after)===JSON.stringify(before),'import restores identical storage '+Object.keys(after).join(','));
 ok(await p.evaluate(()=>CASE.id==='s2'&&__game.S.money===1234),'imported save is live');
 console.log('ok  (6) ย้ายเครื่อง รหัส',code.length,'ตัวอักษร คืนค่าได้ครบ',Object.keys(after).length,'คีย์ รหัสเสียถูกปฏิเสธ');}

// ---------- 6b. เปิดในแอป ----------
{const line=await mk({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Line/13.20.0'});
 await line.goto(URL);await line.evaluate(()=>localStorage.clear());await line.reload();ok(await line.locator('.iab').count()===1,'LINE tip shown');
 await line.click('[data-a=iabx]');ok(await line.locator('.iab').count()===0,'LINE tip dismissed');await line.reload();ok(await line.locator('.iab').count()===0,'LINE tip stays dismissed');
 const fb=await mk({userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 [FBAN/EMA;FBLC/th_TH;FBAV/400.0]'});await fb.goto(URL);ok(await fb.locator('.iab').count()===1,'FB tip shown');
 const cr=await mk({userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36'});await cr.goto(URL);ok(await cr.locator('.iab').count()===0,'no tip in Chrome');
 console.log('ok  (6b) คำแนะนำเปิดในเบราว์เซอร์ ขึ้นใน LINE และ Facebook ไม่ขึ้นใน Chrome');}

// ---------- 7. ปุ่มเลี้ยงกาแฟ ----------
{await p.goto(URL);await p.evaluate(()=>{window.DONATE=null;__game.S.phase='intro';__game.render();document.querySelector('[data-a=menu]').click()});ok(!(await p.locator('#main').innerText()).includes('เลี้ยงกาแฟ'),'donate hidden by default');
 const d=await mk();await d.addInitScript(()=>{window.DONATE={qr:'img/chom.png',note:'ทดสอบ'}});await d.goto(URL);await d.evaluate(()=>document.querySelector('[data-a=menu]').click());
 ok((await d.locator('#main').innerText()).includes('เลี้ยงกาแฟ'),'donate shown when set');await d.click('[data-a=sheet][data-s=donate]');ok(await d.locator('#sheet img').count()===1,'donate sheet has QR');
 console.log('ok  (7) ปุ่มเลี้ยงกาแฟ ซ่อนเมื่อไม่ได้ตั้ง แสดงเมื่อตั้ง DONATE');}

console.log('errors',errs.slice(0,5),'pass',pass,'fail',fail);await b.close();process.exit(fail||errs.length?1:0)})()
