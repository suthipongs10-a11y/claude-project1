// node tests/ends_s24.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s24 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s24');
const T=TRUE.s24,seen=new Set();let bad=0,n=0;
const LTD={m:{mirrorShot:['chot'],klinNight:['klin','phas'],kampNight:['kampon','loet'],loetNight:['loet','phas'],wasanNight:['wasan'],choeiNight:['choei','loet']},run:1,miss:0},CL={wreath:1};
const BOSS=['house43','sootLeft','floorRing','lampOld','lampOil','matTied','scarRing','darkPot','wasanPant','lampMan','joiSlip','joiHam','bandHand'];
const HAND=['hammer','ragHalf','claySeal','stoveCold','klinWalk','keyH7','aloeNote','klinSlip'];
const END={f1:0,f2:0,pj1:0,pj2:3,pj3:2,f3:0,f4:0},MUTE={...END,f3:2};
const CALLS=Object.fromEntries(['c_first','c_bell','c_house','c_klin','c_lamp'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=CL,drop=[],tp=LTD,picks=END,node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,tp,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.lt=JSON.parse(JSON.stringify(tp));
   S.hr=roll?roll===1?5:roll:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,tp,hr,cond,heat,trust,roll||0,CALLS]);
 if(roll&&trust<25){await click('[data-tab=dorm]');await click('[data-a=act][data-id=dry]')}
 else if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=klin]');await click('[data-a=ans][data-k=g]')}
 else if(node)await p.evaluate(x=>{const S=__game.S;S.node=x;S.phase='node';S.after='play';document.querySelector('[data-tab=dorm]').click()},node);
 else{const miss=await p.evaluate(f=>__fill(f),fill);if(miss.length)throw new Error('เลือกไม่ได้ '+miss);if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้')}
 await adv(picks);const s=await S();
 const r=await p.evaluate(()=>{const e=__game.S.end;return {v:(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '),m:document.querySelector('#main').innerText,title:CASE.ENDS[e?.id]?.[0],hint:(CASE.endHints||{})[e?.id],he:CASE.hintEnd,good:CASE.good.includes(e?.id),
   body:e&&e.id==='goat'?CASE.GOAT[e.who]:e&&CASE.ENDS[e.id][1],tail:e&&e.id==='goat'?CASE.goatTail:''}});
 const miss=[],flat=x=>x.replace(/\s+/g,'');const scr=flat(r.m);
 if(!s.end||s.end.id!==want||(who&&s.end.who!==who))miss.push('ตอนจบ '+JSON.stringify(s.end)+' phase '+s.phase+' '+s.node);
 if(!r.title||!scr.includes(flat(r.title)))miss.push('ไม่มีชื่อตอนจบบนจอ');
 if(!r.body||!scr.includes(flat(r.body))||r.tail&&!scr.includes(flat(r.tail)))miss.push('เนื้อความตอนจบไม่ขึ้น');
 if(!why)miss.push('ข้อสอบนี้ไม่ได้ระบุข้อความบอกเหตุ');else if(!r.v.includes(why))miss.push('ป้ายผลไม่มี "'+why+'"');
 if(text&&!r.m.includes(text))miss.push('จอไม่มี "'+text+'"');if(not&&r.m.includes(not))miss.push('จอไม่ควรมี "'+not+'"');
 if(!r.hint)miss.push('ไม่มี endHints');if(!r.good&&!scr.includes(flat(r.he)))miss.push('ไม่มีคำใบ้ท้ายจอ (hintEnd)');if(r.good&&scr.includes(flat(r.he)))miss.push('ตอนจบดีไม่ควรมี hintEnd');
 if(/undefined|NaN|\[object/.test(r.m))miss.push('มี undefined บนจอ');if(/หอพัก|ผู้เช่า|พี่จุ๋ม|ป้าสมร/.test(r.m))miss.push('มีคำของหอ: '+r.m.match(/.{0,20}(หอพัก|ผู้เช่า|พี่จุ๋ม|ป้าสมร).{0,20}/)[0]);
 if(miss.length)bad++;seen.add(want);console.log(miss.length?'FAIL':'ok  ',tag.padEnd(14),'→',s.end&&s.end.id+(s.end.who?':'+s.end.who:''),miss.join(' · '),'|',r.v.slice(0,170));
 if(SH)await p.screenshot({path:`${SH}/s24_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ชี้ถูกตัว',text:'น้ำมนต์เป็นคนถือไม้ขีด'});
await run('best_edge','best',{fill:T,cond:30,flags:{},picks:{...END,f3:1},drop:[BOSS[0],...BOSS.slice(2,5),BOSS[6],...HAND.slice(6)],why:'ชี้ถูกตัว',not:'น้ำมนต์เป็นคนถือไม้ขีด'});
await run('best_unsign','best',{fill:T,hr:35,flags:{...CL,signed:1,unsign:1},why:'ชี้ถูกตัว',text:'ใบรับรองเปล่าที่คุณฉีก'});
await run('reach_n4','reach',{fill:{...T,why:'flee'},why:'สรุปยังผิด 1 ช่อง'});
await run('f_cond29','found',{fill:T,cond:29,why:'ของที่ยังแห้งเหลือน้อยเกินไป'});
await run('f_mute','found',{fill:T,picks:MUTE,why:'เขายังไม่รู้ว่านายช่างจะให้ดูหน้าไหน'});
await run('f_nopage','found',{fill:T,drop:['page43'],picks:MUTE,why:'เขายังไม่รู้ว่านายช่างจะให้ดูหน้าไหน'});
await run('first','first',{fill:T,flags:{signed:1},why:'เซ็นใบรับรองเปล่าเป็นคนแรก'});
});
await part('b',async()=>{
await run('n3','reach',{fill:{...T,why:'burn',cause:'money'},why:'สรุปยังผิด 2 ช่อง'});
await run('reach_b5','reach',{fill:T,drop:[BOSS[0],...BOSS.slice(2,9)],why:'หลักฐานไม่พอ'});
await run('reach_h5','reach',{fill:T,drop:HAND.slice(5),why:'หลักฐานเรื่องค้อนมีไม่ถึงหกชิ้น'});
await run('reach_light','reach',{fill:T,drop:['lampMan'],tp:{miss:0},picks:{...END,f1:1},why:'แผ่นแสงยังไม่ครบ'});
await run('reach_sleep','reach',{fill:T,drop:['matTied','scarRing','joiSlip'],why:'ยังไม่มีอะไรหักล้างคำที่เขาบอกว่าหลับอยู่บนเสื่อ'});
await run('reach_doer','reach',{fill:{...T,doer:'loet'},why:'คนที่เก็บค้อนไว้ยังไม่ถูก'});
await run('mother','mother',{fill:{...T,boss:'klin'},why:'ชี้ถูกครึ่งเดียว'});
await run('mother_node','mother',{node:'c_klin',hr:25,picks:{c_klin:2},why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});});
await part('c',async()=>{for(const w of ['kampon','loet','wasan','choei','chot','nipa','nammon','tawan'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});});
await part('d',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
await run('sink','sink',{roll:1,cond:2,why:W});
await run('close','close',{roll:1,heat:98,why:W});
await run('goat_doer','goat',{fill:{...T,boss:'none',doer:'loet'},who:'loet',why:'ชี้'});
await run('gone','gone',{node:'c_lamp',hr:31,picks:{c_lamp:1},why:W});
await run('walk','walk',{node:'n4',hr:24,picks:{n4:2},why:W});
await run('empty','empty',{roll:11,trust:1,why:W});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==11){bad++;console.log('FAIL ตอนจบต้องมี 11 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
