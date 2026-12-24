// node tests/s23.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 4 ตอน 3: แผ่นวัดตึก (ลบความยาว ทางควัน ใครรู้ เซฟ อ่านอย่างเดียว) นั่งร้านขวาง ใบให้การเปล่า ห้องที่ถูกปิด
// อากาศกับงานฉาบ สายตามเวลา ความยุติธรรมของเงื่อน (ทุกหลักฐานหาได้ ไม่ใบ้เรื่องของตอนหลัง) และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s23');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_sign:4,c_test:10,c_shut:21,c_loet:28,c_boat:33},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('wl' in s))delete S.wl;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=wall]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const cut=async(a,b,g)=>{await kx('num',a);await kx('num',b);await kx('gap',g);await kx('cut')};
const LEN=['outLen','inSum'],FIVE=['gap12','damper','newSoot','kitAir','linenClean','chairMark'];
let s;
// ---------- 1 ลบความยาว ----------
await state({hr:8},['body13']);ok(!await cnt('[data-a=sheet][data-s=wall]'),'ยังไม่ได้วัดอะไร ยังไม่มีแผ่น');
await state({hr:8},['outLen']);await open();ok(await cnt('#sheet [data-k=num]')===1&&/ต้องวัดทั้งข้างนอกและข้างในก่อน/.test(await txt('#sheet')),'วัดด้านเดียว แผ่นบอกว่าต้องวัดอีกด้าน');
await state({hr:8},[...LEN,'planSale','winFour']);await open();await cut('inSum','planSale',1);s=await S();ok(s.hr===9&&s.wl.miss===1&&!s.clues.includes('gap12')&&/เท่ากันพอดี/.test(s.last.text),'ลบข้างในกับผังขาย เสียยี่สิบนาที '+s.last.text.slice(0,60));
await state({hr:8},[...LEN,'winFour']);await open();await cut('outLen','winFour',1);s=await S();ok(s.hr===9&&/กี่บานเมตร/.test(s.last.text),'ลบเมตรกับบาน '+s.last.text.slice(0,60));
for(const g of [0,2,3]){await state({hr:8},LEN);await open();await cut('outLen','inSum',g);s=await S();ok(s.hr===9&&s.wl.miss===1&&!s.clues.includes('gap12')&&s.wl.a==='outLen'&&s.wl.b==='inSum','รอยต่อ '+g+' ผิด เก็บเลขที่ถูกไว้ '+s.last.text.slice(0,50))}
for(const o of ['inSum','planSale']){await state({hr:8},['outLen',o]);await open();await cut('outLen',o,1);s=await S();ok(s.hr===8&&s.clues.includes('gap12'),'25.20 ลบ '+o+' ถูก ไม่เสียเวลา')}
// ---------- 2 ทางควัน ----------
await state({hr:12},['outLen','gap12']);await open();ok(!await cnt('#sheet [data-k=val]')&&/ยังไม่รู้ว่าอากาศข้างในมาจากทางไหน/.test(await txt('#sheet')),'ยังไม่เจอวงล้อ ยังตั้งลิ้นไม่ได้');
await state({hr:12},FIVE.slice(0,5).concat('outLen'));await open();ok(await p.evaluate(()=>document.querySelector('#sheet [data-k=run]').disabled)&&/รู้แล้ว 4 จาก 5/.test(await txt('#sheet')),'รู้สี่ที่ ยังเดินเครื่องในกระดาษไม่ได้');
await state({hr:12},['outLen',...FIVE]);await open();await kx('run');s=await S();ok(s.hr===13&&s.wl.miss===1&&!s.wl.run,'ตั้งผิด เสียยี่สิบนาที '+s.last.text.slice(0,80));
await state({hr:12},['outLen',...FIVE]);await open();for(const k of ['out','old','lin','ward','kit'])await kx('val',k);await p.reload();await p.evaluate(()=>{window.__noTut=1});await open();s=await S();ok(s.wl.v.old===1&&!s.wl.v.out,'โหลดหน้าใหม่ ลิ้นยังอยู่ที่เดิม');await kx('run');s=await S();ok(s.hr===12&&!!s.wl.run&&!s.clues.includes('smokeRoad'),'ทางควันตรงห้าข้อ ไม่เสียเวลา ยังเหลือชื่อ');
const SOL=await p.evaluate(()=>{let n=0;for(let i=0;i<32;i++){const v={out:i&1,old:i>>1&1,kit:i>>2&1,lin:i>>3&1,ward:i>>4&1},f=CASE.flowOf(v);if(CASE.FACT.every(x=>f[x[0]]===x[1]))n++}return n});ok(SOL===1,'มีวิธีตั้งลิ้นที่ถูกแบบเดียว '+SOL);
const RUN={v:{out:0,old:1,lin:0,ward:0,kit:0},run:1,miss:0},EV=await p.evaluate(()=>CASE.EVW);
for(const [w,c] of [['theem','flap9'],['joi','joiGen'],['loet','loetGive'],['darani','genKey'],['darani','fuelRow'],['darani','tapeMatch']]){await state({hr:12,wl:RUN},['outLen',...FIVE,...EV]);await open();await kx('w',w);await kx('c',c);await kx('ok');s=await S();ok(s.hr===13&&!s.clues.includes('smokeRoad')&&s.last.text.length>40,`ชื่อ ${w}+${c} ผิด: ${s.last.text.slice(0,70)}`)}
await state({hr:12,wl:RUN},['outLen',...FIVE,...EV]);await open();await kx('w','darani');await kx('c','callBill');await kx('ok');s=await S();ok(s.hr===12&&s.clues.includes('smokeRoad'),'คุณดารณี + บิลค่าโทร ถูก ไม่เสียเวลา');await close();await open();ok(!await cnt('#sheet [data-a=kx]:not([disabled])'),'เสร็จแล้วอ่านอย่างเดียว');await close();
const opts=async(k,cl)=>{await state({hr:26},cl);return p.evaluate(k=>__opts(k),k)};
ok(!(await opts('where',['body13','gap12','genLog','cert'])).includes('r12')&&(await opts('where',['softWall'])).includes('r12'),'ช่อง "ตายที่ไหน" ต้องเจอหลังตู้ก่อน');ok((await opts('why',['signTwin'])).includes('hired')&&!(await opts('why',['regSign','janSign'])).includes('hired'),'ช่อง "ทำไมใช้ชื่อนั้น" ต้องเทียบลายเซ็น');
// ---------- 3 นั่งร้าน ใบเปล่า ห้องที่ถูกปิด ----------
const SC=await p.evaluate(()=>CASE.SCAF),R13=['pinkFace','shoeKnot','dragLine','chairMark','gap12','hwanBook','outLen'];
const list=q=>p.evaluate(q=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll(`[data-a=${q}]`)].map(b=>[b.dataset.id,[!b.disabled,b.innerText.replace(/\s+/g,' ')]]))},q);
await state({hr:14,heat:SC-1,place:{r13:3}},R13);let I=await list('ins'),A=await list('act');ok(I.r13&&I.r13[0]&&!A.ekok,'งานฉาบ '+(SC-1)+' ยังเข้าหลังตู้ได้');
await state({hr:14,heat:SC,place:{r13:3},money:700},R13);I=await list('ins');A=await list('act');ok(I.r13&&!I.r13[0]&&A.ekok&&A.ekok[0]&&/นั่งร้านขวางหน้าห้องสิบสาม/.test(await txt('#main')),'งานฉาบ '+SC+' นั่งร้านขวาง '+(I.r13||[])[1]);
await click('[data-a=act][data-id=ekok]');await adv();s=await S();I=await list('ins');ok(s.flags.ekok&&s.money===550&&I.r13[0],'จ่ายช่างเอกแล้วเข้าได้');
await state({hr:14,cond:19,place:{gen:1}},['softWall','outLen','newSoot','genLog','damper']);I=await list('ins');ok(I.r12&&!I.r12[0]&&!I.gen?.[0],'อากาศต่ำกว่า 20 เข้าห้องที่ไม่มีเลขกับชั้นใต้ดินไม่ได้ '+(I.r12||[])[1]);
await state({hr:9,flags:{signed:1},money:300},[]);A=await list('act');ok(A.unsign&&!A.unsign[0]&&/กระดาษเปล่าที่มีชื่อคุณ/.test(await txt('#main')),'เซ็นใบเปล่าไว้ การ์ดเตือน เงินไม่พอขอคืน');await state({hr:9,flags:{signed:1},money:700},[]);await list('act');await click('[data-a=act][data-id=unsign]');s=await S();ok(s.flags.unsign&&s.money===150,'ขอใบเปล่าคืนแล้วฉีก');
const node=async(id,cl)=>{await state({hr:21,phase:'node',node:id,after:'play'},cl);return [await txt('#main'),(await S()).node]};
ok(/ยกหูโทรศัพท์บนโต๊ะ/.test((await node('c_shut',['softWall']))[0])&&!/ยกหูโทรศัพท์/.test((await node('c_shut',['gap12']))[0]),'เจอหลังตู้แล้วถึงจะถูกปิดอยู่ข้างใน');
await node('c_shut',['softWall']);await click('[data-a=pick][data-i="1"]');s=await S();ok(s.clues.includes('warn12')&&s.flags.shut,'ยกหูแล้วโต๊ะหน้าได้ยิน');
const roll=async set=>{await state({hr:5,trust:70,...set},[]);await click('[data-tab=people]');await click('[data-a=talk][data-w=klin]');await click('[data-a=ans][data-k=g]');await adv();return S()};
s=await roll({cond:70,heat:20});ok(s.day===2&&s.cond===55&&s.heat>20,'ครบสองชั่วโมง อากาศลด งานฉาบเดิน '+s.cond+' '+s.heat);
s=await roll({cond:60,heat:99});ok(s.end&&s.end.id==='plaster','ครบร้อย ผนังปิดตาย');s=await roll({cond:10,heat:20});ok(s.end&&s.end.id==='air','อากาศหมด จบ');
await state({hr:0,calls:{}},[]);const seen=[];for(let i=0;i<70;i++){s=await S();if(s.phase==='accuse'||s.phase==='end')break;if(s.phase==='node'){if(/^c_/.test(s.node)&&!seen.some(x=>x[0]===s.node))seen.push([s.node,s.hr]);await p.evaluate(()=>{const x=[...document.querySelectorAll('[data-a=pick]:not([disabled])')],n=__game.S.node;(n==='c_sign'?x[1]:x[0]).click()});continue}
  if(s.phase!=='play'){await adv();continue}
  await p.evaluate(()=>{const S=__game.S;S.cond=70;S.heat=20;S.money=900;document.querySelector('[data-tab=dorm]').click();const a=[...document.querySelectorAll('[data-a=act]')].find(b=>!b.disabled)||[...document.querySelectorAll('[data-a=ins]')].find(b=>!b.disabled);if(a){a.click();return}document.querySelector('[data-tab=people]').click();[...document.querySelectorAll('[data-a=talk]')].find(b=>!b.disabled).click();document.querySelector('[data-a=ans][data-k=g]').click()})}
ok(seen.map(x=>x[0]).join()===Object.keys(TM).join()&&seen.every(([k,h])=>h>=TM[k]&&h<=TM[k]+2),'นัดห้าครั้งมาตามเวลา '+JSON.stringify(seen));ok((await S()).phase==='accuse','หมดเวลาแล้วให้ยื่น '+(await S()).phase);
// ---------- 4 ความยุติธรรม ----------
const F=await p.evaluate(()=>{const K=CASE,src={},add=(c,w)=>[].concat(c||[]).forEach(x=>(src[x]=src[x]||[]).push(w));
  for(const w in K.T)K.T[w].forEach(st=>{['g','p','m'].forEach(k=>st[k]&&add((st[k][2]||{}).clue,'talk'));if(st.lie)add((st.lie.ok[1]||{}).clue,'lie')});
  K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0],'place')));['gap12','smokeRoad'].forEach(c=>add(c,'sheet'));add('signTwin','act');
  for(const k in K.N){const S={...__game.S,clues:Object.keys(K.C),flags:{},hr:12},nd=typeof K.N[k]==='function'?K.N[k](S):K.N[k];(nd.choices||[]).forEach(c=>{let r=c.r;if(typeof r==='function')r=r(S);add(((r||[])[1]||{}).clue,'node')})}
  return {none:Object.keys(K.C).filter(c=>!src[c]),lie:Object.keys(K.C).filter(c=>(src[c]||[]).length&&src[c].every(x=>x==='lie')),n:Object.keys(K.C).length,hand:Object.keys(K.C).filter(c=>K.C[c].hand).length,boss:Object.keys(K.C).filter(c=>K.C[c].boss).length,gap:Object.keys(K.C).filter(c=>K.C[c].boss||K.C[c].hand).filter(c=>!['boss','hand'].some(k=>K.gapHints[k].some(g=>g.c.includes(c))))}});
ok(F.n>=50&&!F.none.length,'หลักฐาน '+F.n+' ชิ้น ทุกชิ้นมีที่มา '+F.none);ok(!F.lie.length,'ไม่มีหลักฐานที่ได้จากการจับโกหกทางเดียว '+F.lie);ok(F.hand>=7&&F.boss>=8,'มัดคนย้ายร่าง '+F.hand+' มัดคนทำ '+F.boss+' (เกณฑ์ห้ากับห้า)');ok(!F.gap.length,'หลักฐานที่นับทุกชิ้นมีคำใบ้ว่าขาดอะไร '+F.gap);
const SRC=['case23.js','life23.js'].map(f=>(fs.existsSync(path.join(__dirname,'..',f))?fs.readFileSync(path.join(__dirname,'..',f),'utf8'):'').replace(/\/\/.*$/gm,'')).join('\n');
ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u26FF\u2700-\u27BF]/u.test(SRC.replace(/✓/g,'')),'ไม่มีอีโมจิ');const BADW=/คนถือตะเกียง|ใครถือตะเกียง|ใครส่องไฟ|ใครถือไฟ|บุญเรือน/;ok((SRC.match(/รัตนดอน/g)||[]).length<=3&&(SRC.match(/สหกรณ์/g)||[]).length<=1,'ชื่อบนแบบฟอร์มแผ่นแรกกับปฏิทินหลังประตู ไม่มีใครพูดถึง');ok(!BADW.test(SRC),'ไม่ใบ้เรื่องของตอนหลัง '+(SRC.match(new RegExp('.{0,20}('+BADW.source+').{0,20}'))||[''])[0]);
const pre=await p.evaluate(()=>{const S={...__game.S,clues:[],flags:{},hr:3},t=[];for(const k in CASE.N)if(/^(m1|c_sign|c_test|n1$|mo2)/.test(k)){const n=CASE.N[k](S);t.push(k+':'+[n.title,n.text,...n.choices.map(c=>c.l+(c.s||''))].join(' '))}return t.filter(x=>/ห้องสิบสอง|ห้องที่ไม่มีเลข/.test(x.replace(/^m1c:/,'')))});ok(!pre.length,'ฉากช่วงแรกไม่บอกว่ามีห้องหายไป '+pre.map(x=>x.slice(0,60)));
// ---------- 5 ไม่ล้นจอ ----------
const over=()=>p.evaluate(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('page '+document.documentElement.scrollWidth);const sh=document.querySelector('#sheet.on');if(sh)[...sh.querySelectorAll('*')].forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>innerWidth+1)o.push(e.className+' '+Math.round(r.right))});return o});
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:800});const res=[];const chk=async nm=>{const o=await over();if(o.length)res.push(nm+': '+o.slice(0,3).join(' | '));if(SH)await p.screenshot({path:`${SH}/s23_${nm}_${w}.png`})};
  await state({hr:14,heat:80,cond:20,flags:{signed:1}},'all');await p.evaluate(()=>{const S=__game.S;S.clues=S.clues.filter(c=>!['gap12','smokeRoad','softWall'].includes(c));__game.render()});await chk('dorm');await open();await kx('num','outLen');await chk('wall1');const h=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#sheet [data-a=kx]')].map(b=>b.getBoundingClientRect().height)));await close();
  await state({hr:20},['outLen',...FIVE]);await open();await chk('wall2');await close();await state({hr:20,wl:RUN},['outLen',...FIVE,...EV]);await open();await chk('wall3');await close();
  await click('[data-tab=people]');await chk('people');await click('[data-tab=file]');await chk('file');await state({hr:26},'all');await p.evaluate(f=>__fill(f),TRUE.s23);await chk('concl');await click('[data-a=slot][data-k=where]');await chk('opt');await close();
  ok(!res.length&&h>=44,`กว้าง ${w}: ไม่ล้นจอ ปุ่มในแผ่นสูง ${Math.round(h)} ${res.join(' ; ')}`)}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
