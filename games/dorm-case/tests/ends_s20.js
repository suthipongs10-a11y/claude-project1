// node tests/ends_s20.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s20 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s20');
const T=TRUE.s20,seen=new Set();let bad=0,n=0;
const AL={put:{0:'logA',1:'logB',2:'logD',3:'logE',4:'logF',5:'logC'},sel:{},miss:0,done:1},OK={cop:1,held:1};
const BOSS=['sixTimes','askRice','sewTrack','navyKnot','thaenSew','pouchRun','pouchPhone','oldQueue','powerBill','barnLight','fortyOne'];
const HAND=['greetNew','blankDay1','voiceDeed','list14','boothLog','budgetHole','delOrder'];
const CALLS=Object.fromEntries(['c_face','c_quit','c_rice','c_line','c_know'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=OK,drop=[],tp=AL,picks={},node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,tp,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.al=JSON.parse(JSON.stringify(tp));
   S.hr=roll?5:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,tp,hr,cond,heat,trust,!!roll,CALLS]);
 if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=ampai]');await click('[data-a=ans][data-k=g]')}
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
 if(SH)await p.screenshot({path:`${SH}/s20_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ชี้ถูกตัว'});
await run('best_edge','best',{fill:T,cond:30,drop:[...BOSS.slice(6),...HAND.slice(5)],why:'ชี้ถูกตัว'});
await run('best_unsign','best',{fill:T,hr:35,flags:{...OK,signed:1,unsign:1},why:'ชี้ถูกตัว'});
await run('best_teach','best',{fill:T,flags:{...OK,teach:1,lips:1},why:'ชี้ถูกตัว',text:'วิชาวางสาย'});
await run('f_n4','found',{fill:{...T,end:'cash'},why:'สรุปยังผิด 1 ช่อง'});
await run('f_cond29','found',{fill:T,cond:29,why:'ได้ดีกว่านี้อีก'});
await run('f_signed','found',{fill:T,flags:{...OK,signed:1},why:'ได้ดีกว่านี้อีก'});
await run('slip','slip',{fill:T,flags:{cop:1},why:'ไม่มีใครถือสายเธอไว้'});
await run('slip_n4','slip',{fill:{...T,busy:'luck'},flags:{},why:'ไม่มีใครถือสายเธอไว้'});
for(const v of ['rec','cut','mimic','self'])await run('echo_'+v,'echo',{fill:{...T,voice:v},why:'ทำไมมันถึงเป็นเสียงคุณ'});});
await part('b',async()=>{
await run('reach_b5','reach',{fill:T,drop:BOSS.slice(5),why:'หลักฐานไม่พอ'});
await run('reach_h4','reach',{fill:T,drop:HAND.slice(4),why:'ไม่ถึงห้าชิ้น'});
await run('reach_n3','reach',{fill:{...T,busy:'luck',end:'cash'},why:'ไม่ถึงสี่ช่อง'});
await run('half','half',{fill:{...T,boss:'thawat'},why:'ธวัช'});
for(const w of ['jiab','bird','sasi','may','wa','thaen','imjai','chalit'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});
await run('walk','walk',{fill:{...T,boss:'none'},why:'คุณไม่ได้ชี้ใคร'});
await run('dry','dry',{roll:1,cond:2,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('warrant','warrant',{roll:1,heat:98,flags:{},why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('warn','warn',{node:'c_know',hr:32,flags:{cop:1},picks:{c_know:1},why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('guest','guest',{node:'c_dinner',hr:28,flags:{invite:1},picks:{c_dinner:0},why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('empty','empty',{roll:1,trust:1,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==13){bad++;console.log('FAIL ตอนจบต้องมี 13 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
