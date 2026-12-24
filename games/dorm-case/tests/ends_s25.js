// node tests/ends_s25.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s25 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s25');
const T=TRUE.s25,seen=new Set();let bad=0,n=0;
const LTD={o:[],run:1,miss:0},CL={read:1,redhat:1};
const BOSS=['sriSaw','phumDoze','sequin','stick','star41','cicada','joinAt','playLog','pondCue','deadVoice','gap50','line4','claim63','nuaySlip','woundOld'];
const HAND=['hatGold','hatDry','chairPole','phumDont','plan1','towel','dial','ribbon','euaBreath','euaWhy'];
const END={f1:0,f2:0,pa1:0,pa2:1,pa3:1,f3:1,f4:0},MUTE={...END,f3:2};
const CALLS=Object.fromEntries(['c_home','c_rain','c_trap','c_poison','c_song'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=CL,drop=[],tp=LTD,picks=END,node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,tp,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.ph=JSON.parse(JSON.stringify(tp));
   S.hr=roll?roll===1?5:roll:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,tp,hr,cond,heat,trust,roll||0,CALLS]);
 if(roll&&trust<25){await click('[data-tab=dorm]');await click('[data-a=act][data-id=stop]')}
 else if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=pond]');await click('[data-a=ans][data-k=g]')}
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
 if(SH)await p.screenshot({path:`${SH}/s25_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ชี้ถูกตัว',text:'หมวกแดงใบที่สิบสอง',not:'ใบรับโล่ที่คุณเซ็นไว้'});
await run('best_edge','best',{fill:T,cond:30,flags:{},picks:{...END,f3:0},drop:[...BOSS.slice(0,2),...BOSS.slice(12,14),...HAND.slice(8)],why:'ชี้ถูกตัว',not:'หมวกแดงใบที่สิบสอง'});
await run('best_signed','best',{fill:T,hr:35,flags:{...CL,signed:1},why:'ชี้ถูกตัว',text:'ใบรับโล่ที่คุณเซ็นไว้'});
await run('f_cond29','found',{fill:T,cond:29,why:'งานถูกเก็บไปเกือบหมดก่อนคุณดูครบ'});
await run('f_mute','found',{fill:T,flags:{},picks:MUTE,why:'เรียงยังไม่รู้ว่าลุงเตรียมจะพูดอะไร'});
await run('f_nosheet','found',{fill:T,flags:{},drop:['lastSheet'],picks:END,why:'เรียงยังไม่รู้ว่าลุงเตรียมจะพูดอะไร'});
await run('reach_n4','reach',{fill:{...T,when:'t2030'},why:'สรุปยังผิด 1 ช่อง'});
await run('n3','reach',{fill:{...T,when:'t2016',cause:'price'},why:'สรุปยังผิด 2 ช่อง'});
});
await part('b',async()=>{
await run('reach_b9','reach',{fill:T,drop:BOSS.slice(0,3).concat(BOSS.slice(12,14)),why:'หลักฐานไม่พอ'});
await run('reach_h6','reach',{fill:T,drop:HAND.slice(7),why:'หลักฐานเรื่องแถวหน้ามีไม่ถึงแปดชิ้น'});
await run('reach_gap','reach',{fill:T,drop:['gap50'],tp:{o:[],miss:0},picks:{...END,f1:1},why:'รูปคืนนี้ยังไม่ครบ'});
await run('reach_walk','reach',{fill:T,drop:['woundOld','sriSaw','phumDoze'],why:'ยังไม่มีอะไรบอกว่าแกโดนมาก่อนนั่ง'});
await run('reach_doer','reach',{fill:{...T,doer:'pond'},why:'คนที่ปิดบังไว้ยังไม่ถูก'});
await run('glass','glass',{fill:{...T,boss:'riang'},why:'เรียงรำอยู่บนเวทีตอนทุ่มห้าสิบ'});
await run('glass_node','glass',{node:'c_poison',hr:25,picks:{c_poison:2},why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});});
await part('c',async()=>{for(const w of ['eua','pond','leng','boon','sri','ton','phum','mod'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});});
await part('d',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
await run('swept','swept',{roll:1,cond:2,why:W});
await run('home','home',{roll:1,heat:98,why:W});
await run('goat_doer','goat',{fill:{...T,boss:'none'},who:'eua',why:'ชี้ถูกครึ่งเดียว'});
await run('encore','encore',{node:'c_song',hr:31,picks:{c_song:1},why:W});
await run('walk','walk',{node:'n4',hr:24,picks:{n4:2},why:W});
await run('empty','empty',{roll:11,trust:1,why:W});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==10){bad++;console.log('FAIL ตอนจบต้องมี 10 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
