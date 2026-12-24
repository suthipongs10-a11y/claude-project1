// node tests/ends_s22.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s22 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s22');
const T=TRUE.s22,seen=new Set();let bad=0,n=0;
const AL={put:{up:['loet','hallLog'],wt:['klin','strapOld'],bg:['wasan','fourDents'],hm:['none','emptyLoop']},miss:0,done:1},OK={st_klin:'ok',st_loet:'ok',st_wasan:'ok',hamK:'board',hamL:'book',hamW:'step'};
const BOSS=['alone','receipt49','filmHall','deskLoan','wasanSlip','chalkIn','choeiLate','filmDesk'];
const HAND=['darOrder','assetCut','newTag','inkPen','keyLost','dustLine','lawAsk'];
const CALLS=Object.fromEntries(['c_offer','c_roof','c_dark','c_rain','c_last'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=OK,drop=[],tp=AL,picks={},node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,tp,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.tr=JSON.parse(JSON.stringify(tp));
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
 if(SH)await p.screenshot({path:`${SH}/s22_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ชี้ถูกตัว',not:'ค่าเสียเวลา เขาติ๊ก'});
await run('best_edge','best',{fill:T,cond:30,drop:[...BOSS.slice(5),...HAND.slice(5)],why:'ชี้ถูกตัว'});
await run('best_unsell','best',{fill:T,hr:35,flags:{...OK,sold:1,unsell:1},why:'ชี้ถูกตัว',text:'เขาติ๊กช่องว่าอ่านแล้ว'});
await run('f_n4','found',{fill:{...T,why:'spider'},why:'สรุปยังผิด 1 ช่อง'});
await run('f_cond29','found',{fill:T,cond:29,why:'ไฟเหลือน้อย'});
await run('sold_n4','sold',{fill:{...T,why:'spider'},flags:{...OK,sold:1},why:'ไม่ได้ซื้อคืน'});
await run('sold','sold',{fill:T,flags:{...OK,sold:1},why:'ไม่ได้ซื้อคืน'});
for(const v of ['kitchen','one','five','now'])await run('when_'+v,'reach',{fill:{...T,when:v},why:'บอกเวลาที่หยิบผิด'});
await run('no_alone','reach',{fill:{...T,when:'one'},drop:['alone'],tp:{put:{},miss:0},why:'บอกเวลาที่หยิบผิด'});
for(const v of ['burn','keep','claim','gift'])await run('thief_'+v,'thief',{fill:{...T,use:v},why:'บอกผิดว่ากระดาษไปไหน'});});
await part('b',async()=>{
await run('reach_b4','reach',{fill:T,drop:BOSS.slice(4),why:'หลักฐานไม่พอ'});
await run('reach_h4','reach',{fill:T,drop:HAND.slice(4),why:'มัดคนซ่อนมีไม่ถึงห้าชิ้น'});
await run('reach_n3','reach',{fill:{...T,when:'now',why:'spider'},why:'ไม่ถึงสี่ช่อง'});
await run('reach_doer','reach',{fill:{...T,doer:'joi'},why:'คนที่เอากระเป๋าไปซ่อนยังไม่ถูก'});
await run('half','half',{fill:{...T,boss:'none'},why:'คุณดารณี'});
await run('half_b','half',{fill:{...T,boss:'darani'},why:'คุณดารณี'});
for(const w of ['loet','klin','choei','joi','nammon','theem','luangsuk','tawan'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});});
await part('c',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
await run('goat_doer','goat',{fill:{...T,doer:'joi',boss:'none'},who:'joi',why:'ชี้'});
await run('dark','dark',{roll:1,cond:2,why:W});
await run('chorus','chorus',{roll:1,heat:98,why:W});
await run('rain','rain',{node:'c_rain',hr:29,picks:{c_rain:2},why:W});
await run('walk','walk',{node:'n4',hr:24,picks:{n4:2},why:W});
await run('empty','empty',{roll:11,trust:1,why:W});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==12){bad++;console.log('FAIL ตอนจบต้องมี 12 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
