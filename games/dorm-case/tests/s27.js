// node tests/s27.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 5 ตอน 3: โต๊ะหินสามส่วน ที่ปิดตามเวลา กุญแจตู้ต้นขั้ว ทางสำรอง คำถามในฉากจบ
// ทางออกเมื่อทำครบทุกอย่าง สายตามเวลา ความยุติธรรมของเงื่อน (คุณนายไม่พูดเท็จ ไม่มีบทใดชี้ก่อนฉาก f1) มินิเกมทาบต้นขั้ว และไม่ล้นจอ
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s27');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_rain:5,c_night:12,c_boss:19,c_truck:26,c_pack:31},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('pp' in s))delete S.pp;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=paper]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const list=q=>p.evaluate(q=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll(`[data-a=${q}]`)].map(b=>[b.dataset.id,[!b.disabled,b.innerText.replace(/\s+/g,' ')]]))},q);
const can=k=>p.evaluate(k=>{const b=document.querySelector(`#sheet [data-k=${k}]`);return !!b&&!b.disabled},k);
await boot();let s,I,A;const P4=['fold1','rust2','dent3','fade4'],W4=['riangArm','lengDoor','chainAll','phumTorch'];
// ---------- 1 อะไรมาก่อน ----------
await state({hr:4},[]);ok(!await cnt('[data-a=sheet][data-s=paper]'),'ยังไม่ดูกระดาษ ยังไม่มีแผ่นโต๊ะหิน');
await state({hr:4},P4.slice(0,3));await open();ok(!await can('chkA')&&!await cnt('#sheet [data-v="fade4.d"]'),'ดูกระดาษไม่ครบ ตรวจไม่ได้ และไม่เห็นตัวเลือกของแผ่นที่ยังไม่ดู');
const SHT=await p.evaluate(()=>CASE.SHT);ok(SHT.every(x=>x.o.length===4&&x.o.filter(q=>q[0]===x.ok).length===1&&x.o.every(q=>q[0]===x.ok||x.no[q[0]])),'ทุกแผ่นมีคำตอบเดียว ข้อผิดทุกข้อบอกเหตุผล');ok(new Set(SHT.map(x=>x.ok)).size===4,'ตำแหน่งคำตอบไม่ซ้ำกัน');
await state({hr:4},P4);await open();for(const v of ['fold1.b','rust2.a','dent3.a','fade4.d'])await kx('a',v);await kx('chkA');s=await S();ok(s.hr===5&&s.pp.miss===1&&s.pp.ok.length===3&&!s.clues.includes('signFirst')&&/ตัวใหญ่/.test(s.last.text+s.pp.msg),'ผิดหนึ่งแผ่น เสียสิบนาที แผ่นที่ถูกค้างไว้ บอกเหตุผล');
await open();await kx('a','rust2.c');await kx('chkA');s=await S();ok(s.hr===5&&s.clues.includes('signFirst'),'แก้แผ่นเดียวแล้วผ่าน ไม่เสียเวลา');
// ---------- 2 สี่สิบวินาที ----------
await state({hr:8},['tape40',...W4.slice(0,3)]);await open();ok(!await can('chkB'),'คนเล่าไม่ครบสี่คน ตรวจไม่ได้');
const put=async m=>{for(const [k,w] of m){await kx('s',k);await kx('w',w)}},R4=[['s04','leng'],['s09','prajak'],['s12','riang'],['s33','phum']];
for(const [nm,m] of [['คุณนาย',[...R4,['s26','boon']]],['ครูวัน',[...R4,['s19','wan']]],['สลับ',[['s04','prajak'],['s09','leng'],['s12','riang'],['s33','phum']]],['ขาด',R4.slice(0,3)]]){await state({hr:8},['tape40',...W4]);await open();await put(m);await kx('chkB');s=await S();ok(s.hr===9&&!s.clues.includes('twoTrail')&&s.pp.miss===1,'วางเสียงผิด ('+nm+') เสียสิบนาที: '+s.pp.msg)}
await state({hr:8},['tape40',...W4]);await open();await put(R4);await kx('chkB');s=await S();ok(s.hr===8&&s.clues.includes('twoTrail'),'วางสี่เสียง เว้นสองเสียง ผ่าน');await open();ok(!/คุณนาย|ครูวัน/.test(await p.evaluate(()=>{const h=[...document.querySelectorAll('#sheet [data-k=s]')].map(b=>b.innerText).join(' ');return h})),'เสร็จแล้วไม่บอกว่าสองเสียงที่เหลือเป็นใคร');await close();
// ---------- 3 คำถามที่หายไป ----------
await state({hr:12},['tape40','signFirst']);await open();ok(!await cnt('#sheet [data-k=q]'),'ยังไม่เปิดสี่แฟ้ม ยังไม่มีคำถามให้เลือก');
const QS=await p.evaluate(()=>CASE.QS);ok(QS.filter(q=>q[2]<0).length===1,'มีคำถามเดียวที่ไม่มีแฟ้มไหนถาม');
for(const q of QS){await state({hr:12},['tape40','signFirst','redHoles']);await open();await kx('q',q[0]);await kx('chkC');s=await S();ok(q[2]<0?s.hr===12&&s.clues.includes('noAsk'):s.hr===13&&!s.clues.includes('noAsk')&&/ถามไปแล้ว/.test(s.pp.msg),'คำถาม '+q[1])}
await state({hr:20},['tape40',...P4,...W4,'redHoles','signFirst','twoTrail','noAsk']);await open();ok(!await cnt('#sheet [data-a=kx]:not([disabled])'),'เสร็จแล้วอ่านอย่างเดียว');await close();
// ---------- 4 ที่ที่ปิดตามเวลา กุญแจ ทางสำรอง ----------
const SK=await p.evaluate(()=>CASE.SINK),RP=await p.evaluate(()=>CASE.ROPE);
for(const k of Object.keys(SK)){await state({hr:SK[k]-1},['tornPage']);I=await list('ins');ok(I[k]&&I[k][0],k+' ก่อนปิดยังดูได้');await state({hr:SK[k]},['tornPage']);I=await list('ins');ok(I[k]&&!I[k][0],k+' ปิดแล้วดูไม่ได้')}
await state({hr:8,heat:RP},[]);I=await list('ins');A=await list('act');ok(!I.stub[0]&&A.open&&A.open[0],'รู้ตัวถึง '+RP+' ตู้ต้นขั้วล็อก มีทางหากุญแจ');await click('[data-a=act][data-id=open]');await adv();I=await list('ins');ok(I.stub[0],'ได้กุญแจแล้วเปิดได้ แม้รู้ตัวยังสูง');
for(const [id,hr,cl,m] of [['cups',14,['inkWho','hankie'],0],['ledger',22,['licence','ledgerGold'],100],['dawn',31,['milkInk','kidCard'],0]]){await state({hr,money:500},['tornPage']);await list('act');await click(`[data-a=act][data-id=${id}]`);await adv();s=await S();ok(cl.every(c=>s.clues.includes(c))&&s.hr===hr+2&&s.money===500-m,'ทางสำรอง '+id+' ใช้ยี่สิบนาที')}
// ---------- 5 ฉากจบ: ถามให้ถูกคำ ----------
const pick=async(node,cl,fl={})=>{await state({hr:28,node,phase:'node',after:'play',flags:fl},cl);return p.evaluate(()=>[...document.querySelectorAll('[data-a=pick]')].map(b=>[!b.disabled,b.innerText]))};
let o=await pick('f2',[]);ok(!o[3][0]&&o.length===5&&o[4][0],'ไม่รู้คำถาม ถามไม่ได้ แต่มีทางไปต่อ');o=await pick('f2',['noAsk'],{q_w:1,q_p:1,q_s:1});ok(o[3][0]&&o.length===4&&!o[0][0],'ถามผิดครบสามข้อแล้วยังเหลือคำถามที่ถูก');
o=await pick('f1',[]);ok(o.length===3,'ครูวันยังไม่คืน ไม่มีทางรอให้พูดเอง');o=await pick('f1',['wanSaid','page59'],{given:1});ok(o.length===4&&o[0][0]&&!o[1][0],'ครูวันคืนเองแล้ว ไม่ต้องพูดแทนเธอ');
o=await pick('f3',[],{q_t:1});ok(!o[0][0]&&o[1][0],'เปิดเครื่องไว้ถามซ้ำได้ครั้งเดียว ไม่ค้าง');
// ---------- 6 ไม่มีทางค้าง สายตามเวลา ----------
await state({hr:14,day:3,flags:{gel:'3',help:'3',song:'3',rice:'3'},money:700},[]);A=await list('act');ok(A.idle&&A.idle[0]&&!A.gel[0],'ทำครบทั้งรอบแล้วยังมีปุ่มให้เวลาเดิน');
await state({hr:14,day:3,flags:{gel:'3',help:'3',song:'3'},money:40},[]);A=await list('act');ok(A.idle&&A.idle[0],'เงินหมดก็ยังไม่ค้าง');
for(const [id,at] of Object.entries(TM)){const calls={...CALLS};delete calls[id];for(const k in TM)if(TM[k]>at)delete calls[k];await state({hr:at-1,calls,cond:80,heat:10},[]);await click('[data-tab=people]');await click('[data-a=talk][data-w=sri]');await click('[data-a=ans][data-k=g]');
  await p.evaluate(()=>{for(let i=0;i<8&&__game.S.phase!=='node';i++){const b=document.querySelector('[data-a=cont],[data-a=go],[data-a=callgo]');if(!b)break;b.click()}});s=await S();ok(s.node===id||s.calls[id],'นัด '+id+' มาตอนหน่วย '+at+' '+s.node)}
// ---------- 7 ความยุติธรรม ----------
const src=fs.readFileSync(path.join(__dirname,'..','case27.js'),'utf8'),lp=path.join(__dirname,'..','life27.js'),lf=fs.existsSync(lp)?fs.readFileSync(lp,'utf8'):'';
const PUB=await p.evaluate(()=>JSON.stringify([CASE.intro,CASE.blurb,CASE.first,CASE.goal,CASE.words,CASE.accuseHint,CASE.gapHints,CASE.endHints,CASE.hintEnd,CASE.tags,CASE.ach,CASE.actsTitle]));ok(!/คุณนาย|บุญเรือน|ครูวัน|กำไล|รัตนดอน/.test(PUB),'ข้อความที่เห็นก่อนไขคดีไม่เอ่ยถึงสองคนนั้น '+(PUB.match(/.{0,30}(คุณนาย|บุญเรือน|ครูวัน|กำไล|รัตนดอน).{0,20}/)||[''])[0]);
// คุณนายไม่เคยพูดเท็จ: ห้ามมีประโยคปฏิเสธที่กว้างกว่าความจริง
const BT=await p.evaluate(()=>JSON.stringify([CASE.T.boon,CASE.C.boonSaid,CASE.N.f2(__game.S)]));ok(!/ฉันไม่(รู้|เกี่ยว|เคยเห็น|ได้เก็บ|ได้ขาย|ได้วาง|เคยขาย|เคยเก็บ|ได้ทำ)/.test(BT),'คุณนายไม่ปฏิเสธสิ่งที่เธอทำ');
ok(!/คุณนาย(บุญเรือน)?(บริสุทธิ์|ไม่เกี่ยว|น่าสงสัย)|ครูวัน(บริสุทธิ์|ไม่เกี่ยว|น่าสงสัย)/.test(src+lf),'ไม่มีใครบอกว่าใครบริสุทธิ์หรือน่าสงสัย');
const CL=lf.split('\n').slice(6).join('\n');ok(!/กำไล|กรุ๊งกริ๊ง|ผ้าเช็ดหน้า|ไฟหิ้ง|ไฟแดง|ซองแดง|สะพานไฟ|รัตนดอน|แผ่นที่ห้า|บริสุทธิ์/.test(CL),'ไลน์ไม่ใบ้ '+(CL.match(/.{0,20}(กำไล|กรุ๊งกริ๊ง|ผ้าเช็ดหน้า|ไฟหิ้ง|ไฟแดง|ซองแดง|สะพานไฟ|รัตนดอน|แผ่นที่ห้า|บริสุทธิ์).{0,20}/)||[''])[0]);
ok(!/อำไพ|พี่ธาม|พี่จ้อย/.test(src+lf),'ไม่เอ่ยคนร้ายของตอนอื่น');ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(src+lf),'ไม่มีอีโมจิ');
const ORPH=await p.evaluate(()=>{const got=new Set(['signFirst','twoTrail','noAsk','four']),src=[];const add=o=>{if(!o)return;const c=o.clue;(Array.isArray(c)?c:c?[c]:[]).forEach(x=>got.add(x))};CASE.PLACES.forEach(q=>q.steps.forEach(x=>{const r=Array.isArray(x)?x:x.r;r[0].forEach(c=>got.add(c));add(r[2])}));Object.values(CASE.T).forEach(a=>a.forEach(q=>{['g','p','t'].forEach(k=>q[k]&&add(q[k][2]))}));
  const S={clues:Object.keys(CASE.C),flags:{},mgs:{},money:999,cond:50,heat:20,hr:10,day:2,sub:{}};Object.values(CASE.N).forEach(f=>f(S).choices.forEach(c=>{const r=typeof c.r==='function'?c.r(S):c.r;add(r[1])}));CASE.acts.forEach(a=>{if(a.r)add(a.r(S)[1])});return Object.keys(CASE.C).filter(c=>!got.has(c))});ok(!ORPH.length,'ทุกหลักฐานมีที่มา '+ORPH);
ok(await p.evaluate(()=>CASE.cnt({clues:Object.keys(CASE.C)},'boss')>=CASE.need.boss+8&&CASE.cnt({clues:Object.keys(CASE.C)},'hand')>=CASE.need.hand+5),'หลักฐานมีเกินเกณฑ์พอให้พลาดได้');
// ---------- 8 มินิเกมทาบต้นขั้ว ----------
await boot();for(const mode of ['','hole'])for(let sd=1;sd<=60;sd++){const r=await p.evaluate(([sd,mode])=>{const box=document.createElement('div');document.body.append(box);const c=MG.TYPES.stub(box,{type:'stub',id:'x',title:'t',intro:'',risk:'',skip:{l:'ข้าม',c:''},win:{c:''},fail:{c:''},seed:sd*977,lvl:sd%3,cfg:{mode,rounds:4,time:70,miss:3,labels:['ก','ข','ค','ง'],last:'ค'}},{sfx(){},scene(){},done(){},scroll(){}});const a=c.state();c.solve(true);const z=c.state();c.stopped=true;box.remove();return {min:a.min,of:a.of,over:z.over,miss:z.miss,lab:z.lab[z.ok],labs:new Set(z.lab).size}},[sd,mode]).catch(e=>({err:e.message.slice(0,200)}));
  if(r.err||r.min<5||r.of!==4||r.over!=='win'||r.miss||r.lab!=='ค'||r.labs!==4){ok(false,'ทาบ '+mode+' '+sd+' '+JSON.stringify(r));break}if(sd===60)ok(true,'ทาบต้นขั้ว '+(mode||'รอยฉีก')+' หกสิบแบบ แก้ได้ ตัวหลอกต่างอย่างน้อยห้าพิกเซล ป้ายรอบสุดท้ายถูก')}
// ---------- 9 หน้าจอ ----------
const AL=['tape40',...P4,...W4,'redHoles'];
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:780});for(const [t,set,cl] of [['play',{hr:14,heat:80,cond:20},AL],['paper',{hr:14},AL],['ask',{hr:14},[...AL,'signFirst','twoTrail']],['f2',{hr:28,node:'f2',phase:'node',after:'play'},'all'],['past',{hr:26,node:'pw1',phase:'node',after:'play'},'all'],['pa1',{hr:31,node:'pa1',phase:'node',after:'play'},'all'],['mg',{hr:14},[]]]){await state(set,cl);if(t==='paper'||t==='ask')await open();
  if(t==='mg')await p.evaluate(()=>{const box=document.createElement('div');box.id='mgx';document.querySelector('#main').prepend(box);const h=CASE.mg.find(x=>x.id==='stub27');window.__c=MG.TYPES.stub(box,{type:'stub',id:'x',title:h.title,intro:h.intro,risk:'',skip:{l:h.skip.l,c:''},win:{c:''},fail:{c:''},seed:77,lvl:0,cfg:h.cfg},{sfx(){},scene(){},done(){},scroll(){}});__c.act('s1')});
  const o=await p.evaluate(()=>({x:document.documentElement.scrollWidth>innerWidth+1,s:[...document.querySelectorAll('#sheet button,#main button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<40&&!b.classList.contains('mgcalm')).map(b=>b.innerText.trim().slice(0,20)).filter(t=>t!=='ปิด')}));ok(!o.x&&!o.s.length,`จอ ${w} ${t} ไม่ล้น ${o.s}`);if(SH&&w===360){if(t==='paper'||t==='ask'){await p.setViewportSize({width:w,height:2400})}await p.screenshot({path:`${SH}/s27_${t}_${w}.png`,fullPage:true});await p.setViewportSize({width:w,height:780})}}}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
