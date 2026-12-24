// node tests/s17.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 3 ตอน 1: แผ่นเทียบเทป (เปิดเมื่อไร วางถูก ผิด ล็อก จบ เซฟ) สายตามเวลา เกณฑ์ยื่น ต้นชั่วโมง (เงินไหลออก คนในรู้ตัว สำเนา)
// คนที่ยังไม่รู้จัก การกระทำในคืน ความยุติธรรมของเงื่อน (ทุกหลักฐานหาได้ ไม่ใบ้ความลับของซีซั่น) และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s17');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const CALLS={c_mom1:{t:7},c_mom2:{t:11},c_tin:{t:17},c_flow:{t:22},c_wipe:{t:28},c_sign:{t:33}};
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('tp' in s))delete S.tp;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=tape]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v?`[data-v="${v}"]`:'')),put=async(a,l)=>{await kx('piece',a);await kx('ln',l);await kx('put')};
const TWO=['tape19','voice2am'],ANS=[['p1','l1'],['p2','l3'],['p3','l5'],['p4','l6'],['p5','l8']];
// ---------- 1 แผ่นเทียบเทป ----------
for(const c of [['tape19'],['voice2am'],[]]){await state({hr:14},c);ok(!await cnt('[data-a=sheet][data-s=tape]'),'มีเสียงไม่ครบสองชุด ('+c+') ยังไม่มีแผ่น')}
await state({hr:14},TWO);await open();ok(await cnt('#sheet [data-k=piece]')===5&&await cnt('#sheet [data-k=ln]')===8&&await p.evaluate(()=>document.querySelector('#sheet [data-k=put]').disabled),'ห้าท่อน แปดบรรทัด ยังไม่เลือกปุ่มวางปิด');
await kx('piece','p2');await kx('piece','p1');await kx('ln','l2');let s=await S();ok(s.hr===14&&s.tp.sel.p==='p1'&&s.tp.sel.l==='l2','เลือกและเปลี่ยนใจไม่เสียเวลา');
await kx('put');s=await S();ok(s.hr===15&&s.tp.miss===1&&!Object.keys(s.tp.put).length&&s.last.text.includes('เบอร์นี้'),'วางผิดที่คล้ายกัน เสียสิบนาที บอกเหตุ');
for(const [a,l,why] of [['p4','l4','เอาไป'],['p3','l7','ไม่ทับกัน'],['p5','l2','ไม่ทับกัน']]){await state({hr:14},TWO);await open();await put(a,l);s=await S();ok(s.hr===15&&s.tp.miss===1&&!s.tp.put[a]&&s.last.text.includes(why),`วางผิด ${a}-${l} บอกเหตุ`)}
await state({hr:14},TWO);for(const [i,[a,l]] of ANS.entries()){if(!await p.evaluate(()=>document.querySelector('#sheet').classList.contains('on')))await open();await put(a,l);s=await S();ok(s.hr===14&&s.tp.put[a]===l,`วางถูกท่อน ${i+1} ไม่เสียเวลา`);
  if(i===2){await close();await p.reload();await p.evaluate(()=>{window.__noTut=1});s=await S();ok(Object.keys(s.tp.put).length===3,'โหลดหน้าใหม่แล้วที่วางไว้ยังอยู่')}}
s=await S();ok(s.tp.done===1&&s.clues.includes('cutMap')&&!s.tp.miss,'ครบห้าท่อนได้หลักฐานและไม่มีครั้งพลาด');
await close();ok(/ครบ|06:22/.test(await txt('#main')),'การ์ดบอกประโยคเต็ม');await open();ok(!await cnt('#sheet [data-a=kx]'),'จบแล้วแผ่นอ่านอย่างเดียว');
await state({hr:14,flags:{sasi2:1}},TWO);await open();ok(await cnt('#sheet [data-k=piece]')===3,'ช่างศศิวางให้สองท่อน เหลือสามท่อนให้คนเล่นวางเอง');for(const [a,l] of ANS.slice(2)){if(!await p.evaluate(()=>document.querySelector('#sheet').classList.contains('on')))await open();await put(a,l)}s=await S();ok(s.tp.done===1&&s.clues.includes('cutMap'),'วางต่ออีกสามท่อนแล้วครบ');
// ---------- 2 สายตามเวลาและเกณฑ์ยื่น ----------
await state({hr:0,calls:{}},[]);const seen=[];for(let i=0;i<60;i++){s=await S();if(s.phase==='accuse'||s.phase==='end')break;if(s.phase==='node'){if(/^c_/.test(s.node)&&!seen.some(x=>x[0]===s.node))seen.push([s.node,s.hr]);
    const lbl=await p.evaluate(()=>{const x=[...document.querySelectorAll('[data-a=pick]:not([disabled])')];const b=__game.S.node==='c_sign'?x[1]:x[0];b.click()});continue}
  if(s.phase!=='play'){await adv();continue}
  await p.evaluate(()=>{const S=__game.S;S.cond=70;S.heat=20;S.money=900;document.querySelector('[data-tab=dorm]').click();const a=[...document.querySelectorAll('[data-a=act]')].find(b=>!b.disabled)||[...document.querySelectorAll('[data-a=ins]')].find(b=>!b.disabled);if(a){a.click();return}document.querySelector('[data-tab=people]').click();[...document.querySelectorAll('[data-a=talk]')].find(b=>!b.disabled).click();document.querySelector('[data-a=ans][data-k=g]').click()})}
ok(seen.map(x=>x[0]).join()==='c_mom1,c_mom2,c_tin,c_flow,c_wipe,c_sign','สายตามเวลามาครบหกครั้งตามลำดับ '+JSON.stringify(seen));
ok(seen.every(([k,h],i)=>h>=[7,11,17,22,28,33][i]&&h<=[7,11,17,22,28,33][i]+2),'สายมาตามเวลา');ok((await S()).phase==='accuse','หกโมงเช้าให้ยื่น');
for(const [h,w] of [[23,true],[24,false]]){await state({hr:h},'all');await p.evaluate(f=>{__fill(f)},TRUE.s17);ok(await p.evaluate(()=>document.querySelector('[data-a=submit]').disabled)===w,(w?'ก่อนตีสี่ยื่นไม่ได้':'ตีสี่ยื่นได้'))}
// ---------- 3 ต้นชั่วโมง ----------
const roll=async set=>{await state({hr:5,trust:70,...set},['log18']);await click('[data-tab=people]');await click('[data-a=talk][data-w=wa]');await click('[data-a=ans][data-k=g]');await adv();return S()};
{const u=await p.evaluate(()=>{const S={day:3,trust:60,heat:30,cond:50,money:900,flags:{},arcR:{}};CASE.upkeep(S,{note(){},bail:()=>0,nm:x=>x});const T={...S,day:3,trust:60,heat:30,cond:50,flags:{queue:3},arcR:{calm:1}};CASE.upkeep(T,{note(){},bail:()=>0,nm:x=>x});return [S.cond,S.heat,S.trust,T.cond,T.heat,T.trust]});ok(u.join()==='34,35,55,34,33,60','ค่าต้นชั่วโมง '+u)}
// แชตกับเหตุแทรกของชั่วโมงลดความรู้ตัวได้อีก จึงดูแค่ว่าอยู่ในช่วง
s=await roll({cond:60,heat:30});ok(s.cond<=47&&s.cond>=41&&s.heat>=24&&s.heat<=40&&s.day===2,'ครบชั่วโมง เงินที่ตามทันลด คนในรู้ตัวเพิ่ม '+s.cond+' '+s.heat);
s=await roll({cond:60,heat:99,flags:{backup:1}});ok(!s.end&&s.heat<100,'คนในรู้ตัวเต็มแต่มีสำเนานอกตึก เกมไม่จบ '+s.heat);
s=await roll({cond:60,heat:99});ok(s.end&&s.end.id==='wipe','ไม่มีสำเนา จบแบบไฟล์ถูกลบ');
s=await roll({cond:9,heat:20});ok(s.end&&s.end.id==='dry','เงินที่ตามทันหมด จบ');
// ---------- 4 คนและการกระทำ ----------
await state({hr:3,calls:{}},[]);await click('[data-tab=people]');let t=await txt('#main');ok(!t.includes('แม่อำไพ')&&!t.includes('นิก ·'),'ก่อนถึงเวลา ยังไม่เห็นแม่อำไพและนิก');
await state({hr:15},['momKnows']);await click('[data-tab=people]');t=await txt('#main');ok(t.includes('แม่อำไพ')&&t.includes('นิก')&&await cnt('[data-a=talk][data-w=ampai]')===1,'ถึงเวลาแล้วคุยได้');
await state({hr:15,money:50},['tape19']);const acts=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-a=act]')].map(b=>[b.dataset.id,b.disabled])));ok(acts.coffee===true&&acts.backup===false&&acts.queue===false&&!('q1' in acts),'กาแฟปิดเมื่อเงินไม่พอ สำเนาเปิดเมื่อมีของ '+JSON.stringify(acts));
await click('[data-a=act][data-id=backup]');s=await S();ok(s.flags.backup&&s.hr===16&&!await cnt('[data-a=act][data-id=backup]'),'ส่งสำเนาแล้วใช้สิบนาที ปุ่มหาย');
await state({hr:15,cond:40},[]);await click('[data-a=act][data-id=queue]');s=await S();ok(s.cond===50&&s.hr===16&&await p.evaluate(()=>document.querySelector('[data-a=act][data-id=queue]').disabled),'รับคิวได้ชั่วโมงละครั้ง');
// ---------- 5 ความยุติธรรม ----------
const F=await p.evaluate(()=>{const K=CASE,src={},add=(c,w)=>[].concat(c||[]).forEach(x=>(src[x]=src[x]||[]).push(w));
  for(const w in K.T)K.T[w].forEach(st=>{['g','p','m'].forEach(k=>st[k]&&add((st[k][2]||{}).clue,'talk'));if(st.lie)add((st.lie.ok[1]||{}).clue,'lie')});
  K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0],'place')));add('cutMap','tape');
  for(const k in K.N){const S={...__game.S,clues:Object.keys(K.C),flags:{},hr:12},nd=typeof K.N[k]==='function'?K.N[k](S):K.N[k];(nd.choices||[]).forEach(c=>{let r=c.r;if(typeof r==='function')r=r(S);add(((r||[])[1]||{}).clue,'node')})}
  return {none:Object.keys(K.C).filter(c=>!src[c]),lie:Object.keys(K.C).filter(c=>(src[c]||[]).length&&src[c].every(x=>x==='lie')),n:Object.keys(K.C).length,sus:K.suspects,lbl:JSON.stringify(K.P.ampai)}});
ok(F.n>=48&&!F.none.length,'หลักฐาน '+F.n+' ชิ้น ทุกชิ้นมีที่มา '+F.none);ok(!F.lie.length,'ไม่มีหลักฐานที่ได้จากการจับโกหกทางเดียว '+F.lie);ok(!F.sus.includes('ampai'),'แม่อำไพไม่อยู่ในรายชื่อผู้ต้องสงสัย');
const SRC=['case17.js','life17.js'].filter(f=>fs.existsSync(path.join(__dirname,'..',f))).map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/\/\/.*$/gm,'')).join('\n');
ok(!/(อำไพ|แม่)[^'\n]{0,30}(บริสุทธิ์|ไม่เกี่ยวข้อง|น่าสงสัย|มีพิรุธ|หัวหน้าขบวน|อยู่เบื้องหลัง)/.test(SRC),'บทไม่ใบ้ความลับของซีซั่น');ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u26FF\u2700-\u27BF]/u.test(SRC.replace(/✓/g,'')),'ไม่มีอีโมจิ');
// ---------- 6 ไม่ล้นจอ ----------
const over=()=>p.evaluate(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('page '+document.documentElement.scrollWidth);const sh=document.querySelector('#sheet.on');if(sh)[...sh.querySelectorAll('*')].forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>innerWidth+1)o.push(e.className+' '+Math.round(r.right))});return o});
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:800});const res=[];const chk=async nm=>{const o=await over();if(o.length)res.push(nm+': '+o.slice(0,3).join(' | '));if(SH)await p.screenshot({path:`${SH}/s17_${nm}_${w}.png`})};
  await state({hr:20,heat:80,cond:20},'all');await chk('dorm');await open();await kx('piece','p3');await chk('tape');const h=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#sheet [data-a=kx]')].map(b=>b.getBoundingClientRect().height)));await close();
  await click('[data-tab=people]');await chk('people');await click('[data-tab=file]');await chk('file');await state({hr:26},'all');await p.evaluate(f=>__fill(f),TRUE.s17);await chk('concl');await click('[data-a=slot][data-k=hide]');await chk('opt');await close();
  ok(!res.length&&h>=44,`กว้าง ${w}: ไม่ล้นจอ ปุ่มในแผ่นสูง ${Math.round(h)} ${res.join(' ; ')}`)}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
