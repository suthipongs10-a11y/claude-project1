// node tests/s33.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 6 ตอน 4: ปลดตู้ทุกสถานีแล้วไม่มีทางตัน ใครตอบแทนใครลงตัวแบบเดียว คนเดียวกันสุ่มแฟร์
// สามคำถาม โทรตามเจ้าของใบที่ 27 ม่านเตียง 23 คำที่ห้ามพูด และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s33');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const CALLS=Object.fromEntries(['c_hen','c_jo','c_sig','c_bag','c_mai','c_hide'].map(k=>[k,{t:1}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  for(const k of ['ask','nx','blf','rl'])if(!(k in s))delete S[k];localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count(),dis=sel=>p.evaluate(s=>{const e=document.querySelector(s);return !e||e.disabled},sel);
const close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click()),open=async k=>{await close();await click('[data-tab=dorm]');await click(`[data-a=sheet][data-s=${k}]`)};
const kx=k=>click(`#sheet [data-a=kx][data-k=${k}]`),ask=async(a,e)=>{await click(`#sheet [data-a=aska][data-v=${a}]`);await click(`#sheet [data-a=aske][data-v=${e}]`);await click('#sheet [data-a=askgo]')};
const shot=async nm=>{if(SH){fs.mkdirSync(SH,{recursive:true});await p.screenshot({path:path.join(SH,nm+'.png')})}};
await boot();let s,t;
// ---------- 1 คนเดียวกัน ----------
const fc=await p.evaluate(()=>{let bad=[],none=0,all=0;for(const L of [0,1,2])for(let sd=1;sd<=120;sd++)for(let i=0;i<4;i++){const last=i===3,o=MG.faceMake(MG.rng(sd*811+i),i,4,L,last);all++;const same=o.f.filter(f=>f.h.join()===o.h.join()).length;
  if(o.ans<0){none++;if(same)bad.push('none '+sd)}else if(same!==1||o.f[o.ans].h.join()!==o.h.join())bad.push('one '+sd+' '+same);
  const d=o.f.filter((f,j)=>j!==o.ans).map(f=>f.h.filter((x,k)=>x!==o.h[k]).length);if(Math.min(...d)<(L===0?2:1))bad.push('near '+L+' '+d)}return {bad:bad.slice(0,5),n:bad.length,none,all}});
ok(!fc.n,'คนเดียวกัน: '+fc.all+' ข้อ มีคำตอบเดียวเสมอ คนอื่นต่างอย่างน้อยหนึ่งจุด (ง่ายสุดสองจุด) '+fc.bad);ok(fc.none>0&&fc.none<=fc.all/4,'มีข้อที่ไม่มีใครตรง '+fc.none);
// ---------- 2 ใครตอบแทนใคร ----------
const sol=await p.evaluate(()=>{const o=[];for(let m=0;m<729;m++){const v=[0,1,2,3,4,5].map(i=>1+Math.floor(m/3**i)%3);if(!CASE.rlErr(v))o.push(v.join(''))}return o});ok(sol.length===1&&sol[0]==='232131','ใครตอบแทนใครลงตัวแบบเดียว '+sol);
const rl=async v=>{for(const [i,x] of v.entries())if(x)await click(`#sheet [data-k=rl][data-i="${i}"][data-v="${x}"]`)};
await state({hr:9},['rec']);ok(!await cnt('[data-a=sheet][data-s=roll]'),'ยังไม่รู้ว่าใครยืนตรงไหน ยังไม่มีแผ่นนี้');
const wrong=[];for(let i=0;i<6;i++){const v=[2,3,2,1,3,1];v[i]=1+v[i]%3;await state({hr:9,cond:60},['rec','near4']);await open('roll');await rl(v);await kx('ok');s=await S();wrong.push([s.clues.includes('proxy'),s.hr,s.cond,(s.last||{}).text||''])}
ok(wrong.every(w=>!w[0]&&w[1]===10&&w[2]===57),'วางผิด ไม่ได้หลักฐาน เสียสิบนาที ความสงบ −3 '+JSON.stringify(wrong.map(w=>w.slice(0,3))));ok(new Set(wrong.map(w=>w[3])).size===6,'ผิดแต่ละเบอร์บอกเหตุผลคนละข้อ');
await state({hr:9},['rec','near4']);await open('roll');await rl([2,3,2,1,3]);ok(await dis('#sheet [data-k=ok]'),'ยังไม่ครบหกเสียง กดวางไม่ได้');await rl([0,0,0,0,0,1]);await p.reload();await p.evaluate(()=>{window.__noTut=1});await open('roll');ok((await S()).rl.v.join('')==='232131','โหลดหน้าใหม่ ที่เลือกไว้ยังอยู่');await shot('roll');await kx('ok');s=await S();ok(s.clues.includes('proxy')&&s.hr===9,'วางถูก ได้หลักฐาน ไม่ใช้เวลา');await open('roll');ok(!await cnt('#sheet [data-k=rl]')&&!/ดาหลา/.test(await txt('#sheet')),'ไขแล้วแผ่นบอกคำตอบ แต่ไม่เอ่ยชื่อใคร');
// ---------- 3 ปลดตู้ ----------
const cut=await p.evaluate(()=>{const K=CASE,out={dead:[],min:99,free:[],seen:0},N=['n1','n2','n3','n4'],end=(S,i)=>{if(i===4){out.seen++;const got=new Set(S.clues);for(let k=0;k<40&&K.cutMiss({...S,clues:[...got]}).length;k++)K.acts.find(a=>a.id==='callcut').r({...S,clues:[...got]})[1].clue.forEach(c=>got.add(c));
    const want=Object.entries(K.GIVE).filter(([k])=>S.flags['cut_'+k]).flatMap(x=>x[1]);if(want.some(c=>!got.has(c)))out.dead.push(Object.keys(S.flags).join());return}
   K.N[N[i]](S).choices.filter(c=>!(c.r[2]&&c.r[2].end)).forEach((c,j)=>{const r=c.r(S),S2={...S,clues:[...S.clues,...[].concat(r[1].clue||[])],flags:{...S.flags,[r[1].flag]:1}};if(!c.s||!/ปลด/.test(c.l))out.free.push(c.l);end(S2,i+1)})};
  end({clues:[],flags:{},hr:6,day:2,cond:60,heat:10,trust:60,money:300,mgs:{},calls:{}},0);
  // ของในตู้ที่ดูเองได้ต้องอยู่ในรายการที่วิทยุถามได้ครบ
  out.lost=K.CARS.flatMap(([k,,ps])=>ps.flatMap(id=>K.PLACES.find(q=>q.id===id).steps.flatMap(st=>(Array.isArray(st)?st:st.r)[0])).filter(c=>!K.GIVE[k].includes(c)));return out});
ok(cut.seen>=30&&!cut.dead.length&&!cut.free.length,'ปลดตู้ได้ '+cut.seen+' แบบ ทุกแบบวิทยุถามของที่ค้างได้ครบ ไม่มีทางตัน '+cut.dead.slice(0,3));ok(!cut.lost.length,'ของทุกชิ้นในตู้ถามทางวิทยุได้ '+cut.lost);
await state({hr:5,cond:80,flags:{help:1}},['fullCup']);await click('[data-tab=people]');await click('[data-a=talk][data-w=somkid]');await click('[data-a=ans][data-k=g]');for(let i=0;i<9&&(await S()).node!=='n1';i++){const z=await S();if(z.phase==='chat')await p.evaluate(()=>__chat('mediate'));else if(z.phase==='dusk')await click('[data-a=dusk]');else if(z.phase==='sleep')await click('[data-a=sleep]');else break}
t=await txt('#main');ok(/ต้องทิ้งไว้หนึ่งตู้/.test(t)&&/ของที่ยังไม่ได้ดูจะไปกับตู้/.test(t)&&/ที่นั่งเบอร์ 21/.test(t),'ปุ่มปลดตู้บอกก่อนกดว่าอะไรจะไปกับมัน');await shot('cut');await click('[data-a=pick][data-i="1"]');s=await S();ok(s.flags.cut_seat&&s.clues.includes('fold4'),'ปลดแล้วคว้าของออกมาได้หนึ่งอย่าง');
await state({hr:9,flags:{cut_seat:1}},['fullCup']);ok(await dis('[data-a=ins][data-id=seat21]')&&/ปลดไปแล้ว/.test(await txt('#main')),'ตู้ที่ปลดแล้วเข้าไม่ได้ บอกเหตุผล');await shot('dorm_cut');
const act=async(id,hr,clues=[],x={})=>{await state({hr,money:320,heat:10,...x},clues);const sel=`[data-a=act][data-id=${id}]`;await click('[data-tab=dorm]');if(await dis(sel))return null;await click(sel);return S()};
s=await act('callcut',9,['fullCup'],{flags:{cut_seat:1}});ok(s&&['fold4','gingerWrap'].every(c=>s.clues.includes(c))&&s.hr===10,'วิทยุถามคนเฝ้าตู้ ได้ครั้งละสองเรื่อง');
await state({hr:9},[]);ok(!await cnt('[data-a=act][data-id=callcut]'),'ยังไม่มีตู้ไหนถูกปลด ไม่มีปุ่มวิทยุ');
// ---------- 4 สามคำถาม ----------
await state({hr:3},[]);ok(/คำถามข้อที่ 1 จาก 3/.test(await txt('#main')),'การ์ดบอกคำถามปัจจุบัน');
await state({hr:3,cond:60},['faces','ad']);await open('ask');await shot('ask');await ask('stolen','faces');s=await S();ok(!s.ask.own.ok&&s.hr===4&&s.cond===58&&s.ask.own.msg.length>15,'ตอบผิด เสียสิบนาที บอกเหตุผลของข้อนั้น');
if(!await cnt('#sheet [data-a=askgo]'))await open('ask');await ask('alive','faces');s=await S();ok(s.ask.own.ok&&s.hr===4&&s.clues.includes('soldDeath'),'ตอบถูก ไม่ใช้เวลา ได้หลักฐานใหม่');
const Q=await p.evaluate(()=>CASE.ask.map(q=>[q.id,q.opts.filter(o=>o.id===q.a).length,q.ev.every(e=>q.pool.includes(e)&&CASE.C[e]),q.opts.every(o=>o.id===q.a||q.no[o.id]),q.pool.every(c=>CASE.C[c])]));ok(Q.length===3&&Q.every(q=>q[1]===1&&q[2]&&q[3]&&q[4]),'ทุกข้อมีคำตอบเดียว ของที่ใช้ได้มีจริง และทุกคำตอบผิดมีเหตุผล');
// ---------- 5 ใบที่ 27 ----------
await state({hr:9},['card27']);ok(!await cnt('[data-a=act][data-id=call27]'),'ยังไม่รู้ว่าใบที่ 27 ไม่มีเจ้าของบนรถ ยังโทรไม่ได้');
s=await act('call27',20,['card27','noShow']);await adv({sg:1});s=await S();ok(s.flags.call27&&s.clues.includes('momCall')&&!await cnt('[data-a=act][data-id=call27]'),'โทรตามได้ครั้งเดียว');
await state({hr:33},['card27','noShow']);ok(!await cnt('[data-a=act][data-id=call27]'),'หลัง 07:30 โทรไม่ทันแล้ว');
ok(await p.evaluate(()=>!CASE.P.thanwa.show({flags:{},clues:[],hr:30})&&!CASE.suspects.includes('thanwa')),'คนสุดท้ายไม่โผล่ในรายชื่อก่อนถึงปลายทาง');
// ---------- 6 โจ้ ม่านเตียง 23 ----------
ok(await p.evaluate(()=>{const q=CASE.P.jo;return q.avail({hr:11,flags:{}})&&!q.avail({hr:12,flags:{}})&&q.lock({hr:12}).length>20}),'โจ้ลงที่ท่าเรือแดง');
s=await act('calljo',13);ok(s&&['joStill','vestTea','theeVoice'].every(c=>s.clues.includes(c)),'โทรหาโจ้ได้ครบ');
await state({hr:9,heat:60},['spareVest','oneQ']);ok(await dis('[data-a=ins][data-id=bed23]'),'รู้ตัว 60 ม่านเตียง 23 ปิด');s=await act('open',9,['spareVest','oneQ'],{heat:60});ok(s&&s.flags.open&&s.money===200&&!await dis('[data-a=ins][data-id=bed23]'),'ขอเปลี่ยนผ้าปูแล้วดูได้จนจบ');
// ---------- 7 ทางที่จบคดีทันทีบอกไว้บนปุ่ม ----------
ok(await p.evaluate(()=>{const S={clues:[],flags:{cut_din:1,cut_blue:1,cut_seat:1},hr:24,day:5,mgs:{}};return ['c_bag','c_hide','n4'].every(k=>CASE.N[k](S).choices.filter(c=>Array.isArray(c.r)&&c.r[2]&&c.r[2].end).every(c=>/จบคดีทันที|จะไม่มีใครเห็นเธออีก/.test(c.s)))}),'ทางที่จบคดีบอกไว้บนปุ่มทุกทาง');
await state({hr:9},['maiProxy','early','soldDeath']);ok(await cnt('.blf.new')>=1,'รู้ความจริงแล้วการ์ดที่เคยเชื่อพลิก');await shot('belief');
// ---------- 8 แฟร์ ----------
const fair=await p.evaluate(()=>{const got=new Set(),add=c=>[].concat(c||[]).forEach(x=>got.add(x)),S0={clues:Object.keys(CASE.C),flags:{},hr:10,day:2,cond:50,heat:10,trust:60,money:300,mgs:{},calls:{},talk:{},place:{}};
  CASE.PLACES.forEach(q=>q.steps.forEach(st=>{const r=Array.isArray(st)?st:st.r;add(r[0])}));Object.values(CASE.T).forEach(L=>L.forEach(t=>['g','p'].forEach(k=>t[k]&&t[k][2]&&add(t[k][2].clue))));CASE.ask.forEach(q=>add(q.got[1].clue));add('proxy');
  Object.values(CASE.N).forEach(f=>{try{f(S0).choices.forEach(c=>{const r=typeof c.r==='function'?c.r(S0):c.r;add(r[1]&&r[1].clue)})}catch(e){}});const C=CASE.C;return {miss:Object.keys(C).filter(c=>!got.has(c)),boss:[...got].filter(c=>C[c]&&C[c].boss).length,hand:[...got].filter(c=>C[c]&&C[c].hand).length,need:CASE.need}});
ok(fair.boss>=fair.need.boss+3&&fair.hand>=fair.need.hand+2,'ไม่จับโกหกเลยก็ถึงเกณฑ์ boss '+fair.boss+'/'+fair.need.boss+' hand '+fair.hand+'/'+fair.need.hand+' ได้เฉพาะทางอื่น: '+(fair.miss.join(',')||'ไม่มี'));
// ---------- 9 คำที่ห้ามพูด ----------
const ln=await p.evaluate(()=>{const K=CASE,o=[];K.chat.lines.forEach(l=>{if(l.t)o.push([l.w,l.t]);(l.m||[]).forEach(x=>o.push(x))});K.chat.quarrels.forEach(q=>{q.m.forEach(x=>o.push(x));Object.values(q.r).forEach(x=>o.push(['me',x]))});K.chat.pm.forEach(x=>{x.m.forEach(y=>o.push([x.w,y]));x.opts.forEach(z=>o.push([x.w,z.l+' '+z.r[0]]))});K.chat.del.forEach(x=>o.push([x.w,x.t+' '+x.q+' '+(x.ok||'')+' '+x.alt.text]));Object.values(K.chat.gossip).flat().forEach(x=>o.push(['g',x]));Object.entries(K.arcs).forEach(([w,a])=>{o.push([w,a.win+a.fail+a.reward.text]);a.beats.forEach(b=>{o.push([w,b.say]);b.opts.forEach(z=>o.push([w,z.l+' '+z.r[0]]))})});return o});
const inLn=re=>ln.filter(x=>re.test(x[1])).map(x=>x[0]+': '+x[1]);t=inLn(/ข้าวกล่อง|ดาหลา|ธันวา|ลำดวน/);ok(!t.length,'ไลน์ไม่เอ่ยชื่อที่ยังไม่ควรรู้ '+t);t=inLn(/บริสุทธิ์|ฆาตกร|คนร้าย|ตอบแทน|ซื้อความตาย|ขิง/);ok(!t.length,'ไลน์ไม่เฉลยเรื่องขานเบอร์ เรื่องชา และไม่ตัดสินใคร '+t);
ok(await p.evaluate(()=>!CASE.suspects.includes('box')&&!CASE.chat.extra.box&&!JSON.stringify([CASE.wrongWhy,CASE.endHints,CASE.hintEnd,CASE.accuseHint,CASE.ENDS,CASE.GOAT]).includes('คนขายข้าวกล่อง')),'คนขายข้าวกล่องไม่อยู่ในช่องชี้ตัว ตอนจบ และคำใบ้');
ok(await p.evaluate(()=>!/ดาหลา/.test(JSON.stringify([CASE.goal,CASE.blurb,CASE.first,CASE.accuseHint,CASE.hintEnd,CASE.endHints,CASE.gapHints,CASE.intro,CASE.chat.lines]))),'เป้าหมาย คำใบ้ และเรื่องย่อไม่เอ่ยชื่อใคร');
ok(await p.evaluate(()=>!/(ครับ|ค่ะ|คะ|ผม)(?=[”"]|$|\s)/.test(CASE.chat.pm.flatMap(x=>x.opts.map(o=>o.l)).concat(CASE.chat.quarrels.flatMap(q=>Object.values(q.r))).join('\n'))),'คำพูดของผู้เล่นไม่บอกเพศ');
// ---------- 10 ไม่ล้นจอ ----------
for(const W of [320,360,420]){await p.setViewportSize({width:W,height:740});const o=[];for(const [k,cl] of [['roll',['rec','near4','w27']],['ask',['faces','ad','lam19','paid','cold','unsent','women15','w27','count36']]]){await state({hr:19,flags:{cut_seat:1,cut_blue:1}},cl);o.push(await p.evaluate(()=>{const w=innerWidth;return [...document.querySelectorAll('#main *')].filter(e=>e.getBoundingClientRect().right>w+1&&e.offsetParent).map(e=>e.className+' '+Math.round(e.getBoundingClientRect().right)).slice(0,3)}));await shot('main_'+W);await open(k);o.push(await p.evaluate(()=>{const w=innerWidth;return [...document.querySelectorAll('#sheet *,#main *')].filter(e=>e.getBoundingClientRect().right>w+1&&e.offsetParent).map(e=>e.className+' '+Math.round(e.getBoundingClientRect().right)).slice(0,3)}));await shot(k+'_'+W)}ok(o.every(x=>!x.length),W+' ไม่ล้น '+JSON.stringify(o))}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
