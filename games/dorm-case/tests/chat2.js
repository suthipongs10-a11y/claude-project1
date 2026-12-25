// node tests/chat2.js [โฟลเดอร์ภาพ]  แชตส่วนตัว ข้อความที่ถูกยกเลิก และคนร้ายในไลน์กลุ่ม ของทั้งสองซีซัน
// A แชตส่วนตัว: เงื่อนไขจริงตอนขึ้น ผลตรงป้าย ไม่ซ้ำในรอบ คืนมาจากเมล็ด ไม่มีเมื่อ ?norand=1 (ยกเว้น ?pm=all) ป้ายไม่เอ่ยชื่อหลักฐาน
// B ข้อความที่ถูกยกเลิก: ขึ้นในกลุ่ม ถามต่อได้วันรุ่งขึ้น ติดเกณฑ์ความไว้ใจหรือหลักฐาน กล้อง/ภาพหน้าจอเปิดได้เอง ข้อที่ผูกคดีเปิดคำในแบบฟอร์มเร็วขึ้น
// C คนร้ายในกลุ่ม: ระดับเปลี่ยนตามเกณฑ์ ข้อความแต่ละระดับขึ้นเฉพาะระดับนั้น มีตัวหลอกของคนบริสุทธิ์ ตอนจบชี้คืนนั้นเฉพาะเมื่อเปิดเผยความจริง
// และ: เซฟจากรุ่นก่อน (tests/chat2_saves.json) โหลดแล้วเล่นต่อจนจบ สมุดคดีอ่านไลน์รอบล่าสุดได้ แชตส่วนตัวพอดีจอ 360x740 และ 420
const {INPAGE,TRUE,BEST10,S2E}=require('./lib'),OLD=require('./chat2_saves.json');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const errs=[];let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
const URL='file://'+process.cwd()+'/index.html',SP=process.argv[2];
const mk=async(o)=>{const ctx=await b.newContext(o||{});const p=await ctx.newPage();await p.addInitScript(INPAGE);p.on('pageerror',e=>errs.push(e.message));return p};
const p=await mk();
const boot=async(id,q='',pg=p)=>{await pg.goto(URL+q);await pg.evaluate(id=>{localStorage.clear();localStorage.setItem('dormcase_cur',id)},id);await pg.reload();await pg.click('[data-a=start]')};
// ในหน้าเว็บ: คำที่ป้ายห้ามเอ่ย (id และชื่อของหลักฐานทุกชิ้น)
const WORDS=()=>{const C=CASE.C;return Object.keys(C).flatMap(k=>[k,C[k].t]).filter(w=>w&&w.length>=4)};

for(const id of (process.env.EPS||'s1,s2,s3,s4'+S2E).split(',')){
 console.log('== '+id);
 // ---------- ข้อมูล ----------
 await boot(id,'?norand=1'+(/^s(1[7-9]|[2-4]\d)$/.test(id)?'&nomg=1':''));
 const data=await p.evaluate(()=>{const Q=CASE.chat,C=CASE.C,t=CASE.truth,key=c=>C[c]&&(C[c].boss||C[c].hand);
   const kinds={};Q.pm.forEach(x=>kinds[x.kind]=(kinds[x.kind]||0)+1);
   const tl=w=>[0,1,2].map(k=>Q.lines.filter(x=>x.w===w&&x.tier===k).length);
   const dels=Q.del.map(x=>({id:x.id,w:x.w,clue:x.fx&&x.fx.clue,key:!!key(x.fx&&x.fx.clue),inForm:!!(x.fx&&x.fx.clue)&&(CASE.concl.keys||['method','motive']).some(k=>Array.isArray(CASE.concl[k])&&CASE.concl[k].some(o=>(o.from||[]).includes(x.fx.clue))),alt:x.alt&&x.alt.by,gate:x.trust,cl:(x.clue||[]).length}));
   const decoy=Q.lines.filter(x=>x.decoy);
   return {pm:Q.pm.length,kinds,opts:Q.pm.every(x=>x.opts.length>=2&&x.opts.length<=3),dels,boss:tl(t.boss),hand:tl(t.hand),decoy:decoy.length,decoyW:[...new Set(decoy.map(x=>x.w))],
     decoyCul:decoy.some(x=>x.w===t.boss||x.w===t.hand),decoyRead:decoy.filter(x=>x.read).length,culRead:Q.lines.filter(x=>x.tell&&x.read).length,pmCl:Q.pm.filter(x=>x.opts.some(o=>Array.isArray(o.r)&&o.r[1]&&o.r[1].clue)).map(x=>x.id)}});
 ok(data.pm>=8&&['snitch','help','lead','warn'].every(k=>data.kinds[k]>=1)&&data.opts,id+' pm data '+JSON.stringify(data.kinds));
 ok(!data.pmCl.length,id+' pm gives a clue directly '+data.pmCl);
 ok(data.dels.length>=2&&data.dels.length<=3,id+' del count '+data.dels.length);
 ok(data.dels.some(d=>d.clue&&!d.key)&&data.dels.some(d=>!d.clue)&&data.dels.every(d=>!d.key),id+' del: one ties to case (non-key clue), one herring, none key '+JSON.stringify(data.dels));
 ok(id==='s29'||data.dels.some(d=>d.inForm),id+' a deleted message opens a conclusion-form word');
 ok(data.dels.every(d=>d.alt&&d.gate>0),id+' every deleted message has a gate and another way to learn it');
 // s15 ตั้งใจไม่มีบรรทัดตามระดับและ tell ที่ชี้คนลงมือ (ใส่แล้วเฉลยเรื่อง) จึงเว้นเฉพาะข้อตรวจ tier/tell ของตอนนี้
 const noTell=id==='s15'||id==='s20'||id==='s29';// s29 คนที่ต้องส่งไปคือคนดี ไม่มีคนร้ายในกลุ่ม
 // s20 คนลงมือทั้งสองไม่อยู่ในไลน์กลุ่ม
 // s19 คนที่ไปหาไม่ได้อยู่ในไลน์กลุ่ม จึงมีบรรทัดตามระดับเฉพาะคนส่งสาย
 const offChat=id==='s19'||id==='s21'||id==='s22'||id==='s23'||id==='s24'||id==='s25'||id==='s26'||id==='s27'?['boss']:id==='s28'||id==='s30'||id==='s31'||id==='s32'||id==='s33'||id==='s34'||id==='s35'||id==='s36'||id==='s37'||/^s(3[89]|4[0-2])$/.test(id)?['hand','boss']:[];
 ok(noTell||(offChat.includes('boss')||data.boss.every(n=>n>=2)&&data.boss.reduce((a,b)=>a+b)>=6)&&(id==='s30'||id==='s31'||id==='s32'||id==='s33'||id==='s34'||id==='s35'||id==='s36'||id==='s37'||/^s(3[89]|4[0-2])$/.test(id)||data.hand.every(n=>n>=2)&&data.hand.reduce((a,b)=>a+b)>=6),id+' tier lines boss '+data.boss+' hand '+data.hand);
 ok(data.decoy>=6&&!data.decoyCul&&data.decoyW.length>=3&&data.decoyRead>=1,id+' decoys '+data.decoy+' by '+data.decoyW);
 console.log(`ok  ข้อมูล แชตส่วนตัว ${data.pm} (${JSON.stringify(data.kinds)}) ข้อความลบ ${data.dels.map(d=>d.id+(d.clue?'→'+d.clue:'')).join(' ')} ระดับคนร้าย ${data.boss}/${data.hand} ตัวหลอก ${data.decoy}`);

 // ---------- A. คืนที่มีแชตส่วนตัว: จากเมล็ด ไม่ซ้ำ ไม่มีเมื่อ norand ----------
 const nightsOf=async q=>{await boot(id,q);return p.evaluate(()=>__game.pmNights())};
 const n1=await nightsOf('?seed=5'),n2=await nightsOf('?seed=5'),others=[];for(const s of [6,7,8,9])others.push((await nightsOf('?seed='+s)).join(','));
 const nWant=await p.evaluate(()=>Math.min(4,CASE.days-2));ok(n1.join()===n2.join()&&n1.length===nWant&&n1.every(d=>d>=2&&d<=6),id+' pm nights from seed '+n1);
 // ตอนที่มีคืนให้เลือกไม่เกินสี่คืน (ตอน 4 มีหกช่วง) ทุกเมล็ดได้ครบทุกคืนเหมือนกัน
 const allN=await p.evaluate(()=>CASE.days-2);ok(allN<=4||others.some(x=>x!==n1.join()),id+' pm nights differ by seed '+[n1.join(),...others].join(' / '));
 ok((await nightsOf('?norand=1&seed=5')).length===0,id+' norand gives no pm nights');
 ok((await nightsOf('?norand=1&pm=all')).length===allN,id+' pm=all scripts every night');
 // เซฟแล้วโหลดใหม่ คืนเดิม
 await boot(id,'?seed=5');await p.evaluate(()=>{__game.S.day=3;localStorage.setItem(CASE.save,JSON.stringify(__game.S))});await p.goto(URL+'?seed=77');
 ok((await p.evaluate(()=>__game.pmNights())).join()===n1.join(),id+' pm nights survive reload with another ?seed');

 // ---------- A. เล่นหลายรอบ: เงื่อนไข ผลตรงป้าย ไม่ซ้ำ ผัดไว้ ----------
 const runs=[];
 for(const seed of [3,4,5,6,7,8,9,10]){await boot(id,'?seed='+seed);
  runs.push(await p.evaluate(seed=>{const S=__game.S,C=CASE.C,bad=[],W=Object.keys(C).flatMap(k=>[k,C[k].t]).filter(w=>w&&w.length>=4),got=[];let n=0;
   const ks=Object.keys(C),hand=ks.filter(k=>C[k].hand),boss=ks.filter(k=>C[k].boss);
   for(let d=1;d<=6;d++){// สถานะต่างกันทุกคืน ให้เงื่อนไขของหลายแบบได้ผ่าน
     const heat=[10,30,46,38,55,20][(d+seed)%6],trust=[46,58,50,70,44,62][(d+seed)%6];
     Object.assign(S,{day:d,slot:3,phase:'dusk',node:null,money:3000,trust,heat,cond:50});S.clues=[...hand.slice(0,(d+seed)%4),...boss.slice(0,(d*seed)%4)];
     S.talk.ton=1;S.talk.keng=1;__game.render();document.querySelector('[data-a=dusk]').click();const c=S.chat;
     if(c.pv){const x=__game.pmOf(c.pv);n++;got.push(x.id);
       if(x.when&&!x.when(S))bad.push('night '+d+' '+x.id+' when false');
       if(!__game.pmNights().includes(d))bad.push('pm on unscheduled night '+d);}
     document.querySelector('[data-a=qans]:not([disabled])')?.click();const dm=[...document.querySelectorAll('[data-a=dmans]')];if(dm.length)dm[dm.length-1].click();
     document.querySelector('[data-a=chatdone]').click();
     if(c.pv){if(!c.pvOpen||!document.querySelector('.chat.pm .pmhead'))bad.push('pm screen not shown '+c.pv);
       const bs=[...document.querySelectorAll('[data-a=pmans]')],x=__game.pmOf(c.pv),i=(d+seed)%bs.length,o=x.opts[i],lbl=bs[i].querySelector('small').textContent;
       bs.forEach(bt=>{const t=bt.querySelector('small').textContent;const leak=W.find(w=>t.includes(w)||bt.firstChild.textContent.includes(w));if(leak)bad.push(x.id+' label names clue '+leak)});
       const fx=(typeof o.r==='function'?o.r(S):o.r)[1]||{},b0={money:S.money,trust:S.trust,heat:S.heat,cond:S.cond},due0=S.due.length,sl0=S.slot;
       bs[i].click();for(const k of ['money','trust','heat','cond'])if((fx[k]||0)!==S[k]-b0[k])bad.push(x.id+' '+k+' label '+(fx[k]||0)+' got '+(S[k]-b0[k]));
       if(S.slot!==sl0)bad.push('pm used a slot');
       if(o.later){if(S.due.length!==due0+1||!lbl.includes('อีก '+o.later.d+' วัน'))bad.push(x.id+' later not queued/labelled');}
       if(o.l&&!document.querySelector('.chat.pm .msg.me'))bad.push('reply not shown');
       document.querySelector('[data-a=chatdone]').click()}
     if(S.phase==='chat')bad.push('night '+d+' chat did not close')}
   const u=S.pmUsed;return {seed,n,got,dup:u.filter((x,i)=>u.indexOf(x)!==i),bad,log:S.pmLog.length,nights:__game.pmNights()}},seed))}
 const allBad=runs.flatMap(r=>r.bad),ns=runs.map(r=>r.n);
 ok(!allBad.length,id+' pm runs '+allBad.slice(0,6).join(' | '));
 ok(runs.every(r=>!r.dup.length&&r.log===r.n),id+' pm repeats or missing log '+JSON.stringify(runs.map(r=>r.dup)));
 ok(ns.every(n=>n>=2&&n<=4)&&ns.reduce((a,b)=>a+b)/ns.length>=3,id+' pm per run '+ns.join(','));
 const seen=new Set(runs.flatMap(r=>r.got));
 console.log(`ok  (A) ${id} แชตส่วนตัว ${ns.join(',')} คืนต่อรอบ เห็น ${seen.size} แบบ: ${[...seen].join(' ')}`);
 // norand: หกคืนไม่มีแชตส่วนตัวเลย แม้สถานะเข้าเงื่อนไข
 await boot(id,'?norand=1&seed=5');
 const nr=await p.evaluate(()=>{const S=__game.S;let n=0;for(let d=1;d<=6;d++){Object.assign(S,{day:d,slot:3,phase:'dusk',node:null,money:3000,trust:60,heat:50});__game.render();document.querySelector('[data-a=dusk]').click();if(S.chat.pv)n++;__chat('mediate');}return n});
 ok(nr===0,id+' norand pm count '+nr);
 // pm=all: ทุกคืนที่มีคนเข้าเงื่อนไข
 await boot(id,'?norand=1&pm=all');
 const pa=await p.evaluate(()=>{const S=__game.S;let n=0;for(let d=2;d<=Math.min(6,CASE.days-1);d++){Object.assign(S,{day:d,slot:3,phase:'dusk',node:null,money:3000,trust:60,heat:50});__game.render();document.querySelector('[data-a=dusk]').click();if(S.chat.pv)n++;__chat('mediate');}return n});
 ok(pa>=Math.min(4,await p.evaluate(()=>CASE.days-2)),id+' pm=all nearly every night (a night can have nobody eligible) '+pa);

 // ---------- B. ข้อความที่ถูกยกเลิก ----------
 const dels=data.dels;
 for(const D of dels){
  // ปุ่ม “ถามเรื่องที่ลบ” มีเฉพาะแถวคนใน K.P คนลบที่เป็นตัวประกอบในไลน์จึงถามต่อไม่ได้เลย
  if(!await p.evaluate(w=>!!CASE.P[w],D.w)){ok(false,id+' '+D.id+' คนลบข้อความ '+D.w+' ไม่ใช่คนใน K.P จึงไม่มีปุ่มถามเรื่องที่ลบ');continue}
  // ขึ้นในกลุ่มเมื่อเงื่อนไขผ่าน แล้ววันรุ่งขึ้นมีปุ่มที่แถวของคนนั้น
  const setup=async(extra)=>{await boot(id,'?norand=1'+(/^s(1[7-9]|[2-4]\d)$/.test(id)?'&nomg=1':''));return p.evaluate(({D,extra})=>{const S=__game.S,C=CASE.C,x=CASE.chat.del.find(y=>y.id===D.id);
    // หาสถานะที่เงื่อนไขผ่าน: วันที่ 3 ถึง 5 มีหลักฐานแถบสีบางส่วน
    const ks=Object.keys(C),hand=ks.filter(k=>C[k].hand),boss=ks.filter(k=>C[k].boss);let found=null;
    const f0={...S.flags,...(CASE.veil?{fell:1}:{})};
    // ธงที่เงื่อนไขข้อนี้ต้องการ (เช่น คนนั้นอยู่ในทีมแล้ว ตอนที่ 7) อ่านจาก fl(S,'...') ที่ไม่มี ! นำหน้าในเงื่อนไข
    const need=Object.fromEntries([...String(x.when).matchAll(/(^|[^!])fl\(S,'(\w+)'\)/g)].map(m=>[m[2],1]));
    for(const fl of [{},{meen1:1},...(Object.keys(need).length?[need]:[])])for(const d of [3,4,2,5])for(const nh of [2,3,1,0])for(const nb of [0,2,3]){const st={day:d,heat:25,clues:[...hand.slice(0,nh),...boss.slice(0,nb)]};Object.assign(S,st);S.flags={...f0,...fl};S.talk.ton=1;S.talk.keng=1;
      if(!found&&x.when(S))found={d,nh,nb,fl}}
    if(!found)return {err:'no state'};
    // ลบข้อความอื่นออกจากรอบนี้ ให้ข้อนี้ขึ้น
    CASE.chat.del.forEach(y=>{if(y.id!==D.id)S.del[y.id]={d:0,r:'x'}});
    Object.assign(S,{day:found.d,slot:3,phase:'dusk',node:null,money:3000,trust:40,heat:25,cond:50,clues:[...hand.slice(0,found.nh),...boss.slice(0,found.nb)]},extra||{});S.flags={...f0,...found.fl};
    __game.render();document.querySelector('[data-a=dusk]').click();const line=S.chat.ms.find(m=>m[0]==='del');
    const txt=document.querySelector('.msg.del')?.textContent||'';__chat('mediate');
    // คืนผ่านไป
    let g=0;while(S.phase!=='play'&&g++<8){const b=[...document.querySelectorAll('[data-a=pick],[data-a=sleep]')].find(b=>!b.disabled);if(!b)break;b.click()}
    if(CASE.id==='s29')S.w3={w:'a',at:S.hr,u:{}};// ฉากกลางคืนสลับคนให้เอง กลับมาเล่นคนในซอยก่อนถาม
    return {found,line:!!line&&line[1]===D.w,txt,shown:txt.includes(CASE.P[D.w].name+' ยกเลิกข้อความ'),rev:(S.del[D.id]||{}).r||null,day:S.day}},{D,extra})};
  let r=await setup();
  ok(r.line&&r.shown&&!r.rev,id+' '+D.id+' appears as cancelled line '+JSON.stringify(r));
  const row=async()=>p.evaluate(w=>{const S=__game.S;Object.assign(S,{phase:'play',slot:0,node:null});if(CASE.id==='s29')S.w3={w:'a',at:S.hr,u:{}};const P=CASE.P[w];if(P.avail&&!P.avail(S))S.slot=1;__game.render();document.querySelector('[data-tab=people]').click();const b=document.querySelector(`[data-a=delq][data-w=${w}]`);return b?(b.disabled?'disabled':'on'):'none'},D.w);
  // ความไว้ใจไม่ถึง: ปุ่มถามตรงๆ กดไม่ได้ บอกเกณฑ์
  const g1=await p.evaluate(D=>{const S=__game.S,x=CASE.chat.del.find(y=>y.id===D.id);S.trust=x.trust-1;S.slot=0;S.phase='play';const P=CASE.P[D.w];if(P.avail&&!P.avail(S))S.slot=P.avail({...S,slot:1})?1:0;
    __game.render();document.querySelector('[data-tab=people]').click();const b=document.querySelector(`[data-a=delq][data-w=${D.w}]`);if(!b)return {err:'no button'};b.click();
    const t=document.querySelector('[data-a=deltalk]');return {dis:t.disabled,lbl:t.querySelector('small').textContent,slot:S.slot}},D);
  ok(g1.dis&&g1.lbl.includes('ต้องไว้ใจ'),id+' '+D.id+' gated by trust '+JSON.stringify(g1));
  // ถึงเกณฑ์: ถามได้ ไม่ใช้ช่วง ได้ผลตามป้าย
  const g2=await p.evaluate(D=>{const S=__game.S,x=CASE.chat.del.find(y=>y.id===D.id);S.trust=x.trust+2;__game.render();const t=document.querySelector('[data-a=deltalk]');const lbl=t.querySelector('small').textContent;
    const W=Object.keys(CASE.C).flatMap(k=>[k,CASE.C[k].t]).filter(w=>w&&w.length>=4),leak=[...document.querySelectorAll('#main button')].map(b=>b.textContent).join(' ');
    const sl=S.slot,t0=S.trust,n0=S.clues.length;t.click();return {lbl,leak:W.find(w=>leak.includes(w))||null,slot:S.slot-sl,dt:S.trust-t0,got:S.clues.slice(n0),rev:S.del[D.id].r,last:S.last.text,want:x.t,fx:x.fx||{}}},D);
  ok(g2.slot===0&&g2.rev==='talk'&&g2.last.includes(g2.want)&&!g2.leak,id+' '+D.id+' asked directly '+JSON.stringify(g2).slice(0,200));
  ok((g2.fx.trust||0)===g2.dt&&String(g2.got)===String(g2.fx.clue||''),id+' '+D.id+' effect equals label '+JSON.stringify({dt:g2.dt,got:g2.got,fx:g2.fx}));
  ok(await row()==='none',id+' '+D.id+' button gone after asking');
  // ข้อที่ผูกคดี: คำในแบบฟอร์มเปิดหลังได้หลักฐาน (ไม่เปิดก่อน)
  if(D.inForm){const f=await p.evaluate(c=>{const k=(CASE.concl.keys||['method','motive']).find(k=>Array.isArray(CASE.concl[k])&&CASE.concl[k].some(o=>(o.from||[]).includes(c))),o=CASE.concl[k].find(o=>(o.from||[]).includes(c));
      const S=__game.S,keep=S.clues.slice();S.clues=[c];__game.render();const on=__opts(k).includes(o.id);S.clues=[];__game.render();const off=__opts(k).includes(o.id);S.clues=keep;__game.render();return {k,o:o.id,on,off}},D.clue);
    ok(f.on&&!f.off,id+' '+D.clue+' opens form word '+JSON.stringify(f))}
  // ยื่นหลักฐานผิดชิ้น: ไว้ใจ −2 แล้วปิดเรื่องนี้ · ถูกชิ้น: ได้ผล
  if(D.cl){await setup();const w=await p.evaluate(D=>{const S=__game.S,x=CASE.chat.del.find(y=>y.id===D.id),C=CASE.C;S.phase='play';S.slot=0;S.trust=x.trust-5;
      const P=CASE.P[D.w];if(P.avail&&!P.avail(S))S.slot=1;const wrong=Object.keys(C).find(c=>!x.clue.includes(c));S.clues=[...new Set([...S.clues,wrong,x.clue[0]])];
      __game.render();document.querySelector('[data-tab=people]').click();document.querySelector(`[data-a=delq][data-w=${D.w}]`).click();document.querySelector('[data-a=sheet][data-s=delclue]').click();
      const t0=S.trust;document.querySelector(`[data-a=delopt][data-c=${wrong}]`).click();return {dt:S.trust-t0,no:S.del[D.id].no,rev:S.del[D.id].r||null}},D);
    ok(w.dt===-2&&w.no===1&&!w.rev,id+' '+D.id+' wrong clue '+JSON.stringify(w));ok(await row()==='none',id+' '+D.id+' closed after wrong clue');
    await setup();const rc=await p.evaluate(D=>{const S=__game.S,x=CASE.chat.del.find(y=>y.id===D.id);S.phase='play';S.slot=0;S.trust=0+x.trust-5;const P=CASE.P[D.w];if(P.avail&&!P.avail(S))S.slot=1;
      S.clues=[...new Set([...S.clues,x.clue[0]])];__game.render();document.querySelector('[data-tab=people]').click();document.querySelector(`[data-a=delq][data-w=${D.w}]`).click();
      document.querySelector('[data-a=sheet][data-s=delclue]').click();document.querySelector(`[data-a=delopt][data-c=${x.clue[0]}]`).click();return {rev:S.del[D.id].r,got:x.fx.clue?S.clues.includes(x.fx.clue):true}},D);
    ok(rc.rev==='clue'&&rc.got,id+' '+D.id+' right clue reveals '+JSON.stringify(rc))}
  // หมดเวลา: วันถัดไปอีกวันถามไม่ได้แล้ว
  await setup();const late=await p.evaluate(()=>{const S=__game.S;S.day++;return 1});ok(await row()==='none',id+' '+D.id+' gone two days later');
  // อีกทาง: กล้องหน้าหอ หรือคนที่แคปไว้
  const A=await p.evaluate(D=>CASE.chat.del.find(y=>y.id===D.id).alt,D);
  r=await setup(A.by==='cam'?{pw:{snoop:0,caught:0,threat:{},cam:1}}:{trust:80,gentle:{ton:2,phum:2},arc:{ton:{b:1,m:1},phum:{b:1,m:1}}});
  const am=await p.evaluate(D=>({rev:__game.S.del[D.id].r,card:[...document.querySelectorAll('.card.cam h2')].map(h=>h.textContent).join('|'),dl:(__game.S.last&&__game.S.last.dl||[]).length}),D);
  ok(am.rev===(A.by==='cam'?'cam':'shot'),id+' '+D.id+' learned another way via '+A.by+' '+JSON.stringify(am));
  if(SP&&D===dels[0])await p.screenshot({path:`${SP}/${id}_alt_${D.id}.png`});
 }
 // ไม่มีกล้องและไม่มีคนแคป: ไม่รู้เอง
 { await boot(id,'?norand=1'+(/^s(1[7-9]|[2-4]\d)$/.test(id)?'&nomg=1':''));const D=dels[0];const nn=await p.evaluate(D=>{const S=__game.S,x=CASE.chat.del.find(y=>y.id===D.id);CASE.chat.del.forEach(y=>{if(y.id!==D.id)S.del[y.id]={d:0,r:'x'}});
   const C=CASE.C,ks=Object.keys(C);S.clues=ks.filter(k=>C[k].hand).slice(0,3);Object.assign(S,{day:4,slot:3,phase:'dusk',trust:30,heat:25});S.talk.ton=1;S.talk.keng=1;S.gentle={};S.arc={};
   if(!x.when(S))return 'skip';__game.render();document.querySelector('[data-a=dusk]').click();__chat('mediate');let g=0;while(S.phase!=='play'&&g++<8){const b=[...document.querySelectorAll('[data-a=pick],[data-a=sleep]')].find(b=>!b.disabled);if(!b)break;b.click()}
   return S.del[D.id]?(S.del[D.id].r||'none'):'not shown'},D);
   ok(nn==='none'||nn==='skip',id+' no alt route without cam/screenshot '+nn)}
 console.log(`ok  (B) ${id} ข้อความที่ถูกยกเลิก ${dels.length} ข้อ ขึ้นในกลุ่ม ถามได้วันรุ่งขึ้น ติดเกณฑ์ ยื่นผิดปิดเรื่อง กล้อง/ภาพหน้าจอเปิดได้`);

 // ---------- C. ระดับคนร้าย ----------
 await boot(id,'?norand=1'+(/^s(1[7-9]|[2-4]\d)$/.test(id)?'&nomg=1':''));
 const tr=await p.evaluate(()=>{const S=__game.S,C=CASE.C,ks=Object.keys(C),hb=ks.filter(k=>C[k].hand||C[k].boss),out=[];
   for(const [n,h] of [[0,0],[1,0],[1,40],[2,0],[4,0],[4,40],[5,0],[8,0]]){S.clues=hb.slice(0,n);S.heat=h;out.push(n+'/'+h+'='+__game.tier())}return out.join(' ')});
 if(noTell)ok(!/=\d/.test(tr),id+' ไม่มีระดับคนร้าย '+tr);else // s15 ไม่มีระดับ/tell (ดูหมายเหตุด้านบน)
 ok(tr==='0/0=0 1/0=0 1/40=1 2/0=1 4/0=1 4/40=2 5/0=2 8/0=2',id+' tier thresholds '+tr);
 // จำลอง 120 คืนรวดในคำสั่งเดียว: พักการเขียนเซฟไว้ ไม่อย่างนั้นคิวเขียนของเบราว์เซอร์โตหลาย GB จนถูกระบบปิด
 await p.evaluate(()=>{window.__si=Storage.prototype.setItem;Storage.prototype.setItem=()=>{}});
 const tl=await p.evaluate(()=>{const S=__game.S,C=CASE.C,Q=CASE.chat,ks=Object.keys(C),hb=ks.filter(k=>C[k].hand||C[k].boss),t=CASE.truth,res={bad:[],seen:{0:{},1:{},2:{}},decoy:0,tells:0};
   for(const [k,n] of [[0,0],[1,3],[2,6]])for(let i=0;i<40;i++){
     // s12 s13: บทตอบโต้สำคัญ (pri 2 ขึ้นไป หลายบรรทัด ขึ้นครั้งเดียวต่อเกม) กินโควตาข้อความของคืนจนหมดถ้าล้าง chatUsed ทุกรอบ จึงถือว่าอ่านไปแล้ว
     S.chatUsed=['s12','s13','s14','s15','s16','s17','s18','s19','s20','s21','s22','s23','s24','s25','s26','s27','s28','s29','s30','s31','s32','s33','s34','s35','s36','s37','s38','s39','s40','s41','s42'].includes(CASE.id)?Q.lines.filter(x=>x.tier==null&&!x.decoy&&(x.pri||0)>=2).map(x=>x.id):[];S.tells=[];S.clues=hb.slice(0,n);Object.assign(S,{day:2+(i%4),slot:3,phase:'dusk',node:null,heat:10,trust:50,money:3000});S.flags.mintCrush=0;S.flags.sriCat=0;S.flags.dead=0;
     __game.render();document.querySelector('[data-a=dusk]').click();const used=S.chatUsed;
     Q.lines.filter(x=>used.includes(x.id)).forEach(x=>{if(x.tier!=null){if(x.tier!==k)res.bad.push(x.id+' at tier '+k);res.seen[k][x.w]=(res.seen[k][x.w]||0)+1}if(x.decoy)res.decoy++});
     if(k>0&&S.tells.some(y=>y.t!==k))res.bad.push('tell tier mismatch');res.tells+=S.tells.length;__chat('mediate')}
   res.cul=[t.boss,t.hand];return res});
 ok(!tl.bad.length,id+' tier lines '+tl.bad.slice(0,5).join(' | '));
 ok(noTell||id==='s30'||id==='s31'||id==='s32'||id==='s33'||id==='s34'||id==='s35'||id==='s36'||id==='s37'||/^s(3[89]|4[0-2])$/.test(id)||[0,1,2].every(k=>tl.cul.filter(w=>!(id==='s19'&&w==='thaen'||id==='s21'&&w==='loet'||id==='s22'&&w==='wasan'||id==='s23'&&w==='darani'||id==='s24'&&w==='joi'||id==='s25'&&(w==='nuay'||w==='eua')||id==='s26'&&(w==='tas'||w==='bas'))).every(w=>tl.seen[k][w]>0)),id+' each culprit speaks in every tier '+JSON.stringify(tl.seen));
 ok(tl.decoy>=10&&(noTell||tl.tells>0),id+' decoys shown '+tl.decoy+' tells '+tl.tells);
 // อ่านแล้วไม่ตอบ แสดงเป็นบรรทัดระบบ
 const rd=await p.evaluate(()=>{const S=__game.S,t=CASE.truth,Q=CASE.chat,C=CASE.C,hb=Object.keys(C).filter(k=>C[k].hand||C[k].boss);
   for(let i=0;i<60;i++){S.flags.dead=0;S.chatUsed=Q.lines.filter(x=>!(x.read&&x.tell)).map(x=>x.id);S.clues=hb.slice(0,6);Object.assign(S,{day:5,slot:3,phase:'dusk',node:null,heat:10,trust:50,money:3000});__game.render();document.querySelector('[data-a=dusk]').click();
     const r=document.querySelector('.msg.read');const t=r&&r.textContent;__chat('mediate');if(t)return t}return ''});
 await p.evaluate(()=>{Storage.prototype.setItem=window.__si});
 ok(noTell||/อ่านแล้ว/.test(rd),id+' read-only line rendered '+rd);
 console.log(`ok  (C) ${id} ระดับ ${tr} · ข้อความตามระดับ ${JSON.stringify(tl.seen)} · ตัวหลอก ${tl.decoy}`);

 // ---------- C. ตอนจบชี้คืนที่คนร้ายพิมพ์ไม่เหมือนเดิม เฉพาะเมื่อเปิดเผยความจริง ----------
 const endWith=async(f,pre)=>{await boot(id,'?norand=1'+(/^s(1[7-9]|[2-4]\d)$/.test(id)?'&nomg=1':''));return p.evaluate(({f,pre,id})=>{const S=__game.S,t=CASE.truth;
   // แบบฟอร์มที่ไม่มีช่องคนลงมือ (ตอนที่ 6): ชื่อที่ชี้อยู่ช่อง boss
   if(f.doer&&!(CASE.concl.keys||['doer']).includes('doer'))f=f.boss==='none'?{boss:f.doer}:{...f,boss:f.boss};S.tells=[{d:3,w:t.boss,t:1},{d:5,w:t.boss,t:2},{d:4,w:t.hand,t:2}];S.chatLog=[{d:3,ms:[['ton','x','20:41']]}];
   Object.assign(S,{day:7,slot:3,phase:'accuse',tab:'file',trust:70,heat:10},pre);if(CASE.veil)S.flags.fell=1;__game.render();__fill(f);__submit();let g=0;
   while(S.phase==='node'&&g++<14){const q=[...document.querySelectorAll('[data-a=pick]')].filter(x=>!x.disabled),b=id==='s28'&&S.node==='f4'?q[q.length-1]:id==='s29'&&(S.node==='f3'||S.node==='f4')?q[1]:id==='s42'&&S.node==='f3'?q[2]:q[0];b.click()}
   const h=document.querySelector('.tellhint');return {end:S.end&&S.end.id,tell:h?h.textContent:'',log:!!document.querySelector('[data-a=sheet][data-s=chatlog]')}},{f,pre,id})};
 const all=await p.evaluate(()=>Object.keys(CASE.C)),T=TRUE[id];
 // ชื่อรอบไลน์ที่ตอนจบชี้: วันละรอบ “คืนวันที่ n” หรือตอนนาฬิกาชั่วโมง “รอบ อา. 20:00”
 const NL=await p.evaluate(()=>{const Q=CASE.clock,D=['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];return [4,5].map(d=>{if(!Q)return 'คืนวันที่ '+d;const hr=d*(Q.block||12),st=Q.step||60;if(st<60){const m=Q.start.h*60+(Q.start.m||0)+hr*st;return 'รอบ '+String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}return 'รอบ '+D[(Q.start.dow+Math.floor((Q.start.h+hr)/24))%7]+' '+String((Q.start.h+hr)%24).padStart(2,'0')+':00'})});
 // จบดีที่สุดบางตอนต้องมีเงื่อนไขนอกหลักฐาน (ตอนที่ 6: คนในบ้านของเขายอมพูด)
 // ตอนที่ 7: ของบนบันทึกมาจากคืนที่แผนเดินจริง (ครบสามอย่าง) ไม่ใช่จากแฟ้มอย่างเดียว
 const GOOD={s42:{flags:{call42:1,saved:1},ask:{elder:{ok:1,a:'big'},line:{ok:1,a:'liv'},copy:{ok:1,a:'renu'}},hr:33,cond:60},s41:{flags:{call41:1,saved:1},ask:{shrimp:{ok:1,a:'box'},coffin:{ok:1,a:'kp'},kanda:{ok:1,a:'hosp'}},hr:33,cond:60},s40:{flags:{call40:1,saved:1,fell:1},ask:{know:{ok:1,a:'k5'},early:{ok:1,a:'k1'},lamai:{ok:1,a:'k5'}},hr:33,cond:60},s39:{flags:{call39:1,saved:1},ask:{smoke:{ok:1,a:'people'},drum:{ok:1,a:'thid'},script:{ok:1,a:'mali'}},hr:33,cond:60},s38:{flags:{call38:1,saved:1},ask:{who:{ok:1,a:'chandee'},place:{ok:1,a:'mill'},gone:{ok:1,a:'phueng'}},hr:33,cond:60},s37:{flags:{call37:1,saved:1},ask:{who:{ok:1,a:'chod'},gain:{ok:1,a:'self'},where:{ok:1,a:'xray'}},hr:33,cond:60},s36:{flags:{call36:1,saved:1},ask:{who:{ok:1,a:'rain'},exit:{ok:1,a:'back'},days:{ok:1,a:'zero'}},hr:30,cond:60},s35:{flags:{call35:1},ask:{how:{ok:1,a:'tasks'},step:{ok:1,a:'x18'},who:{ok:1,a:'big'}},hr:30,cond:60},s34:{flags:{call27:1},ask:{when:{ok:1,a:'before3'},who3:{ok:1,a:'pong'},why:{ok:1,a:'names'}},hr:30,cond:60},s33:{flags:{call27:1,vow:1},ask:{own:{ok:1,a:'alive'},when:{ok:1,a:'before'},match:{ok:1,a:'swap'}},hr:30,cond:60},s32:{flags:{lamp:1,mai:1},ask:{times:{ok:1,a:'two'},where:{ok:1,a:'tunnel'},want:{ok:1,a:'one'}},hr:30,cond:60},s31:{flags:{sign:1},ask:{extra:{ok:1,a:'origin'},ask:{ok:1,a:'guard'},empty:{ok:1,a:'dech'}},hr:30,cond:60},s30:{flags:{mom:1},ask:{how:{ok:1,a:'hit'},when:{ok:1,a:'pre'},who:{ok:1,a:'narong'}},hr:30,cond:60},s29:{flags:{otesafe:1},gp:{line:9,market:19,dorm:12,stud:3,far:20},hr:30,cond:60},s28:{flags:{told:1,bar:1,called:1,asked:1},hr:30,cond:60},s27:{flags:{sold:1,given:1,back:1},hr:30,cond:60},s26:{flags:{two:1,real:1,b_test:1,b_num:1,b_tell:1},hr:30,cond:60},s20:{flags:{cop:1,held:1},al:{put:{0:'logA',1:'logB',2:'logD',3:'logE',4:'logF',5:'logC'},sel:{},miss:0,done:1},hr:30,cond:60},s19:{flags:{cop:1,nik:'safe',pass:'ask'},hr:30,cond:60},s18:{flags:{cop:1,block:'run'},sc:{cur:1,pick:{},done:{1:1,2:1,3:1,4:1},miss:0,msg:''},hr:30,cond:60},s17:{flags:{backup:1,tin:'safe'},tp:{put:{p1:'l1',p2:'l3',p3:'l5',p4:'l6',p5:'l8'},sel:{},miss:0,done:1},hr:30,cond:60},s16:{flags:{trust:1,script:'im',up_nine:1,up_tonkla:1,up_aum:1,up_lin:1},cc:{v:{},sel:{},miss:0,done:1,past:{}}},s14:{flags:{boyOut:1,keep:'im'},cc:{off:20,put:{mok:'vendMok',wee:'camWee',tin:'liveTin',bua:'seatBua',chet:'callChet',fang:'chatFang',darin:'none'},sel:{},miss:0,done:1},hr:36,cond:60},s15:{flags:{kept:6,keep:'im'},cc:{put:{},hand:1,done:1,miss:0,sel:{}}},s13:{flags:{hold:'im',told:'self'},cc:{out:{boonma:'boonAlive',chai:'chaiHip',sit:'sitAge',porn:'pornTall',dang:'dangDate'},fit:{tall:'mirrorLow',age:'terdAge',scar:'appendix'},name:1,miss:0,shut:0,sel:{}}},s12:{flags:{phuStay:1,bed:'nuan',beenClinic:1},cc:{p:{mild:1,ohm:1,tarn:1,keng:1},miss:0,hush:0,sel:{}}},s6:{flags:{mukTurn:1}},s7:{flags:{pukTurn:1},op:{run:{i:6,res:{},rec:{voice:1,money:1,docs:1},fake:0,ab:0,fall:null,esc:0,framed:0,cur:null,on:1}}},s8:{flags:{kaewHeard:1,kaewLease:1,auntYes:1}},s9:{flags:{defuse:1,pimHeard:1,marshal:1,porRec:1}},s10:BEST10(),s11:{flags:{nineSafe:1,bookAt:'safe'},cc:{seat:{44:1,23:1,31:1}}}}[id]||{};
 const ch=await p.evaluate(()=>CASE.chain?CASE.chain.acts.map(a=>a.id):null);if(ch)GOOD.chain=ch;
 let e=await endWith(T,{clues:all,...GOOD});ok(['best','quiet'].includes(e.end)&&e.tell.includes(NL[1])&&e.log,id+' good ending points to night '+JSON.stringify(e));
 // คนบริสุทธิ์ที่ตอนจบเป็นแพะ (ตอนที่ 7 ทนายวีระมีตอนจบของตัวเอง จึงเลือกคนที่มีข้อความแพะก่อน)
 const other=await p.evaluate(()=>{const c=CASE.suspects.filter(w=>w!==CASE.truth.boss&&w!==CASE.truth.hand);return c.find(w=>(CASE.GOAT||{})[w])||c[0]});
 e=await endWith(id==='s29'?{doer:'diw',boss:other}:{doer:other,boss:'none'},{clues:all});ok(['goat','frame'].includes(e.end)&&!e.tell,id+' goat ending has no pointer '+JSON.stringify(e));
 const tru=await p.evaluate(()=>CASE.truth);
 e=await endWith({doer:tru.boss,boss:'none'},{clues:id==='s42'?['finger42']:id==='s41'?['hear41']:id==='s40'?['lamai40']:id==='s39'?['drum39']:id==='s38'?['who38']:id==='s37'?['who37']:id==='s19'?['shoeTom']:id==='s20'?['sixTimes']:id==='s26'?['bellPanel']:[]});ok(e.end!=='goat'&&e.tell.includes(NL[1]),id+' boss named without evidence: pointer to boss night '+JSON.stringify(e));
 e=await endWith({doer:tru.hand,boss:'none'},{clues:all});ok(e.tell.includes(NL[0]),id+' hand named: pointer only to hand night '+JSON.stringify(e));
 // empty: ไม่ได้ชี้ใคร
 await boot(id,'?norand=1'+(/^s(1[7-9]|[2-4]\d)$/.test(id)?'&nomg=1':''));const em=await p.evaluate(()=>{const S=__game.S;S.tells=[{d:3,w:CASE.truth.boss,t:2}];S.chatLog=[{d:2,ms:[['ton','x','20:41'],['del','ton','20:44','none']]}];S.pmLog=[{d:2,w:'ton',ms:[['ton','y','22:04'],['me','z','22:07']]}];Object.assign(S,{trust:5,slot:3,phase:'sleep',day:3});__game.render();document.querySelector('[data-a=sleep]').click();return {end:S.end&&S.end.id,tell:!!document.querySelector('.tellhint')}});
 ok(em.end==='empty'&&!em.tell,id+' empty ending no pointer '+JSON.stringify(em));
 console.log(`ok  (C) ${id} ตอนจบชี้คืนเฉพาะเมื่อเปิดเผยความจริง`);

 // ---------- สมุดคดีอ่านไลน์รอบล่าสุด ----------
 const bk=await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem(CASE.save+'_lastchat')||'null');__game.S.phase='intro';__game.render();document.querySelector('[data-a=menu]').click();document.querySelector('[data-a=book]').click();
   const b=document.querySelector(`[data-a=sheet][data-s=oldlog][data-id=${CASE.id}]`);if(!b)return {L:!!L,btn:0};b.click();return {L:!!L,btn:1,msgs:document.querySelectorAll('#sheet .msg').length}});
 ok(bk.btn&&bk.msgs>=1,id+' case book re-reads last chat '+JSON.stringify(bk));

 // ---------- เซฟจากรุ่นก่อน: กลางแชตกลุ่ม และกลางวัน ----------
 for(const k of OLD[id]?['chat','play']:[]){await p.goto(URL);await p.evaluate(({id,s})=>{localStorage.clear();localStorage.setItem('dormcase_cur',id);localStorage.setItem(({s1:'dormcase2',s2:'dormcase_s2',s3:'dormcase_s3'})[id],JSON.stringify(s))},{id,s:OLD[id][k]});await p.reload();
  const o=await p.evaluate(()=>{const S=__game.S,q=s=>[...document.querySelectorAll(s)].filter(b=>!b.disabled);const ph0=S.phase,d0=S.day;let g=0;
    while(g++<1400&&S.phase!=='end'){if(S.phase==='chat'){__chat('mediate');continue}if(S.phase==='node'){q('[data-a=pick]')[0].click();continue}if(S.phase==='dusk'){q('[data-a=dusk]')[0].click();continue}if(S.phase==='sleep'){q('[data-a=sleep]')[0].click();continue}
      if(S.phase==='accuse'){__fill({doer:CASE.suspects[0],boss:'none'});__submit();continue}
      if(document.querySelector('.talk')){q('[data-a=back]')[0].click();continue}document.querySelector('[data-tab=dorm]').click();const m=q('[data-a=mg]');m[m.length>2?2:0].click()}
    return {ph0,d0,end:S.end&&S.end.id,pm:Array.isArray(S.pmUsed),del:typeof S.del==='object'}});
  ok(o.ph0===k&&o.end&&o.pm&&o.del,id+' old '+k+' save plays to the end '+JSON.stringify(o))}
}

// ---------- ขนาดจอ: ปุ่มตอบแชตส่วนตัวและไลน์กลุ่มอยู่ในจอ ----------
for(const [W,H] of [[360,740],[420,800]]){const pg=await mk({viewport:{width:W,height:H}});
 for(const id of (process.env.EPS||'s1,s2,s3,s4'+S2E).split(',')){await boot(id,'?norand=1&pm=all',pg);
  const fit=await pg.evaluate(()=>{const S=__game.S,C=CASE.C,hb=Object.keys(C).filter(k=>C[k].hand||C[k].boss);const out=[];
    for(let d=2;d<=Math.min(6,CASE.days-1);d++){Object.assign(S,{day:d,slot:3,phase:'dusk',node:null,money:3000,trust:60,heat:48});S.flags.dead=0;S.clues=hb.slice(0,d);S.talk.ton=1;S.talk.keng=1;__game.render();document.querySelector('[data-a=dusk]').click();
      const btm=s=>Math.max(...[...document.querySelectorAll(s)].map(b=>b.getBoundingClientRect().bottom));
      const qb=document.querySelectorAll('[data-a=qans]').length?btm('[data-a=qans]'):0;document.querySelector('[data-a=qans]:not([disabled])')?.click();const dm=[...document.querySelectorAll('[data-a=dmans]')];if(dm.length)dm[dm.length-1].click();
      const cd=btm('[data-a=chatdone]');document.querySelector('[data-a=chatdone]').click();
      const pb=S.chat&&S.chat.pvOpen?btm('[data-a=pmans]'):0,c=document.querySelector('.chat'),wd=c?c.getBoundingClientRect().width:0; // คืนที่ไม่มีแชตส่วนตัว: ไปต่อเลย ไม่มีกล่องแชต
      if(!c&&(S.phase==='chat'||!document.querySelector('#main button:not([disabled])')))throw new Error('chat screen missing d'+d+' '+S.phase);
      out.push({d,qb,cd,pb,wd,H:innerHeight});__chat('mediate')}
    return out});
  const over=fit.filter(x=>x.qb>x.H||x.cd>x.H||x.pb>x.H||x.wd>480);
  ok(!over.length&&fit.some(x=>x.pb)&&fit.some(x=>x.wd),id+' '+W+'x'+H+' answers on screen '+JSON.stringify(over)+' pm '+fit.map(x=>x.pb?1:0).join(''));
  if(SP){await pg.evaluate(()=>{const S=__game.S;Object.assign(S,{day:3,slot:3,phase:'dusk',node:null,money:3000,trust:60,heat:48});S.chatUsed=[];__game.render();document.querySelector('[data-a=dusk]').click();document.querySelector('[data-a=qans]:not([disabled])')?.click();
      const dm=[...document.querySelectorAll('[data-a=dmans]')];if(dm.length)dm[dm.length-1].click();document.querySelector('[data-a=chatdone]').click()});await pg.waitForTimeout(150);await pg.screenshot({path:`${SP}/${id}_pm_${W}.png`})}
 }
 console.log(`ok  จอ ${W}x${H} ปุ่มตอบอยู่ในจอทุกคืน`)}

console.log('errors',errs.slice(0,5),'pass',pass,'fail',fail);await b.close();process.exit(fail||errs.length?1:0)})()
