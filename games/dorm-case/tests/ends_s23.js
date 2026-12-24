// node tests/ends_s23.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s23 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s23');
const T=TRUE.s23,seen=new Set();let bad=0,n=0;
const WD={v:{out:0,old:1,lin:0,ward:0,kit:0},run:1,miss:0},CL={named:1};
const BOSS=['planOld','callBill','genKey','fuelRow','tapeMatch','cuffSoot','darSlip','smokeRoad'];
const HAND=['shoeKnot','dragLine','flap9','suitDust','blankWit','docCall','theemAdmit'];
const CALLS=Object.fromEntries(['c_sign','c_test','c_shut','c_loet','c_boat'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=CL,drop=[],tp=WD,picks={},node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,tp,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.wl=JSON.parse(JSON.stringify(tp));
   S.hr=roll?roll===1?5:roll:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,tp,hr,cond,heat,trust,roll||0,CALLS]);
 if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=klin]');await click('[data-a=ans][data-k=g]')}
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
 if(SH)await p.screenshot({path:`${SH}/s23_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ชี้ถูกตัว',text:'เสียงสวดบนชั้นสอง'});
await run('best_edge','best',{fill:T,cond:30,flags:{},drop:[...BOSS.slice(0,2),...HAND.slice(5)],why:'ชี้ถูกตัว',not:'เสียงสวดบนชั้นสอง'});
await run('best_unsign','best',{fill:T,hr:35,flags:{...CL,signed:1,unsign:1},why:'ชี้ถูกตัว',text:'ใบให้การเปล่าที่คุณฉีก'});
await run('f_n4','found',{fill:{...T,why:'kin'},why:'สรุปยังผิด 1 ช่อง'});
await run('f_cond29','found',{fill:T,cond:29,why:'อากาศในตึกแย่'});
await run('noroad','reach',{fill:T,drop:['smokeRoad'],tp:{miss:0},why:'แผ่นวัดตึกยังไม่ครบ'});await run('noroad_n4','reach',{fill:{...T,why:'kin'},drop:['smokeRoad'],tp:{miss:0},why:'แผ่นวัดตึกยังไม่ครบ'});
await run('blank','blank',{fill:T,flags:{signed:1},why:'เซ็นใบให้การเปล่า'});
await run('blank_n4','blank',{fill:{...T,why:'heir'},flags:{signed:1},why:'เซ็นใบให้การเปล่า'});
for(const v of ['heart','hit','poison','fall'])await run('cause_'+v,'heart',{fill:{...T,cause:v},why:'บอกเหตุที่ตายผิด'});});
await part('b',async()=>{
for(const v of ['bed','gen','linen','top'])await run('where_'+v,'reach',{fill:{...T,where:v},why:'บอกที่ตายผิด'});
await run('reach_b4','reach',{fill:T,drop:BOSS.slice(4,7),why:'หลักฐานไม่พอ'});
await run('reach_h4','reach',{fill:T,drop:HAND.slice(4),why:'มัดคนย้ายร่างมีไม่ถึงห้าชิ้น'});
await run('reach_doer','reach',{fill:{...T,doer:'joi'},why:'คนที่ย้ายร่างยังไม่ถูก'});
await run('half','half',{fill:{...T,boss:'none'},why:'คุณธีมคือคนย้ายร่างจริง'});
await run('half_b','half',{fill:{...T,boss:'theem'},why:'คุณธีมคือคนย้ายร่างจริง'});});
await part('c',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
for(const w of ['loet','klin','choei','joi','nammon','ek','luangsuk','tawan'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});
await run('goat_doer','goat',{fill:{...T,doer:'joi',boss:'none'},who:'joi',why:'ชี้'});});
await part('d',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
await run('air','air',{roll:1,cond:2,why:W});
await run('plaster','plaster',{roll:1,heat:98,why:W});
await run('asleep','asleep',{node:'c_shut',hr:21,picks:{c_shut:2},why:W});
await run('walk','walk',{node:'n4',hr:24,picks:{n4:2},why:W});
await run('empty','empty',{roll:11,trust:1,why:W});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==12){bad++;console.log('FAIL ตอนจบต้องมี 12 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
