// node tests/s34.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 7 ตอน 1: รื้อฉากทุกชั่วโมงแล้วไม่มีทางตัน แผ่นเทียบเทกลงตัวแบบเดียว มินิเกมเทียบเทกสุ่มแฟร์
// สามคำถาม โทรหาหลาน ห้องซักผ้า คำที่ห้ามพูด และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s34');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const CALLS=Object.fromEntries(['c_ghost','c_waen','c_sig','c_tape','c_dao','c_lie'].map(k=>[k,{t:1}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  for(const k of ['ask','nx','blf','tk'])if(!(k in s))delete S[k];localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count(),dis=sel=>p.evaluate(s=>{const e=document.querySelector(s);return !e||e.disabled},sel);
const close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click()),open=async k=>{await close();await click('[data-tab=dorm]');await click(`[data-a=sheet][data-s=${k}]`)};
const kx=k=>click(`#sheet [data-a=kx][data-k=${k}]`),ask=async(a,e)=>{await click(`#sheet [data-a=aska][data-v=${a}]`);await click(`#sheet [data-a=aske][data-v=${e}]`);await click('#sheet [data-a=askgo]')};
const shot=async nm=>{if(SH){fs.mkdirSync(SH,{recursive:true});await p.screenshot({path:path.join(SH,nm+'.png')})}};
await boot();let s,t;
// ---------- 1 มินิเกมเทียบเทก ----------
const tk=await p.evaluate(()=>{const bad=[];let all=0,od=0;for(const L of [0,1,2])for(let sd=1;sd<=150;sd++)for(let i=0;i<3;i++){const o=MG.takeMake(MG.rng(sd*811+i),i,L);all++;const df=Object.keys(o.a).filter(k=>JSON.stringify(o.a[k])!==JSON.stringify(o.b[k])),o1=[].concat(o.od||[]).map(x=>x.k||x);if(o1.length)od++;
  const er=[].concat(o.er).map(x=>x.k||x);if(!er.length||er.some(k=>!df.includes(String(k)))||o1.some(k=>er.includes(k))||df.length!==er.length+o1.length)bad.push(L+' '+sd+' '+i+' '+df+'|'+er+'|'+o1)}return {bad:bad.slice(0,4),n:bad.length,all,od}});
ok(!tk.n,'เทียบเทก: '+tk.all+' ภาพ ของที่ต่างกันคือของที่ผิดกับของที่สั่งย้ายเท่านั้น '+tk.bad);ok(tk.od>0,'มีของที่ผู้กำกับสั่งย้ายเป็นตัวหลอก '+tk.od);
// ---------- 2 แผ่นเทียบเทก ----------
const sol=await p.evaluate(()=>{const o=[];for(let m=0;m<1024;m++)for(let w=0;w<9;w++){const v=[0,1,2,3,4].map(i=>1+Math.floor(m/4**i)%4),u=[1+w%3,1+Math.floor(w/3)];if(!CASE.tkErr({v,w:u}))o.push(v.join('')+u.join(''))}return o});ok(sol.length===1&&sol[0]==='3334323','แผ่นเทียบเทกลงตัวแบบเดียว '+sol);
ok(await p.evaluate(()=>CASE.TROW.every((r,i)=>r[1].every((x,k)=>r[1].filter(y=>y===x).length===(k+1===CASE.TKO[i]?1:3)))),'แต่ละแถวมีช่องเดียวที่ไม่เหมือนเพื่อน');
const put=async v=>{for(const [i,x] of v.entries())if(x)await click(i<5?`#sheet [data-k=tk][data-i="${i}"][data-v="${x}"]`:`#sheet [data-k=tw][data-i="${i-5}"][data-v="${x}"]`)},RIGHT=[3,3,3,4,3,2,3];
await state({hr:9},['feet3']);ok(!await cnt('[data-a=sheet][data-s=takes]'),'ยังดูเทปไม่ครบ ยังไม่มีแผ่นนี้');
const wrong=[];for(let i=0;i<7;i++){const v=[...RIGHT];v[i]=1+v[i]%(i<5?4:3);await state({hr:9,cond:60},['feet3','watch3']);await open('takes');await put(v);await kx('ok');s=await S();wrong.push([s.clues.includes('swap'),s.hr,s.cond,(s.last||{}).text||''])}
ok(wrong.every(w=>!w[0]&&w[1]===10&&w[2]===57),'วางผิด ไม่ได้หลักฐาน เสียสิบนาที ขวัญกอง −3 '+JSON.stringify(wrong.map(w=>w.slice(0,3))));ok(new Set(wrong.map(w=>w[3])).size===7,'ผิดแต่ละแถวบอกเหตุผลคนละข้อ');
await state({hr:9},['feet3','watch3']);await open('takes');await put([3,3,3,4,3,2]);ok(await dis('#sheet [data-k=ok]'),'ยังไม่ครบ กดเทียบไม่ได้');await put([0,0,0,0,0,0,3]);await p.reload();await p.evaluate(()=>{window.__noTut=1});await open('takes');ok((await S()).tk.v.join('')==='33343','โหลดหน้าใหม่ ที่เลือกไว้ยังอยู่');await shot('takes');await kx('ok');s=await S();ok(s.clues.includes('swap')&&s.hr===9,'วางถูก ได้หลักฐาน ไม่ใช้เวลา');await open('takes');ok(!/ป๋อง|นับดาว/.test(await txt('#sheet')),'ไขแล้วแผ่นบอกคำตอบ แต่ไม่เอ่ยชื่อใคร');
// ---------- 3 รื้อฉาก ----------
const cut=await p.evaluate(()=>{const K=CASE,out={dead:[],seen:0,free:[]},N=['n1','n2','n3','n4'],end=(S,i)=>{if(i===4){out.seen++;const got=new Set(S.clues);for(let k=0;k<40&&K.cutMiss({...S,clues:[...got]}).length;k++)K.acts.find(a=>a.id==='crate').r({...S,clues:[...got]})[1].clue.forEach(c=>got.add(c));
    if(Object.values(K.GIVE).flat().some(c=>c!=='flies'&&!got.has(c)))out.dead.push([...S.clues].join());return}
   K.N[N[i]](S).choices.filter(c=>!(c.r[2]&&c.r[2].end)).forEach(c=>{const r=typeof c.r==='function'?c.r(S):c.r;if(!c.s)out.free.push(c.l);end({...S,clues:[...S.clues,...[].concat(r[1].clue||[])],flags:{...S.flags,[r[1].flag]:1}},i+1)})};
  for(const c0 of [[],['oilPuff','twoTags','redWheel'],['wheelTrack','blackBed','gum','feet3','watch3','powder3','tail3']])end({clues:c0,flags:{},hr:6,day:2,cond:60,heat:10,trust:60,money:300,mgs:{},calls:{}},0);
  out.lost=K.PARTS.flatMap(([k,,ps])=>ps.flatMap(id=>K.PLACES.find(q=>q.id===id).steps.flatMap(st=>(Array.isArray(st)?st:st.r)[0])).filter(c=>!K.GIVE[k].includes(c)));
  out.fly=K.cutMiss({clues:['redWheel','flySlip'],flags:{cut_set:1}});return out});
ok(cut.seen>=30&&!cut.dead.length&&!cut.free.length,'รื้อฉากได้ '+cut.seen+' แบบ ของที่ดูไม่ทันหาในลังได้ครบ ไม่มีทางตัน '+cut.dead.slice(0,3));ok(!cut.lost.length&&cut.fly.join()==='flies','ของทุกชิ้นในฉากอยู่ในลังได้ '+cut.lost+' '+cut.fly);
await state({hr:5,cond:80,flags:{help:1}},['twoTags']);await click('[data-tab=people]');await click('[data-a=talk][data-w=mike]');await click('[data-a=ans][data-k=g]');for(let i=0;i<9&&(await S()).node!=='n1';i++){const z=await S();if(z.phase==='chat')await p.evaluate(()=>__chat('mediate'));else if(z.phase==='dusk')await click('[data-a=dusk]');else if(z.phase==='sleep')await click('[data-a=sleep]');else break}
t=await txt('#main');ok(/รื้อฉากที่หนึ่ง/.test(t)&&/ยังมีของที่ยังไม่ได้ดู 1 อย่าง/.test(t),'ปุ่มรื้อฉากบอกก่อนกดว่ายังเหลืออะไรที่ไม่ได้ดู');await shot('cut');await click('[data-a=pick][data-i="0"]');s=await S();ok(s.flags.cut_make&&s.clues.includes('oilPuff'),'ขอดูก่อนลงลังได้หนึ่งอย่าง');
await state({hr:9,flags:{cut_make:1}},['twoTags']);ok(await dis('[data-a=ins][data-id=makeup]')&&/ลัง/.test(await txt('#main')),'ฉากที่รื้อแล้วเข้าไม่ได้ และบอกว่าหาในลังได้');await shot('dorm_cut');
const act=async(id,hr,clues=[],x={})=>{await state({hr,money:320,heat:10,...x},clues);const sel=`[data-a=act][data-id=${id}]`;await click('[data-tab=dorm]');if(await dis(sel))return null;await click(sel);return S()};
s=await act('crate',9,[],{flags:{cut_make:1}});ok(s&&['oilPuff','twoTags'].every(c=>s.clues.includes(c))&&s.hr===10,'หาของในลัง ได้ครั้งละสองอย่าง');
await state({hr:9},[]);ok(!await cnt('[data-a=act][data-id=crate]'),'ยังไม่รื้อฉากไหน ไม่มีปุ่มลัง');
// ---------- 4 สามคำถาม ----------
await state({hr:3},[]);ok(/คำถามข้อที่ 1 จาก 3/.test(await txt('#main')),'การ์ดบอกคำถามปัจจุบัน');
await state({hr:3,cond:60},['stiff','toe3']);await open('ask');await shot('ask');await ask('take4','stiff');s=await S();ok(!s.ask.when.ok&&s.hr===4&&s.cond===58&&s.ask.when.msg.length>15,'ตอบผิด เสียสิบนาที บอกเหตุผลของข้อนั้น');
if(!await cnt('#sheet [data-a=askgo]'))await open('ask');await ask('before3','stiff');s=await S();ok(s.ask.when.ok&&s.hr===4&&s.clues.includes('early34'),'ตอบถูก ไม่ใช้เวลา ได้หลักฐานใหม่');
const Q=await p.evaluate(()=>CASE.ask.map(q=>[q.id,q.opts.filter(o=>o.id===q.a).length,q.ev.every(e=>q.pool.includes(e)&&CASE.C[e]),q.opts.every(o=>o.id===q.a||q.no[o.id]),q.pool.every(c=>CASE.C[c])]));ok(Q.length===3&&Q.every(q=>q[1]===1&&q[2]&&q[3]&&q[4]),'ทุกข้อมีคำตอบเดียว ของที่ใช้ได้มีจริง และทุกคำตอบผิดมีเหตุผล');
// ---------- 5 โทรหาหลาน ----------
await state({hr:9},['stiff']);ok(!await cnt('[data-a=act][data-id=call27]'),'ยังไม่เจอเบอร์บนฝากล่องข้าว ยังโทรไม่ได้');
s=await act('call27',20,['granNum']);await adv({sg:1});s=await S();ok(s.flags.call27&&s.clues.includes('granCall')&&!await cnt('[data-a=act][data-id=call27]'),'โทรหาหลานได้ครั้งเดียว');
await state({hr:33},['granNum']);ok(!await cnt('[data-a=act][data-id=call27]'),'หลัง 06:30 โทรไม่ทันแล้ว');
// ---------- 6 พี่แหวน ห้องซักผ้า โคม ----------
ok(await p.evaluate(()=>{const q=CASE.P.waen;return q.avail({hr:11,flags:{}})&&!q.avail({hr:12,flags:{}})&&q.lock({hr:12}).length>20}),'พี่แหวนหลับตั้งแต่ตีสาม');
s=await act('wake',13);ok(s&&['smell3','empty12'].every(c=>s.clues.includes(c)),'ปลุกพี่แหวนได้ครบ');
await state({hr:9,heat:60},['stiff']);ok(await dis('[data-a=ins][data-id=wash]'),'รู้ตัว 60 ห้องซักผ้าล็อก');s=await act('open',9,['stiff'],{heat:60});ok(s&&s.flags.open&&s.money===200&&!await dis('[data-a=ins][data-id=wash]'),'ขอกุญแจดอกใหญ่แล้วเข้าได้จนจบ');
await state({hr:3,place:{set12:1}},['redWheel']);t=await dis('[data-a=ins][data-id=set12]');await state({hr:3,place:{set12:1}},['redWheel','flySlip']);ok(t&&!await dis('[data-a=ins][data-id=set12]'),'โคมเหนือเตียงดูได้หลังมีคนหลุดปาก');
// ---------- 7 ทางที่จบคดีทันทีบอกไว้บนปุ่ม ----------
ok(await p.evaluate(()=>{const S={clues:[],flags:{cut_make:1,cut_set:1,cut_corr:1},hr:24,day:5,mgs:{}};return ['c_tape','c_lie','n4'].every(k=>CASE.N[k](S).choices.filter(c=>Array.isArray(c.r)&&c.r[2]&&c.r[2].end).every(c=>/จบคดีทันที|ไม่มีใครรู้ว่าคุณอยู่ที่นี่/.test(c.s)))}),'ทางที่จบคดีบอกไว้บนปุ่มทุกทาง');
await state({hr:9},['swap','early34','plaiGown']);ok(await cnt('.blf.new')>=1,'รู้ความจริงแล้วการ์ดที่เคยเชื่อพลิก');await shot('belief');
// ---------- 8 แฟร์ ----------
const fair=await p.evaluate(()=>{const got=new Set(),add=c=>[].concat(c||[]).forEach(x=>got.add(x)),S0={clues:Object.keys(CASE.C),flags:{},hr:10,day:2,cond:50,heat:10,trust:60,money:300,mgs:{},calls:{},talk:{},place:{}};
  CASE.PLACES.forEach(q=>q.steps.forEach(st=>{const r=Array.isArray(st)?st:st.r;add(r[0])}));Object.values(CASE.T).forEach(L=>L.forEach(t=>['g','p'].forEach(k=>t[k]&&t[k][2]&&add(t[k][2].clue))));CASE.ask.forEach(q=>add(q.got[1].clue));add('swap');
  Object.values(CASE.N).forEach(f=>{try{f(S0).choices.forEach(c=>{const r=typeof c.r==='function'?c.r(S0):c.r;add(r[1]&&r[1].clue)})}catch(e){}});const C=CASE.C;return {miss:Object.keys(C).filter(c=>!got.has(c)),boss:[...got].filter(c=>C[c]&&C[c].boss).length,hand:[...got].filter(c=>C[c]&&C[c].hand).length,need:CASE.need}});
ok(fair.boss>=fair.need.boss+3&&fair.hand>=fair.need.hand+2,'ไม่จับโกหกเลยก็ถึงเกณฑ์ boss '+fair.boss+'/'+fair.need.boss+' hand '+fair.hand+'/'+fair.need.hand+' ได้เฉพาะทางอื่น: '+(fair.miss.join(',')||'ไม่มี'));
// ---------- 9 คำที่ห้ามพูด ----------
const ln=await p.evaluate(()=>{const K=CASE,o=[];K.chat.lines.forEach(l=>{if(l.t)o.push([l.w,l.t]);(l.m||[]).forEach(x=>o.push(x))});K.chat.quarrels.forEach(q=>{q.m.forEach(x=>o.push(x));Object.values(q.r).forEach(x=>o.push(['me',x]))});K.chat.pm.forEach(x=>{x.m.forEach(y=>o.push([x.w,y]));x.opts.forEach(z=>o.push([x.w,z.l+' '+z.r[0]]))});K.chat.del.forEach(x=>o.push([x.w,x.t+' '+x.q+' '+(x.ok||'')+' '+x.alt.text]));Object.values(K.chat.gossip).flat().forEach(x=>o.push(['g',x]));Object.entries(K.arcs).forEach(([w,a])=>{o.push([w,a.win+a.fail+a.reward.text]);a.beats.forEach(b=>{o.push([w,b.say]);b.opts.forEach(z=>o.push([w,z.l+' '+z.r[0]]))})});return o});
const inLn=re=>ln.filter(x=>re.test(x[1])).map(x=>x[0]+': '+x[1]);t=inLn(/คนทำข้าว|คนขายข้าว|ป๋อง|นับดาว/);ok(!t.length,'ไลน์ไม่เอ่ยคนที่ไม่อยู่ในกลุ่ม '+t);t=inLn(/บริสุทธิ์|ฆาตกร|คนร้าย|นอนแทน|สลับเตียง|ล้อแดง|องุ่น|หมากฝรั่ง|ปกเสื้อ|ยี่สิบแปด/);ok(!t.length,'ไลน์ไม่เฉลยเรื่องเทกสาม เรื่องเตียง และไม่ตัดสินใคร '+t);
ok(await p.evaluate(()=>!CASE.suspects.includes('box')&&!CASE.chat.extra.box&&!JSON.stringify([CASE.wrongWhy,CASE.endHints,CASE.hintEnd,CASE.accuseHint,CASE.ENDS,CASE.GOAT]).includes('คนทำข้าว')),'คนทำข้าวไม่อยู่ในช่องชี้ตัว ตอนจบ และคำใบ้');
ok(await p.evaluate(()=>!/ป๋อง|นับดาว/.test(JSON.stringify([CASE.goal,CASE.blurb,CASE.first,CASE.accuseHint,CASE.hintEnd,CASE.endHints,CASE.gapHints,CASE.intro,CASE.chat.lines]))),'เป้าหมาย คำใบ้ และเรื่องย่อไม่เอ่ยชื่อใคร');
ok(await p.evaluate(()=>!/(ครับ|ค่ะ|คะ|ผม)(?=[”"]|$|\s)/.test(CASE.chat.pm.flatMap(x=>x.opts.map(o=>o.l)).concat(CASE.chat.quarrels.flatMap(q=>Object.values(q.r))).join('\n'))),'คำพูดของผู้เล่นไม่บอกเพศ');
// ---------- 10 ไม่ล้นจอ ----------
for(const W of [320,360,420]){await p.setViewportSize({width:W,height:740});const o=[];for(const [k,cl] of [['takes',['feet3','watch3','powder3']],['ask',['toe3','up11','stiff','cold','watch3','smell3','jermNote','pay40','count11']]]){await state({hr:19,flags:{cut_make:1,cut_set:1,cut_corr:1}},cl);o.push(await p.evaluate(()=>{const w=innerWidth;return [...document.querySelectorAll('#main *')].filter(e=>e.getBoundingClientRect().right>w+1&&e.offsetParent).map(e=>e.className+' '+Math.round(e.getBoundingClientRect().right)).slice(0,3)}));await shot('main_'+W);await open(k);o.push(await p.evaluate(()=>{const w=innerWidth;return [...document.querySelectorAll('#sheet *,#main *')].filter(e=>e.getBoundingClientRect().right>w+1&&e.offsetParent).map(e=>e.className+' '+Math.round(e.getBoundingClientRect().right)).slice(0,3)}));await shot(k+'_'+W)}ok(o.every(x=>!x.length),W+' ไม่ล้น '+JSON.stringify(o))}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
