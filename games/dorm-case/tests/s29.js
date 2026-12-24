// node tests/s29.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 5 ตอน 5 (ตอนปิดเรื่อง): สลับสามคน ผลัดแรง เก้ากลุ่มกับเวลาเปิดปิด รถคันเดียว โต๊ะสามสาย
// ฉากเช้า ตอนจบ ทางออกเมื่อทำครบทุกอย่าง ความยุติธรรมของเงื่อน แผนที่ปลุกซอย และหน้าจอ 320/360/420
const H=require('./h11'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s29');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const CALLS={c_two:{t:5},c_order:{t:11},c_diw:{t:16},c_dark:{t:22},c_early:{t:29}};
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor((S.hr||0)/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):[...c];
  S.w3={w:s.w||'a',at:S.hr||0,u:s.u||{}};S.gp=s.gp||{};if(!s.th)delete S.th;delete S.w;delete S.u;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const cnt=sel=>p.locator(sel).count(),close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const sheet=async k=>{await click('[data-tab=dorm]');await click(`[data-a=sheet][data-s=${k}]`)};
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:'')),sw=async w=>{await click('[data-tab=dorm]');await click(`[data-a=kx][data-k=sw][data-v=${w}]`)};
const can=sel=>p.evaluate(s=>{const b=document.querySelector(s);return !!b&&!b.disabled},sel);
const seen=async()=>p.evaluate(()=>{document.querySelector('[data-tab=people]').click();const w=[...document.querySelectorAll('[data-a=talk]')].map(b=>b.dataset.w);document.querySelector('[data-tab=dorm]').click();return {w,i:[...document.querySelectorAll('[data-a=ins]')].map(b=>b.dataset.id)}});
let s,o;
// ---------- 1 สลับสามคน ----------
await state({hr:7});const V={};for(const w of ['a','b','c']){if(w!=='a')await sw(w);V[w]=await seen();s=await S();ok(s.w3.w===w&&s.hr===7,'สลับเป็น '+w+' ไม่กินเวลา เห็น '+V[w].w.length+' คน '+V[w].i.length+' ที่')}
ok(['a','b','c'].every(x=>['a','b','c'].every(y=>x===y||!V[x].w.some(w=>!/^h\d/.test(w)&&V[y].w.includes(w))&&!V[x].i.some(w=>V[y].i.includes(w)))),'แต่ละคนเห็นคนและที่ของตัวเอง ไม่ซ้ำกัน '+JSON.stringify(V));
await p.reload();s=await S();ok(s.w3.w==='c','โหลดใหม่ยังเป็นคนเดิม');
const UP=await p.evaluate(()=>[1,2,3].map(k=>{const S={hr:6,day:2,cond:80,heat:10,trust:50,money:500,flags:{help:'2'},arcR:{},w3:{w:'a',at:6,u:Object.fromEntries(['a','b','c'].slice(0,k).map(x=>[x,1]))}};CASE.upkeep(S,{note(){},bail(){},nm:x=>x});return 80-S.cond}));ok(UP[0]>UP[1]&&UP[1]>UP[2],'ยิ่งผลัดกันลงมือ แรงยิ่งลดน้อย '+UP);
// ---------- 2 เก้ากลุ่ม ----------
const G=await p.evaluate(()=>CASE.GR.map(g=>({id:g.id,n:g.n,w:g.w,h:g.h,q:g.q,from:g.from??null,to:g.to??null,van:!!g.van,hint:!!g.hint})));
ok(G.reduce((a,g)=>a+g.n,0)===412&&G.every(g=>g.hint),'เก้ากลุ่มรวม 412 เล่มพอดี ทุกกลุ่มบอกว่ายังขาดอะไร');
const go=id=>`#sheet [data-a=kx][data-k=go][data-v=${id}]`;
for(const g of G.filter(g=>g.id!=='nine')){const hr=g.from!=null?g.from:2;
  await state({hr,w:g.w},g.q.slice(1));await sheet('list');ok(!await can(go(g.id)),g.id+' ยังไม่รู้พอ ไปไม่ได้');
  await state({hr,w:g.w==='a'?'b':'a'},g.q);await sheet('list');ok(!await can(go(g.id)),g.id+' ผิดคน ไปไม่ได้');
  await state({hr,w:g.w},g.q);await sheet('list');await kx('go',g.id);s=await S();ok(g.id in s.gp&&s.hr===hr+g.h,g.id+' ไปแล้ว ใช้ '+g.h+' หน่วย');
  if(g.to!=null){await state({hr:g.to,w:g.w},g.q);await sheet('list');ok(!await can(go(g.id)),g.id+' หมดเขตแล้วไปไม่ได้')}
  if(g.from!=null){await state({hr:g.from-1,w:g.w},g.q);await sheet('list');ok(!await can(go(g.id)),g.id+' ก่อนเวลาไปไม่ได้')}}
await state({hr:10,w:'b',gp:{old:8}},'all');await sheet('list');ok(!await can(go('night')),'รถตู้คันเดียว ไปได้ทางเดียว');await close();
await state({hr:20},'all');await sheet('list');ok(!await can(go('nine')),'เก้าเล่มปกซีดไปบอกไม่ได้ แต่บอกเหตุผล');
ok(await p.evaluate(()=>/ขอเองไม่ได้/.test(document.querySelector('#sheet').innerText)),'เหตุผลของเก้าเล่มขึ้นบนแผ่น');
const MX=G.filter(g=>g.id!=='nine').reduce((a,g)=>a+g.n,0)-Math.min(...G.filter(g=>g.van).map(g=>g.n));ok(MX>=330,'ไปได้มากสุด '+MX+' เล่ม เกินสามร้อยพอให้พลาดได้หนึ่งกลุ่มเล็ก');
// ---------- 3 โต๊ะสามสาย ----------
const TA=['oteTape','buyerMsg','dogTape'],TB=['followSri','phumRule','panRescue','farList','radio52'],TC=['fakeMsg','slowVoice','ownRule'];
await state({hr:8},[...TA.slice(0,2)]);if(await cnt('[data-a=sheet][data-s=three]')){await sheet('three');ok(!await can('#sheet [data-k=chkA]'),'เสียงไม่ครบสาม ยังเทียบไม่ได้')}else ok(true,'ยังไม่มีแผ่นโต๊ะสามสาย');
const K=await p.evaluate(()=>({t:CASE.TRT.map(x=>[x[0],!!x[2]]),d:CASE.DOOR.map(x=>[x[0],x[3]]),m:CASE.MSG.map(x=>[x[0],!!x[2],!!x[3]])}));
ok(K.t.filter(x=>x[1]).length===2&&K.m.filter(x=>x[1]).length===4&&K.m.every(x=>x[1]||x[2]),'สองข้อจริง สี่บรรทัดจริง บรรทัดผิดทุกบรรทัดมีเหตุผล');
const good=K.t.filter(x=>x[1]).map(x=>x[0]),wrong=K.t.filter(x=>!x[1]).map(x=>x[0]);
for(const w of wrong){await state({hr:8},TA);await sheet('three');await kx('a',good[0]);await kx('a',w);await kx('chkA');s=await S();ok(s.hr===9&&!s.clues.includes('sameRoom')&&s.th.msg&&s.cond<100,'เสียง: '+w+' ผิด เสียสิบนาที บอกเหตุผล')}
await state({hr:8},TA);await sheet('three');for(const w of good)await kx('a',w);await kx('chkA');s=await S();ok(s.hr===8&&s.clues.includes('sameRoom'),'สามเสียง ถูกแล้วไม่เสียเวลา');
await state({hr:8},TB);await sheet('three');for(const [d,v] of K.d.slice(0,4)){await kx('d',d);await kx('v',v)}ok(!await can('#sheet [data-k=chkB]'),'ประตูไม่ครบห้า ตรวจไม่ได้');await kx('d',K.d[4][0]);await kx('v',K.d[4][1]);await kx('chkB');s=await S();ok(s.hr===8&&s.clues.includes('chain'),'ห้าประตู ผ่าน');
await state({hr:8},TB);await sheet('three');const B2=K.d.map(x=>x[1]);[B2[0],B2[1]]=[B2[1],B2[0]];for(let i=0;i<5;i++){await kx('d',K.d[i][0]);await kx('v',B2[i])}await kx('chkB');s=await S();ok(s.hr===9&&!s.clues.includes('chain')&&Object.keys(s.th.b).length===3,'สลับสองประตู เหลือที่ถูกไว้สาม');
const mg=K.m.filter(x=>x[1]).map(x=>x[0]);for(const x of K.m.filter(x=>!x[1])){await state({hr:8},TC);await sheet('three');for(const m of [...mg.slice(0,3),x[0]])await kx('m',m);await kx('chkC');s=await S();ok(s.hr===9&&!s.clues.includes('plain')&&!s.th.c[x[0]],'ข้อความ: '+x[0]+' ผิดแล้วหลุดออก')}
await state({hr:8},TC);await sheet('three');for(const m of mg)await kx('m',m);await kx('chkC');s=await S();ok(s.hr===8&&s.clues.includes('plain'),'สี่บรรทัด ผ่าน');
// ---------- 4 ฉากเช้า ----------
const pick=async(node,set={},cl='all')=>{await state({hr:33,node,phase:'node',after:'play',...set},cl);return p.evaluate(()=>[...document.querySelectorAll('[data-a=pick]')].map(b=>[!b.disabled,b.innerText]))};
for(const f of ['f1','f2','f3','f4','f5']){o=await pick(f,{},[]);ok(o.some(x=>x[0]),f+' ไปต่อได้แม้ไม่มีของเลย')}
o=await pick('f4');ok(o.length===4&&o.every(x=>x[0])&&!/ดีที่สุด|ถูกต้อง|แนะนำ/.test(o.map(x=>x[1]).join(' ')),'หกโมง มีสี่ทาง กดได้ทุกข้อ ไม่บอกว่าข้อไหนถูก');
o=await pick('f3');ok(o.length===3&&!/ดีที่สุด|ถูกต้อง|แนะนำ/.test(o.map(x=>x[1]).join(' ')),'เก้าเล่ม มีสามทาง');
const E=await p.evaluate(()=>{const g={line:9,market:19,dorm:12,stud:3,far:20},c=Object.keys(CASE.C),B={clues:c,flags:{otesafe:1,read:1},gp:g,sub:{n:5,boss:'sri',doer:'diw'},money:500,cond:50,heat:20,trust:80,hr:33,day:6},e=o=>CASE.N.f5({...B,...o}).choices[0].r({...B,...o})[2].end,no=x=>c.filter(k=>k!==x);
  return {best:e({}),read:e({flags:{otesafe:1}}),ote:e({flags:{read:1}}),b300:e({gp:{line:9,market:19,dorm:12,stud:3}}),b200:e({gp:{line:9,market:19,dorm:12}}),chain:e({clues:no('chain')}),slot:e({sub:{n:4,boss:'sri',doer:'x'}})}});
ok(E.best==='best'&&E.read==='found'&&E.ote==='found'&&E.b300==='found'&&E.b200==='reach'&&E.chain==='reach'&&E.slot==='reach','ผลของแต่ละเงื่อนไข '+JSON.stringify(E));
// ---------- 5 ไม่มีทางค้าง สายตามเวลา ----------
const acts=()=>p.evaluate(()=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll('[data-a=act]')].map(b=>[b.dataset.id,!b.disabled]))});
await state({hr:14,flags:{nap:'3',help:'3',calm:'3',ginger:'3'},money:0},[]);o=await acts();ok(o.idle&&!o.help,'ทำครบทั้งรอบ เงินหมด ยังให้เวลาเดินได้');
for(const [id,{t}] of Object.entries(CALLS)){const calls={...CALLS};for(const k in CALLS)if(CALLS[k].t>=t)delete calls[k];await state({hr:t-1,calls,cond:80,heat:10},[]);await click('[data-tab=dorm]');await p.evaluate(()=>document.querySelector('[data-a=act][data-id=help]:not([disabled]),[data-a=act][data-id=idle]').click());await p.evaluate(()=>{for(let i=0;i<8&&__game.S.phase!=='node';i++){const b=document.querySelector('[data-a=cont],[data-a=go],[data-a=callgo]');if(!b)break;b.click()}});s=await S();ok(s.node===id||s.calls[id],'นัด '+id+' มาตอนหน่วย '+t+' '+s.node)}
// ---------- 6 ความยุติธรรม ----------
const src=fs.readFileSync(path.join(__dirname,'..','case29.js'),'utf8'),lf=fs.readFileSync(path.join(__dirname,'..','life29.js'),'utf8');
o=await p.evaluate(()=>JSON.stringify([CASE.title,CASE.blurb]));ok(!/คุณนาย|บุญเรือน/.test(o)&&!/คุณนาย|บุญเรือน/.test(fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8').match(/s29:\[[^\]]*\]/)[0]),'ชื่อ เรื่องย่อ และปก ไม่เฉลยตอนก่อน');
ok(!/อำไพ|พี่ธาม|พี่จ้อย/.test(src+lf),'ไม่เอ่ยคนร้ายของตอนอื่น');ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(src+lf),'ไม่มีอีโมจิ');
const PL=await p.evaluate(()=>{const S={clues:Object.keys(CASE.C),flags:{read:1},mgs:{},money:999,cond:50,heat:20,hr:10,day:2,sub:{},gp:{},w3:{w:'a',at:10,u:{}}},o=[];Object.values(CASE.N).forEach(f=>f(S).choices.forEach(c=>o.push(c.l,c.s||'')));Object.values(CASE.T).forEach(a=>a.forEach(q=>['g','p'].forEach(k=>q[k]&&o.push(q[k][0]))));CASE.acts.forEach(a=>o.push(a.l));return o.filter(t=>/ครับ|ค่ะ|คะ(\s|$)|ผม(?!ยาว|สั้น)/.test(t))});ok(!PL.length,'ปุ่มของผู้เล่นไม่บอกเพศ '+PL.slice(0,4).join(' | '));
const OR=await p.evaluate(()=>{const got=new Set(['sameRoom','chain','plain','pack']),add=o=>{if(!o)return;[].concat(o.clue||[]).forEach(x=>got.add(x))};CASE.PLACES.forEach(q=>q.steps.forEach(x=>{const r=Array.isArray(x)?x:x.r;r[0].forEach(c=>got.add(c))}));Object.values(CASE.T).forEach(a=>a.forEach(q=>['g','p'].forEach(k=>q[k]&&add(q[k][2]))));return Object.keys(CASE.C).filter(c=>!got.has(c))});ok(!OR.length,'ทุกหลักฐานมีที่มา '+OR);
ok(await p.evaluate(()=>['boss','hand'].every(k=>CASE.cnt({clues:Object.keys(CASE.C)},k)>=CASE.need[k]+8)),'หลักฐานมีเกินเกณฑ์พอให้พลาดได้');
// ---------- 7 มินิเกมปลุกซอย: ทุกแผนที่แก้ได้ และเดาสุ่มไม่ค่อยถูก ----------
o=await p.evaluate(()=>{const h=CASE.mg.find(x=>x.type==='wake'),bad=[];let mn=1e9,mx=0;for(let sd=1;sd<=90;sd++){const box=document.createElement('div');document.body.append(box);const c=MG.TYPES.wake(box,{type:'wake',id:'x',title:'t',intro:'',risk:'',skip:{l:'ข้าม',c:''},win:{c:''},fail:{c:''},seed:sd*977,lvl:sd%3,cfg:h.cfg},{sfx(){},scene(){},done(){},scroll(){}});const a=c.state();a.maps.forEach(m=>{const r=m.sols/m.all;mn=Math.min(mn,m.sols);mx=Math.max(mx,r);if(m.sols<1||m.sols>Math.max(2,m.all*.05))bad.push([sd,m.sols,m.all])});c.solve(true);const z=c.state();if(z.over!=='win'||z.miss)bad.push([sd,z.over,z.miss]);c.stopped=true;box.remove()}return {bad:bad.slice(0,4),mn,mx:+mx.toFixed(3)}});ok(!o.bad.length,'ปลุกซอยเก้าสิบแบบ '+JSON.stringify(o));
// ---------- 8 หน้าจอ ----------
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:780});for(const [t,set] of [['play',{hr:14,heat:80,cond:20}],['list',{hr:20,gp:{stud:4,far:9}}],['three',{hr:20}],['f3',{hr:33,node:'f3',phase:'node',after:'play'}],['f4',{hr:33,node:'f4',phase:'node',after:'play'}],['mg',{hr:14}]]){await state(set,t==='three'?[...TA,...TB,...TC]:'all');if(t==='list'||t==='three')await sheet(t);
  if(t==='mg'){await p.evaluate(()=>{const box=document.createElement('div');box.id='mgx';document.querySelector('#main').prepend(box);const h=CASE.mg.find(x=>x.type==='wake');window.__c=MG.TYPES.wake(box,{type:'wake',id:'x',title:h.title,intro:h.intro,risk:'',skip:{l:h.skip.l,c:''},win:{c:''},fail:{c:''},seed:77,lvl:0,cfg:h.cfg},{sfx(){},scene(){},done(){},scroll(){}});__c.act('h1')});await p.waitForTimeout(700)}
  const o=await p.evaluate(()=>({x:document.documentElement.scrollWidth>innerWidth+1,s:[...document.querySelectorAll('#sheet button,#main button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<40&&!b.classList.contains('mgcalm')).map(b=>b.innerText.trim().slice(0,20)).filter(t=>t!=='ปิด')}));ok(!o.x&&!o.s.length,`จอ ${w} ${t} ไม่ล้น ${o.s}`);
  if(SH&&w===360){if(t==='list'||t==='three')await p.setViewportSize({width:w,height:2000});await p.screenshot({path:`${SH}/s29_${t}_${w}.png`,fullPage:true});await p.setViewportSize({width:w,height:780})}}}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
