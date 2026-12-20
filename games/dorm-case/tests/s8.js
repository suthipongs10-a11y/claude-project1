// node tests/s8.js  ตรวจกลไกของตอนที่ 8 (สองเส้นเวลา: สมุดเวรของลุงเพิ่ม กระดานเส้นเวลา)
// 1 หน้าสมุดเวรเปิดไม่ได้ถ้ายังไม่มีของที่โยงถึงวันนั้น (ปุ่มปิด บอกว่าขาดอะไร และเรียกตรงก็ไม่เปิด)
// 2 ของที่ปัจจุบันเจอเพิ่มตัวเลือกในหน้าที่ยังไม่อ่าน ตรงกับที่แผงบอก "ตัวเลือกใหม่ในสมุดเวรวันที่ N" ทุกข้อ
// 3 อ่านหน้าหนึ่งใช้หนึ่งช่วง (สองช่วงของลุงเพิ่มไม่กินเวลาเพิ่ม) อ่านซ้ำเห็นทางที่ข้ามไปหนึ่งทางพอดี แล้วปุ่มอ่านซ้ำหาย
// 4 หมุดบนกระดาน: ถูกไม่ใช้เวลา ผิดเสียหนึ่งช่วงและบอกว่าผิดตรงไหน (วันหรือที่) หมุดที่ยังไม่มีหลักฐานไม่ขึ้น
// 5 ป้ายบนปุ่มสมุดเวร อ่านซ้ำ และกระดาน ไม่บอกชื่อหลักฐานแถบสีที่ยังไม่ได้
// 6 ข้อสรุปสำคัญทุกข้อมีแหล่งที่ไม่พึ่งการจับโกหก อำนาจเจ้าของหอ เหตุสุ่ม หรือมินิเกม (ไฟล์ล้วน)
// 7 เซฟเก่าที่ไม่มีสถานะเส้นเวลาเปิดได้ อ่านสมุดเวรได้ และเปิดตอนนี้โหลดเฉพาะไฟล์ของตอนนี้
// 8 หน้าสมุดเวรใส่ skin-past (ซีเปีย ตราวันที่ แถบสองช่วงของลุงเพิ่ม) และกลับมาปัจจุบันแล้ว skin หาย ไลน์กลุ่มไม่ขึ้นระหว่างอยู่ในอดีต
const vm=require('vm'),fs=require('fs');
const {INPAGE}=require('./lib');
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'ok  ':'FAIL')+' '+m)};
const W={CASES:{}};vm.createContext(W);W.window=W;for(const f of ['case8.js','life8.js'])vm.runInContext(fs.readFileSync(f,'utf8'),W);
const K=W.CASES.s8,C=K.C,X=K.tl,KEY=Object.keys(C).filter(c=>C[c].boss||C[c].hand);
// ---------- 6 แหล่งที่ไม่พึ่งการจับโกหก (ไฟล์ล้วน) ----------
{const src={};const add=(c,w)=>[].concat(c||[]).forEach(x=>(src[x]=src[x]||[]).push(w));
 Object.entries(K.T).forEach(([w,a])=>a.forEach(st=>{['g','p'].forEach(k=>st[k]&&add(st[k][2]&&st[k][2].clue,'talk:'+w))}));
 K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0],'place:'+pl.id)));
 X.DAYS.forEach(d=>['a','b'].forEach(pt=>X.PD[d][pt].o.forEach(o=>add(o.r[1].clue,'log'+d+pt))));
 Object.entries(C).forEach(([c,v])=>v.re&&add(v.re.fx&&v.re.fx.clue,'re:'+c));
 const noSrc=Object.keys(C).filter(c=>!src[c]&&!['bikeNow','buyerCo','fireMan','chitDel'].includes(c));
 ok(!noSrc.length,'หลักฐานทุกชิ้นมีแหล่งในบทพูด สถานที่ สมุดเวร หรือการตรวจซ้ำ (ไม่นับฉากกลางคืน) '+noSrc.join(','));
 // ข้อสรุปห้าช่อง: ตัวเลือกที่ถูกของแต่ละช่องมีหลักฐานจาก from อย่างน้อยหนึ่งชิ้นที่มาจากสถานที่หรือสมุดเวร
 const T=K.concl.truth,cs=K.concl.keys.filter(k=>k!=='boss').map(k=>{const o=K.concl[k].find(x=>x.id===T[k]);const f=o.from.filter(c=>(src[c]||[]).some(s=>/^(place|log)/.test(s)));return k+':'+f.length});
 ok(cs.every(x=>+x.split(':')[1]>0),'ทุกช่องที่ถูกเปิดได้จากสถานที่หรือสมุดเวร ไม่ต้องจับโกหก '+cs.join(' '));
 const bp=KEY.filter(c=>C[c].boss&&(src[c]||[]).some(s=>/^(place|log)/.test(s))),hp=KEY.filter(c=>C[c].hand&&(src[c]||[]).some(s=>/^(place|log)/.test(s)));
 ok(bp.length>=K.need.boss+2&&hp.length>=K.need.hand+2,'หลักฐานแถบสีจากสถานที่หรือสมุดเวรเกินเกณฑ์ boss '+bp.length+'/'+K.need.boss+' hand '+hp.length+'/'+K.need.hand);
 // ห้าหน้า หน้าละสองช่วง ทุกช่วงมีอย่างน้อยสองทาง ตัวเลือกใหม่มี need ที่เป็นหลักฐานปัจจุบัน (ไม่ใช่ของในสมุดเวร)
 const pd=X.DAYS.map(d=>['a','b'].map(pt=>X.PD[d][pt].o.filter(o=>!o.need).length).join('/'));
 const nw=X.DAYS.flatMap(d=>['a','b'].flatMap(pt=>X.PD[d][pt].o.filter(o=>o.need).map(o=>d+':'+o.need.join('|'))));
 ok(X.DAYS.length===5&&pd.every(x=>x.split('/').every(n=>+n>=2))&&nw.length>=4&&nw.every(x=>!/:p1[2-6]/.test(x)),'ห้าหน้า ทุกช่วงมีสองทางขึ้นไป '+pd.join(' ')+' · ตัวเลือกใหม่ '+nw.length+' ข้อ '+nw.join(' '));
 const lies=Object.values(K.T).flat().filter(s=>s.lie).length,docs=Object.keys(C).filter(c=>C[c].doc).length,ppl=Object.keys(K.P).length;
 console.log(`     หลักฐาน ${Object.keys(C).length} คน ${ppl} สถานที่ ${K.PLACES.length} ตอนจบ ${Object.keys(K.ENDS).length} จับโกหก ${lies} ของจริงในแฟ้ม ${docs} มินิเกม ${K.mg.length} (${[...new Set(K.mg.map(m=>m.type))].join(',')}) ไลน์ ${K.chat.lines.length} ร้องเรียน ${K.chat.quarrels.length} แชตส่วนตัว ${K.chat.pm.length} ลบ ${K.chat.del.length} เรื่องส่วนตัว ${Object.keys(K.arcs).length}`);
 ok(Object.keys(C).length>=50&&ppl>=10&&K.PLACES.length>=8&&Object.keys(K.ENDS).length>=12&&lies>=6&&docs>=8&&K.mg.length===5&&new Set(K.mg.map(m=>m.type)).size===5,'จำนวนตามสูตรของตอน')}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900}});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));const URL='file://'+process.cwd()+'/index.html';
const boot=async(q,set,clues)=>{await p.goto(URL+(q||''));await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s8')});await p.reload();await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S;Object.assign(S,{node:null},s);S.flags={...(s.flags||{})};S.clues=c||[];localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload();await p.locator('[data-tab=dorm]').click({timeout:1500}).catch(()=>{})};
const actBtn=id=>p.evaluate(id=>{const b=document.querySelector(`[data-a=act][data-id=${id}]`);return b?{dis:b.disabled,t:b.innerText.replace(/\n/g,' / ')}:null},id);
// ---------- 1 หน้าที่ยังไม่มีของโยงถึงเปิดไม่ได้ ----------
await boot('?norand=1',{day:2,slot:0,phase:'play'},['logBook','tornStub']);
{const r=[];for(const d of X.DAYS){r.push([d,await actBtn('log'+d)])}
 const want=X.DAYS.map(d=>[d,d===12]);ok(r.every(([d,x],i)=>x&&x.dis!==want[i][1]),'มีแค่สมุดเวร: เปิดได้เฉพาะวันที่ 12 '+r.map(([d,x])=>d+(x&&!x.dis?'เปิด':'ปิด')).join(' '));
 ok(r.filter(([d])=>d!==12).every(([d,x])=>x.t.includes(X.PD[d].tw)),'ปุ่มที่ปิดบอกว่าขาดอะไร: '+r.find(([d])=>d===13)[1].t);
 const forced=await p.evaluate(()=>{const s0=__game.S.slot;document.querySelector('[data-a=act][data-id=log13]').disabled=false;document.querySelector('[data-a=act][data-id=log13]').click();return {ph:__game.S.phase,n:__game.S.node,ds:__game.S.slot-s0}});
 ok(forced.ph==='play'&&!forced.n&&forced.ds===0,'กดปุ่มที่ปิดโดยตรงก็ไม่เปิดหน้า 13 '+JSON.stringify(forced))}
// ไม่มีสมุดเวร: ไม่มีปุ่มสมุดเวรเลย แผงบอกว่าสมุดยังอยู่ในห้องเก็บของ
await boot('?norand=1',{day:1,slot:0,phase:'play'},[]);
{const r=await p.evaluate(()=>({acts:document.querySelectorAll('[data-a=act]').length,panel:(document.querySelector('.foep')||{}).innerText||''}));ok(r.acts===0&&r.panel.includes('ห้องเก็บของ'),'ยังไม่มีสมุดเวร: ไม่มีปุ่ม แผงบอกที่หา')}
// ---------- 2 ตัวเลือกใหม่ ----------
{const cases=X.DAYS.flatMap(d=>['a','b'].flatMap(pt=>X.PD[d][pt].o.filter(o=>o.need).map(o=>({d,pt,o:o.id,need:o.need[0],l:o.l}))));const out=[];
 for(const x of cases){const trig=X.PD[x.d].trig[0];
   await boot('?norand=1',{day:3,slot:0,phase:'play'},['logBook',trig]);const before=await p.evaluate(d=>(document.querySelector('.foep')||{}).innerText.includes('ตัวเลือกใหม่ในสมุดเวรวันที่ '+d),x.d);
   await boot('?norand=1',{day:3,slot:0,phase:'play'},['logBook',trig,x.need]);
   const r=await p.evaluate(x=>{const pan=(document.querySelector('.foep')||{}).innerText||'',ab=document.querySelector(`[data-a=act][data-id=log${x.d}]`);const at=ab?ab.innerText:'';
     ab.click();let seen=[...document.querySelectorAll('[data-a=pick]')].map(b=>b.innerText);
     if(x.pt==='b'){document.querySelector('[data-a=pick]').click();seen=[...document.querySelectorAll('[data-a=pick]')].map(b=>b.innerText)}
     return {pan:pan.includes('ตัวเลือกใหม่ในสมุดเวรวันที่ '+x.d),act:at.includes('ตัวเลือกใหม่ในสมุดเวรวันที่ '+x.d),opt:seen.some(t=>t.startsWith('ตัวเลือกใหม่: '+x.l))}},x);
   out.push({...x,before,...r})}
 ok(out.every(x=>!x.before&&x.pan&&x.act&&x.opt),'ของปัจจุบันเพิ่มตัวเลือกที่แผงและปุ่มประกาศไว้ ทุกข้อ: '+out.map(x=>x.d+x.pt+':'+x.o+(x.pan&&x.act&&x.opt&&!x.before?'':' FAIL'+JSON.stringify(x))).join(' '))}
// ---------- 3 อ่านหนึ่งหน้า หนึ่งช่วง · อ่านซ้ำหนึ่งทาง ----------
await boot('?norand=1',{day:2,slot:0,phase:'play'},['logBook','wiraPen','deedCopy']);
{const r=await p.evaluate(()=>{const S=__game.S,s0=S.slot,c0=S.clues.length;document.querySelector('[data-a=act][data-id=log12]').click();
   const sk1=document.body.classList.contains('skin-past'),stamp=(document.querySelector('.stampmark')||{}).textContent||'',hud=document.querySelector('#stats').innerText,chip=document.querySelector('#chip').textContent,pip=document.querySelectorAll('#pips i').length;
   const mid=S.slot;document.querySelector('[data-a=pick]').click();const mid2=S.slot,sk2=document.body.classList.contains('skin-past');document.querySelector('[data-a=pick]').click();
   const back=!document.body.classList.contains('skin-past')&&S.phase==='node';const txt=document.querySelector('#main').innerText;document.querySelector('[data-a=pick]').click();
   return {ds:S.slot-s0,mid:mid-s0,mid2:mid2-s0,sk1,sk2,back,stamp,hud:hud.includes('ลุงเพิ่ม')&&hud.includes('1</b>/2'.replace(/<\/?b>/g,'')),chip,pip,got:S.clues.length-c0,rd:CASE.tl.TL(S).rd,phase:S.phase,txt}});
 ok(r.ds===0&&r.mid===0&&r.mid2===0&&r.got===2&&r.rd[12]===1,'อ่านหน้า 12: สองช่วงของลุงเพิ่ม ได้หลักฐานสองชิ้น ไม่ใช้ช่วงของวันนี้ '+JSON.stringify({ds:r.ds,got:r.got}));
 const l13=await actBtn('log13');ok(l13&&l13.dis&&/พรุ่งนี้/.test(l13.t),'อ่านได้วันละหน้า: หน้า 13 เปิดแล้วแต่รอพรุ่งนี้ '+(l13&&l13.t));
 ok(r.sk1&&r.sk2&&r.back&&/มีนาคม 2549/.test(r.stamp)&&/2549/.test(r.chip)&&r.pip===2&&r.hud,'หน้าในอดีตใส่ skin-past ตรา “'+r.stamp+'” ชิป “'+r.chip+'” แถบลุงเพิ่ม · กลับมาปัจจุบันแล้ว skin หาย');
 ok(/ยี่สิบปีผ่านไป/.test(r.txt),'ฉากกลับมาปัจจุบันบอกว่าของที่ลุงเพิ่มเห็นวันนี้อยู่ที่ไหน');
 const sk=await p.evaluate(()=>CASE.tl.skipped(__game.S,12).length);
 const re=await actBtn('re12');ok(re&&!re.dis&&re.t.includes('อ่านซ้ำ เห็นบรรทัดที่ข้ามไป')&&re.t.includes(String(sk)),'ปุ่มอ่านซ้ำขึ้นพร้อมจำนวนทางที่ข้ามไป '+(re&&re.t));
 const r2=await p.evaluate(()=>{const S=__game.S,s0=S.slot,c0=[...S.clues];document.querySelector('[data-a=act][data-id=re12]').click();const n=document.querySelectorAll('[data-a=pick]').length;
   const lbl=[...document.querySelectorAll('[data-a=pick] small')].map(x=>x.textContent);document.querySelector('[data-a=pick]').click();
   return {n,lbl,ds:S.slot-s0,got:S.clues.filter(c=>!c0.includes(c)),re:CASE.tl.TL(S).re[12],btn:!!document.querySelector('[data-a=act][data-id=re12]')}});
 ok(r2.n===sk&&r2.got.length===1&&r2.re&&!r2.btn&&r2.ds===1,'อ่านซ้ำ: เลือกได้ '+r2.n+' ทาง ได้หนึ่งบรรทัด ('+r2.got.join(',')+') ใช้หนึ่งช่วง แล้วปุ่มหาย');
 ok(r2.lbl.every(t=>t.includes('อ่านซ้ำ เห็นบรรทัดที่ข้ามไป')),'ป้ายอ่านซ้ำ: '+r2.lbl[0])}
// ไลน์กลุ่มไม่ขึ้นระหว่างอยู่ในอดีต: อ่านหน้าตอนช่วงสุดท้าย กลับมาแล้วยังอยู่ช่วงเดิม
await boot('?norand=1',{day:2,slot:2,phase:'play'},['logBook']);
{const r=await p.evaluate(()=>{const S=__game.S;document.querySelector('[data-a=act][data-id=log12]').click();const a=S.phase;document.querySelector('[data-a=pick]').click();const b2=S.phase;document.querySelector('[data-a=pick]').click();const c=S.phase;document.querySelector('[data-a=pick]').click();return [a,b2,c,S.phase,S.slot]});
 ok(r[0]==='node'&&r[1]==='node'&&r[2]==='node'&&r[3]==='play'&&r[4]===2,'อ่านหน้าตอนช่วงสุดท้าย: ไม่มีไลน์กลุ่มระหว่างอยู่ในอดีต กลับมาแล้วยังเป็นช่วงเดิม '+r.join('→'))}
// ---------- 4 หมุดบนกระดาน ----------
await boot('?norand=1',{day:3,slot:0,phase:'play'},['logBook','kaewStroke','phoneLog','caseFile']);
{const openB=async()=>{await p.evaluate(()=>{const c=document.querySelector('#sheet.on button[data-a=close]');if(c)c.click()});await p.locator('[data-tab=dorm]').click();await p.locator('[data-a=sheet][data-s=tl]').click()};await openB();
 const shown=await p.evaluate(()=>[...document.querySelectorAll('#sheet [data-k=pin]')].map(b=>b.dataset.p));
 ok(shown.includes('stroke')&&shown.includes('call')&&shown.includes('fall')&&!shown.includes('sign')&&!shown.includes('tear'),'หมุดขึ้นเฉพาะเรื่องที่มีหลักฐาน: '+shown.join(','));
 const pin=async(id,d,at)=>{await p.locator(`#sheet [data-k=sd][data-p=${id}][data-v="${d}"]`).click();await p.locator(`#sheet [data-k=sa][data-p=${id}][data-v=${at}]`).click();
   return p.evaluate(id=>{const S=__game.S,s0=S.slot;document.querySelector(`#sheet [data-k=pin][data-p=${id}]`).click();return {ds:S.slot-s0,pin:!!CASE.tl.TL(S).pin[id],t:S.last&&S.last.text,title:S.last&&S.last.title}},id)};
 const good=await pin('stroke','3','clinic');ok(good.ds===0&&good.pin,'หมุดถูกไม่ใช้เวลา '+JSON.stringify(good).slice(0,120));
 await openB();const wd=await pin('call','15','oldoff');ok(wd.ds===1&&!wd.pin&&/วันไม่ตรง/.test(wd.t)&&/ถูกแล้ว/.test(wd.t),'หมุดผิดวัน: เสียหนึ่งช่วง บอกว่าวันผิด ที่ถูก: '+wd.t);
 await openB();const wa=await pin('call','16','station');ok(wa.ds===1&&!wa.pin&&/วันถูกแล้ว/.test(wa.t)&&/ไม่ได้อยู่ที่/.test(wa.t),'หมุดผิดที่: เสียหนึ่งช่วง บอกว่าวันถูกแต่ที่ผิด: '+wa.t);
 await boot('?norand=1',{day:3,slot:0,phase:'play'},['logBook','kaewStroke','phoneLog','caseFile']);await openB();
 const g1=await pin('call','16','oldoff');await openB();const g2=await pin('fall','16','stairw');const gap=await p.evaluate(()=>__game.S.clues.includes('tlGap'));
 ok(g1.ds===0&&g2.ds===0&&gap&&/มาก่อนเวลาที่มีคนโทรแจ้ง/.test(g2.t),'สองหมุดคืนวันที่ 16 วางคู่กัน: ได้ “สิบสามนาที” โดยไม่ใช้เวลา');
 const dis=await p.evaluate(()=>{const c=document.querySelector('#sheet.on button[data-a=close]');if(c)c.click();const S=__game.S;S.phase='play';S.slot=3;__game.render();document.querySelector('[data-tab=dorm]').click();const b=document.querySelector('[data-a=sheet][data-s=tl]');if(!b)return 'none';b.click();const xs=[...document.querySelectorAll('#sheet [data-k=sd]')];return xs.length&&xs.every(x=>x.disabled)?'ro':'open'});
 ok(dis==='ro','ครบสามช่วงแล้วกระดานอ่านได้อย่างเดียว '+dis)}
// ---------- 5 ป้ายไม่บอกชื่อหลักฐานแถบสีที่ยังไม่ได้ ----------
{const leak=await p.evaluate(KEY=>{const out=[];const S=__game.S;{const c=document.querySelector('#sheet.on button[data-a=close]');if(c)c.click()}S.clues=['logBook','deedCopy','saiRoom','kaewStroke','caseFile','wiraPen','archiveLine','boardOld','hospRec','phoneLog'];S.phase='play';S.slot=0;__game.render();
   const T=KEY.filter(c=>!S.clues.includes(c)).map(c=>CASE.C[c].t);const chk=(where,txt)=>T.forEach(t=>{if(txt.includes(t))out.push(where+':'+t)});
   document.querySelector('[data-tab=dorm]').click();chk('dorm',document.querySelector('#main').innerText);
   for(const d of CASE.tl.DAYS){S.tl={};S.phase='play';S.slot=0;__game.render();document.querySelector('[data-tab=dorm]').click();const b=document.querySelector(`[data-a=act][data-id=log${d}]`);if(!b||b.disabled)continue;b.click();
     chk('p'+d+'a',document.querySelector('#main').innerText.split('\n').filter(l=>!/^(เช้า|ค่ำ) ·/.test(l)).map(l=>l).join('\n').replace(/[\s\S]*?(?=ยกน้ำ|ขับรถ|ไปถ่าย|เอาปิ่นโต|ปีนขึ้น|ออกไป|อยู่หอ|แอบดู|ไปตลาด|ถาม|ช่วย|ดู|ตามไป)/,''));
     document.querySelector('[data-a=pick]').click();chk('p'+d+'b-labels',[...document.querySelectorAll('[data-a=pick]')].map(x=>x.innerText).join('\n'))}
   S.phase='play';S.slot=0;__game.render();document.querySelector('[data-tab=dorm]').click();document.querySelector('[data-a=sheet][data-s=tl]').click();chk('board',document.querySelector('#sheet').innerText);return out},KEY);
 ok(!leak.length,'ปุ่มสมุดเวร หน้าในอดีต และกระดานไม่บอกชื่อหลักฐานแถบสีที่ยังไม่ได้ '+leak.slice(0,4).join(' | '))}
// ---------- 7 เซฟเก่าและไฟล์เฉพาะตอน ----------
{const q=await b.newPage();await q.addInitScript(INPAGE);const e2=[];q.on('pageerror',e=>e2.push(e.message));const got=[];q.on('request',x=>{const m=/\/(case|life)(\d+)\.js/.exec(x.url());if(m)got.push(m[1]+m[2])});
  await q.goto(URL);await q.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s8');
    localStorage.setItem('dormcase_s8',JSON.stringify({v:2,phase:'play',day:3,slot:0,money:2500,trust:55,heat:10,cond:60,clues:['logBook','nuanDeed','deedCopy'],flags:{},talk:{nuan:1},place:{store:1,archive:1},seed:9}))});got.length=0;await q.reload();
  await q.waitForFunction(()=>window.__game&&__game.S);await q.locator('[data-tab=dorm]').click();
  const r=await q.evaluate(()=>({id:CASE.id,d:__game.S.day,hud:document.querySelector('#stats').innerText.includes('สมุดเวร'),panel:!!document.querySelector('.foep')}));
  await q.locator('[data-a=act][data-id=log13]').click();for(let i=0;i<3;i++)await q.locator('[data-a=pick]').first().click();
  const t=await q.evaluate(()=>({rd:CASE.tl.TL(__game.S).rd,ph:__game.S.phase,s:__game.S.slot}));
  await q.locator('[data-a=sheet][data-s=tl]').click();const sh=await q.evaluate(()=>document.querySelector('#sheet').innerText.includes('2549'));
  ok(r.id==='s8'&&r.d===3&&r.hud&&r.panel&&t.rd[13]===1&&t.s===0&&sh&&!e2.length,'เซฟที่ไม่มีสถานะเส้นเวลาเปิดได้ วันที่ '+r.d+' อ่านหน้า 13 ได้ กระดานเปิดได้ '+e2.slice(0,2));
  ok(got.length&&got.every(g=>g.endsWith('8')),'เปิดตอนที่ 8 โหลดเฉพาะไฟล์ของตอนนี้ '+got.join(','));await q.close()}
ok(!errs.length,'ไม่มีข้อผิดพลาดในหน้า '+errs.slice(0,3));
console.log('fail',bad);await b.close();process.exit(bad?1:0)})();
