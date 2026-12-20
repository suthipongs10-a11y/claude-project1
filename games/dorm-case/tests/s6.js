// node tests/s6.js  ตรวจกลไกของตอนที่ 6 (เขารู้ตัวและตอบโต้ทุกคืน)
// 1 ท่าของเขามาจากเมล็ดกับสถานะเท่านั้น ท่าที่ประกาศตอนเช้าคือท่าที่ทำจริงตอนกลางคืน
// 2 ตั้งรับได้จริงทุกท่าที่บอกว่าตั้งรับได้ (และท่าที่บอกว่ากันไม่ได้ก็กันไม่ได้)
// 3 ที่ที่ถูกเก็บกวาดหายตรงกับป้ายเตือน ไม่มากไม่น้อย ถ่ายรูปไว้แล้วไม่หาย
// 4 บอกตำรวจหรือเก็บเงียบก็ถึงจบดีที่สุด และถึงได้โดยไม่จับโกหก ไม่ใช้อำนาจ ไม่พึ่งเหตุสุ่มหรือมินิเกม (รัน route_s6.js สามทาง)
// 5 ทุกปุ่มมีป้าย ไม่มีป้ายหรือคำประกาศไหนบอกชื่อหลักฐานสำคัญหรือที่ซ่อนข้อมูลของฝ้าย
// 6 ข้อสรุปสำคัญทุกข้อมีแหล่งที่ไม่พึ่งโกหก อำนาจ หรือเหตุสุ่ม (ไฟล์ล้วน)  7 เซฟเก่าที่ยังไม่มีสถานะฝ่ายเขาเปิดได้ โหลดเฉพาะไฟล์ตอนนี้
const vm=require('vm'),fs=require('fs'),cp=require('child_process');
const {INPAGE,TRUE}=require('./lib');
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'ok  ':'FAIL')+' '+m)};
// ---------- 6 (ไฟล์ล้วน) ----------
const W={CASES:{}};vm.createContext(W);W.window=W;for(const f of ['case6.js','life6.js'])vm.runInContext(fs.readFileSync(f,'utf8'),W);
const K=W.CASES.s6,C=K.C;
const MOCK={day:3,slot:0,trust:80,heat:0,money:3000,cond:60,clues:[],flags:{},stk:{pk:20},place:{},talk:{},sub:{},arcR:{},ally:0,today:{}};
const fxc=f=>f&&f.clue?[].concat(f.clue):[];
const SRC={};const add=(c,how)=>[].concat(c).forEach(x=>(SRC[x]=SRC[x]||[]).push(how));
K.PLACES.forEach(p=>p.steps.forEach((st,i)=>{const r=Array.isArray(st)?st:st.r;add(r[0],'ins:'+p.id+':'+i)}));
Object.entries(K.T).forEach(([w,a])=>a.forEach((st,i)=>{['g','p'].forEach(k=>st[k]&&add(fxc(st[k][2]),'talk:'+w+':'+i+k))}));
Object.entries(K.N).forEach(([id,f])=>{if(id.startsWith('f_')||id==='nx')return;let n;try{n=typeof f==='function'?f(MOCK):f}catch(e){return}(n.choices||[]).forEach(c=>{let r=c.r;try{if(typeof r==='function')r=r(MOCK)}catch(e){return}add(fxc(r&&r[1]),'node:'+id)})});
K.acts.forEach(a=>{try{add(fxc(a.r(JSON.parse(JSON.stringify(MOCK)))[1]),'act:'+a.id)}catch(e){}});
Object.keys(C).forEach(c=>C[c].re&&!C[c].re.planted&&add(fxc(C[c].re.fx),'re:'+c));
// มินิเกมข้ามได้ทุกอัน ของที่ได้จากชนะไม่นับเป็นแหล่ง
const clean=c=>(SRC[c]||[]).length>0;
const BOSS=Object.keys(C).filter(c=>C[c].boss&&clean(c)),HAND=Object.keys(C).filter(c=>C[c].hand&&clean(c));
ok(BOSS.length>=6,`มัดถึงตัวเขา: หลักฐานทางปกติ ${BOSS.length} ชิ้น (ต้อง 4) ${BOSS.join(',')}`);
ok(HAND.length>=6,`หักที่อยู่ปลอม: หลักฐานทางปกติ ${HAND.length} ชิ้น (ต้อง 4) ${HAND.join(',')}`);
for(const c of ['rawData','mukTest','mukCall','mukAlone','tleHelp','tleLog'])ok(clean(c),`${c} ได้จากทางปกติ: ${(SRC[c]||[]).join(' ')}`);
K.concl.keys.forEach(k=>{if(k==='boss')return;const o=K.concl[k].find(x=>x.id===K.concl.truth[k]);ok([].concat(o.from).some(clean),`ช่อง ${k} คำตอบที่ถูกเปิดได้จาก ${[].concat(o.from).filter(clean).join(',')}`)});
// ป้ายและคำประกาศไม่บอกชื่อหลักฐานสำคัญหรือที่ซ่อน
const KEYT=Object.keys(C).filter(c=>C[c].boss||C[c].hand).map(c=>C[c].t).filter(t=>t.length>=4);
const HIDE=['ตู้ฝากพัสดุ','ช่อง 12','1710','ข้อมูลดิบ'];
const MVT=Object.entries(K.moves).flatMap(([k,m])=>[['a:'+k,m.a],['p:'+k,m.p]]);
const ACT=K.acts.map(a=>['act:'+a.id,a.l+' '+(typeof a.s==='function'?a.s(MOCK):a.s)]);
const leakT=[...MVT,...ACT].filter(([,t])=>KEYT.some(w=>t.includes(w))||HIDE.some(w=>t.includes(w))).map(x=>x[0]);
ok(!leakT.length,'คำประกาศท่าของเขาและปุ่มตั้งรับไม่บอกชื่อหลักฐานสำคัญหรือที่ซ่อน '+leakT.join(' '));
ok(MVT.filter(x=>x[0].startsWith('a:')).every(x=>x[1])&&K.acts.every(a=>a.s),'ทุกท่ามีคำประกาศ ทุกปุ่มตั้งรับมีป้าย');
(async()=>{
const {chromium}=require('playwright');const b=await chromium.launch();
const p=await b.newPage({viewport:{width:360,height:740}});await p.addInitScript(INPAGE);const errs=[];p.on('pageerror',e=>errs.push(e.message));
const URL='file://'+process.cwd()+'/index.html';
const boot=async(q,set,clues)=>{await p.goto(URL+q);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s6')});await p.reload();await p.waitForFunction(()=>window.__game&&__game.S);
  await p.click('[data-a=start]');if(set)await p.evaluate(([s,c])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,...s});S.flags={...(s.flags||{})};S.clues=c||[];localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload();await p.waitForFunction(()=>window.__game&&__game.S)};
const tab=t=>p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{});
// คืนหนึ่งผ่านหน้าจอจริง: ไลน์กลุ่ม ฉากกลางคืน (เลือกข้อสุดท้ายที่กดได้ เพื่อไม่ไปรับซอง) แล้วนอน
const night=async()=>{await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';__game.render()});await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
  for(let i=0;i<6&&await p.evaluate(()=>__game.S.phase==='node');i++){const bs=p.locator('[data-a=pick]:not([disabled])');const n=await bs.count();if(!n)break;await bs.nth(n-1).click()}
  const w=p.locator('button:not([disabled])',{hasText:'รอให้เช้า'}).first();if(await w.count())await w.click();else await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});
  // ฉากเช้า: เลือกข้อสุดท้ายที่กดได้ (ไม่มีข้อไหนเปลี่ยนท่าที่ประกาศไว้แล้ว)
  for(let i=0;i<4&&await p.evaluate(()=>__game.S.phase==='node');i++){const bs=p.locator('[data-a=pick]:not([disabled])');const n=await bs.count();if(!n)break;await bs.nth(n-1).click()}};
// ---------- 1 ท่าที่ประกาศคือท่าที่ทำ และมาจากเมล็ดกับสถานะ ----------
const READ=['routine','habit'];
const seq=async seed=>{await boot('?norand=1&seed='+seed,{day:1,slot:0},[...READ,'jamShoes','tleStory','mukStory']);const out=[],bad1=[];
  for(let d=1;d<=5;d++){await p.evaluate(d=>{const S=__game.S;S.stk.pk=15+d*12;S.trust=70;__game.render()},d);await tab('dorm');
    const ann=await p.evaluate(()=>{const S=__game.S,f=CASE.foe(S),k=f.next||(S.day===1?CASE.firstMove(S):null);return {k,txt:document.querySelector('.foep')?.innerText||'',a:k&&CASE.moves[k].a,again:S.day>1?CASE.pickNext({...S,day:S.day-1})===null:0}});
    if(!ann.k||!ann.txt.includes(ann.a))bad1.push('day '+d+' panel does not name '+ann.k);
    await night();const got=await p.evaluate(()=>{const l=CASE.foe(__game.S).log;return l[l.length-1]});
    if(!got||got.k!==ann.k)bad1.push('day '+d+' announced '+ann.k+' did '+(got&&got.k));out.push(ann.k)}
  return {s:out.join(','),bad:bad1}};
const r1=await seq(1),r1b=await seq(1),others=[];for(const s of [2,3,5,8])others.push(await seq(s));
ok(!r1.bad.length&&others.every(x=>!x.bad.length),'ท่าที่ประกาศตอนเช้าคือท่าที่ทำตอนกลางคืน '+[r1,...others].flatMap(x=>x.bad).slice(0,4).join(' | '));
ok(r1.s===r1b.s,'เมล็ดเดียวกัน สถานะเดียวกัน ได้ลำดับท่าเดียวกัน '+r1.s);
ok(others.some(x=>x.s!==r1.s),'เมล็ดต่างกันสลับท่าได้ '+[r1.s,...others.map(x=>x.s)].join(' / '));
// pickNext เป็นฟังก์ชันล้วน: เรียกซ้ำไม่เปลี่ยนสถานะ
{const r=await p.evaluate(()=>{const S=__game.S,a=JSON.stringify(S),k1=CASE.pickNext(S),k2=CASE.pickNext(S);return {same:k1===k2,pure:JSON.stringify(S)===a}});ok(r.same&&r.pure,'เลือกท่าคืนถัดไปซ้ำได้ผลเดิมและไม่แตะสถานะ')}
// ---------- 2 ตั้งรับได้จริง ----------
const SET={
 letter:{s:{flags:{told:1}},pre:{flags:{modLog:1}}},
 charm:{s:{},pre:{post:1}},
 tidy:{s:{},pre:{shot:'r203'}},
 complain:{s:{pk:30},pre:{flags:{callAunt:1}}},
 retract:{s:{pk:35,clues:['jamShoes']},pre:{flags:{warnJam:1}}},
 scare:{s:{pk:45,clues:['tleStory']},pre:{flags:{tleSafe:1}}},
 fac:{s:{pk:35,place:{faculty:1}},pre:{shot:'faculty'}},
 study:{s:{pk:45},pre:{done:'study'}},
 car:{s:{pk:40,place:{carpark:1}},pre:{shot:'carpark'}},
 pull:{s:{pk:55},pre:{flags:{mukTea:1}}},
 hunt:{s:{pk:75,day:4},pre:{flags:{decoyed:1}}},
 turn:{s:{pk:65,day:4,trust:60},pre:{post:1}},
 money:{s:{pk:50},pre:null},dinner:{s:{pk:60},pre:null},wait:{s:{},pre:null}};
const pre=await p.evaluate(SET=>{const out=[];const base=()=>{const S=JSON.parse(JSON.stringify(__game.S));Object.assign(S,{day:3,slot:3,trust:70,heat:0,clues:[],flags:{},place:{},today:{clues:[]},stk:{pk:5}});S.foe=null;return S};
  for(const [k,x] of Object.entries(SET)){for(const on of [0,1]){if(on&&!x.pre)continue;const S=base();const s=x.s;if(s.pk)S.stk.pk=s.pk;if(s.day)S.day=s.day;if(s.trust)S.trust=s.trust;if(s.clues)S.clues=s.clues.slice();if(s.place)S.place={...s.place};Object.assign(S.flags,s.flags||{});
    const f=CASE.foe(S);const okNow=CASE.moves[k].ok(S);
    if(on){const q=x.pre;Object.assign(S.flags,q.flags||{});if(q.post)f.pre.push('post'+S.day);if(q.shot)f.shot.push(q.shot);if(q.done)S.place[q.done]=CASE.PLACES.find(z=>z.id===q.done).steps.length}
    const preNow=CASE.moves[k].pre(S);f.next=k;const r=CASE.nightly(S,{apply:()=>''});const l=f.log[f.log.length-1];
    out.push({k,on,okNow,preNow,b:l.b,done:l.k,cl:Object.keys(S.flags).filter(z=>z.startsWith('cl_')),txt:r.cards[0].text.slice(0,60),end:r.end||null})}}
  return out},SET);
const pbad=pre.filter(x=>x.done!==x.k||(x.k!=='study'||!x.on)&&!x.okNow||!!x.on!==x.preNow||x.b!==x.on||(x.on&&x.cl.length)).map(x=>JSON.stringify(x));
ok(!pbad.length,'ทุกท่าที่ตั้งรับได้ เมื่อตั้งรับแล้วถูกกันจริง และเมื่อไม่ตั้งรับก็ทำได้จริง '+pbad.slice(0,3).join(' | '));
console.log('     '+pre.map(x=>x.k+(x.on?'(กัน)':'')+':'+(x.b?'กันได้':'ทำได้')+(x.cl.length?' เก็บ '+x.cl.join(','):'')).join(' · '));
ok(['money','dinner','wait'].every(k=>pre.find(x=>x.k===k&&!x.on).preNow===false),'ท่าที่บอกว่ากันไม่ได้ (ซองเงิน มื้อเย็น รอ) กันไม่ได้จริง');
ok(pre.find(x=>x.k==='turn'&&!x.on).end===null,'หันตึกตอนความไว้ใจ 60 ไม่จบเกม');
// ---------- 3 ที่ที่ถูกเก็บกวาดหายตรงป้าย ----------
const ZMV={r203:'tidy',study:'study',carpark:'car',faculty:'fac'};
for(const [z,k] of Object.entries(ZMV))for(const v of [0,1]){
  await boot('?norand=1&seed=1',{day:3,slot:0,trust:70,stk:{pk:60},place:{[z]:v}},[...READ,'pakinTalk','jamShoes','phumSaw','footprints','typedNote','jamTrunk','momChat','futurePlans','deskCleared']);
  await p.evaluate(k=>{const f=CASE.foe(__game.S);f.next=k;__game.render()},k);await tab('dorm');
  const w=await p.evaluate(z=>{const S=__game.S,pl=CASE.PLACES.find(x=>x.id===z),t=pl.warn(S),m=/(\d+) อย่างจะหายไป/.exec(t||''),btn=document.querySelector(`[data-a=ins][data-id=${z}]`);
    return {t,n:m?+m[1]:-1,left:CASE.leftCl(S,z),shown:!!btn&&btn.innerText.includes(t)}},z);
  await night();
  const a=await p.evaluate(z=>{const S=__game.S,pl=CASE.PLACES.find(x=>x.id===z),from=S.place[z]||0;
    const gone=pl.steps.slice(from).filter(s=>!Array.isArray(s)&&s.gone&&s.gone(S)).length,keep=pl.steps.slice(from).filter(s=>Array.isArray(s)||!s.gone||!s.gone(S)).length;
    return {gone,keep,flag:!!S.flags['cl_'+z],log:CASE.foe(S).log.slice(-1)[0]}},z);
  ok(w.n>0&&w.n===w.left&&w.shown&&a.gone===w.n&&a.log.k===k,`${z} (ตรวจไปแล้ว ${v} ขั้น): ป้ายเตือน “${w.t}” หายจริง ${a.gone} อย่าง เหลือ ${a.keep} ขั้นที่ยังตรวจได้`);
  // ถ่ายรูปหรือสำรองไว้: ไม่หาย
  if(z!=='study'){await boot('?norand=1&seed=1',{day:3,slot:0,trust:70,stk:{pk:60},place:{[z]:v}},[...READ,'pakinTalk','jamTrunk','momChat','futurePlans','deskCleared']);
    await p.evaluate(([k,z])=>{const f=CASE.foe(__game.S);f.next=k;f.shot.push(z);__game.render()},[k,z]);const t=await p.evaluate(z=>CASE.PLACES.find(x=>x.id===z).warn(__game.S),z);await night();
    const g=await p.evaluate(z=>{const S=__game.S,pl=CASE.PLACES.find(x=>x.id===z);return pl.steps.slice(S.place[z]||0).filter(s=>!Array.isArray(s)&&s.gone&&s.gone(S)).length},z);
    ok(g===0&&/ถ่ายรูป/.test(t),`${z} ถ่ายรูปไว้แล้ว ป้ายบอก “${t}” และไม่มีอะไรหาย`)}}
// ป้ายเตือนขึ้นเฉพาะเมื่ออ่านเขาออกครบ 2 อย่าง
await boot('?norand=1&seed=1',{day:3,slot:0,stk:{pk:60}},[]);
{const t=await p.evaluate(()=>{const f=CASE.foe(__game.S);f.next='tidy';return CASE.PLACES.find(x=>x.id==='r203').warn(__game.S)});ok(!t,'ยังอ่านเขาไม่ออก: ไม่มีป้ายเตือนว่าที่ไหนจะถูกเก็บ (ต้องเดาเอง)')}
// ---------- 5 ป้ายปุ่มบนหน้าจอ ----------
let unl=[],leak=[];
for(const [d,cl] of [[1,[]],[2,['jamShoes','routine','noteVoice']],[4,['jamShoes','routine','momChat','mukStory','tleStory','clipPage']]]){await boot('?norand=1&seed=1',{day:d,slot:0},cl);
  for(const t of ['dorm','people','file']){await tab(t);const L=await p.evaluate(()=>[...document.querySelectorAll('#main button,#stats button')].filter(b=>b.offsetParent).map(b=>({t:b.innerText.trim(),a:b.dataset.a})));
    const txt=await p.evaluate(()=>document.querySelector('#main').innerText);
    L.forEach(x=>{if(!x.t)unl.push(t+':'+x.a);if(!['doc','sheet','recheck','cl'].includes(x.a))KEYT.forEach(k=>{if(x.t.includes(k))leak.push(x.t.slice(0,40)+' ⊃ '+k)})});
    ['ช่อง 12','1710','ข้อมูลดิบ'].forEach(w=>{if(!cl.includes('momChat')&&txt.includes(w))leak.push(t+' day '+d+' shows '+w)})}}
ok(!unl.length,'ทุกปุ่มมีป้าย '+unl.slice(0,5).join(' '));ok(!leak.length,'ไม่มีป้ายปุ่มไหนบอกชื่อหลักฐานสำคัญหรือที่ซ่อน '+leak.slice(0,3).join(' | '));
// ---------- 7 เซฟเก่า (ไม่มีสถานะฝ่ายเขา) และไฟล์เฉพาะตอน ----------
{const q=await b.newPage();await q.addInitScript(INPAGE);const e2=[];q.on('pageerror',e=>e2.push(e.message));const got=[];q.on('request',x=>{const m=/\/(case|life)(\d+)\.js/.exec(x.url());if(m)got.push(m[1]+m[2])});
  await q.goto(URL);await q.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s6');
    localStorage.setItem('dormcase_s6',JSON.stringify({v:2,phase:'play',day:3,slot:1,money:2500,trust:55,heat:10,cond:60,clues:['jamShoes','routine'],flags:{silent:1},talk:{jam:2},place:{},seed:9}))});got.length=0;await q.reload();
  await q.waitForFunction(()=>window.__game&&__game.S);const r=await q.evaluate(()=>({id:CASE.id,d:__game.S.day,pk:CASE.pkOf(__game.S),hud:document.querySelector('#stats').innerText.includes('เขารู้'),panel:!!document.querySelector('.foep')}));
  ok(r.id==='s6'&&r.d===3&&r.hud&&!e2.length,'เซฟที่ยังไม่มีสถานะฝ่ายเขาเปิดได้ วันที่ '+r.d+' แถบเขารู้ '+r.pk+' '+e2.slice(0,2));
  ok(got.length&&got.every(g=>g.endsWith('6')),'เปิดตอนที่ 6 โหลดเฉพาะไฟล์ของตอนนี้ '+got.join(','));
  await q.evaluate(()=>{__game.S.slot=3;__game.S.phase='dusk';__game.render()});await q.locator('[data-a=dusk]').click();await q.evaluate(()=>__chat('ignore'));
  for(let i=0;i<4&&await q.evaluate(()=>__game.S.phase==='node');i++)await q.locator('[data-a=pick]:not([disabled])').last().click();
  await q.locator('button:not([disabled])',{hasText:'รอให้เช้า'}).first().click({timeout:2000}).catch(()=>{});
  ok(await q.evaluate(()=>__game.S.day===4&&CASE.foe(__game.S).log.length===1)&&!e2.length,'เซฟเก่าเล่นต่อข้ามคืนได้ เขาเริ่มตอบโต้จากคืนนั้น '+e2.slice(0,2));await q.close()}
ok(!errs.length,'ไม่มีข้อผิดพลาดในหน้า '+errs.slice(0,3));
await b.close();
// ---------- 4 สามเส้นทางถึงจบดีที่สุด ----------
for(const m of ['silent','told','plain']){let o='',code=0;try{o=cp.execFileSync('node',['tests/route_s6.js','-',m],{encoding:'utf8',timeout:240000})}catch(e){o=String(e.stdout||'');code=e.status||1}
  const end=(/ตอนจบ: ([^|]+)\|/.exec(o)||[])[1]||'?';ok(!code&&/ห้องบรรยายที่เงียบที่สุด/.test(end),`เส้นทาง ${m}: ${end.trim()}`)}
console.log('fail',bad);process.exit(bad?1:0)})();
