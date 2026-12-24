// node tests/ends_s26.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s26 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s26');
const T=TRUE.s26,seen=new Set();let bad=0,n=0;
const LTD={b:404,x:[],miss:0},CL={real:1,b_test:1};
const BOSS=['photoNum','block26','tick15','visitBook','line371','live371','pumpHum','zincRain','liftFour','tapWall','nest404','hotPhone','loan12'];
const BEXT=['black7','key404','tasHome','accent','knewOld','breath16','v3Slip','wetWash','tarSleeve'];
const HAND=['buttset','blackThread','watch14','congee','grateUp','fiberRope','order30','thonNote','bang14','basPut','panFall'];
const END={f1:0,f2:0,pa1:1,pa2:0,pa3:1,f3:0,f4:0},NUM={...END,f1:1};
const CALLS=Object.fromEntries(['c_ring','c_test','c_dark','c_real','c_meet'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=CL,drop=[],tp=LTD,picks=END,node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,tp,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.ln=JSON.parse(JSON.stringify(tp));
   S.hr=roll?roll===1?5:roll:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,tp,hr,cond,heat,trust,roll||0,CALLS]);
 if(roll&&trust<25){await click('[data-tab=dorm]');await click('[data-a=act][data-id=stop]')}
 else if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=pamaew]');await click('[data-a=ans][data-k=g]')}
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
 if(/undefined|NaN|\[object/.test(r.m))miss.push('มี undefined บนจอ');if(/ผู้เช่า|ป้าสมร/.test(r.m))miss.push('มีคำของหอ: '+r.m.match(/.{0,20}(ผู้เช่า|ป้าสมร).{0,20}/)[0]);
 if(miss.length)bad++;seen.add(want);console.log(miss.length?'FAIL':'ok  ',tag.padEnd(14),'→',s.end&&s.end.id+(s.end.who?':'+s.end.who:''),miss.join(' · '),'|',r.v.slice(0,170));
 if(SH)await p.screenshot({path:`${SH}/s26_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ชี้ถูกตัว',text:'ป้ากระทะ',not:'ศาลาที่เขาคิดถึง'});
await run('best_edge','best',{fill:T,cond:30,flags:{real:1,six:1},drop:[...BOSS.slice(4,13),'knewOld','breath16',...HAND.slice(6)].filter(c=>c!=='nest404'),why:'ชี้ถูกตัว',text:'ศาลาที่เขาคิดถึง'});
await run('best_hr32','best',{fill:T,hr:32,why:'ชี้ถูกตัว'});
await run('f_cond29','found',{fill:T,cond:29,why:'แบตของคนในรถเกือบหมด'});
await run('f_noreal','found',{fill:T,flags:{b_test:1},why:'เบอร์ที่คุณบล็อกไว้ยังไม่มีใครฟังจนจบ'});
await run('f_notwo','found',{fill:T,flags:{real:1,b_test:1,b_tell:1},picks:NUM,why:'คนในรถยังไม่ได้ยินกับหู'});
await run('f_late','found',{fill:T,hr:34,flags:{real:1,b_tell:1,b_test:1},picks:NUM,why:'คนในรถยังไม่ได้ยินกับหู'});
await run('fake','fake',{fill:T,hr:34,flags:{real:1,b_test:1},picks:NUM,why:'ยังไม่มีเหตุผลที่จะเชื่อคุณ'});
});
await part('b',async()=>{
await run('fake_road','found',{fill:T,hr:34,flags:{real:1,b_test:1},picks:{...NUM,f3:1},why:'คนในรถยังไม่ได้ยินกับหู'});
await run('reach_n4','reach',{fill:{...T,fall:'grate'},why:'สรุปยังผิด 1 ช่อง'});
await run('n3','reach',{fill:{...T,where:'center',num:'scam'},why:'สรุปยังผิด 2 ช่อง'});
await run('reach_b10','reach',{fill:T,drop:[...BEXT,...BOSS.slice(7,13)],picks:{...END},why:'หลักฐานไม่พอ'});
await run('reach_h7','reach',{fill:T,drop:HAND.slice(5),why:'หลักฐานเรื่องช่องสายมีไม่ถึงเก้าชิ้น'});
await run('reach_one','reach',{fill:T,drop:['voiceless'],why:'แผ่นเสียงยังไม่ครบ'});
await run('reach_fell','reach',{fill:{...T,fall:'grate'},drop:['ladderPalm','doorFour','basSaw'],why:'ยังไม่มีอะไรบอกว่าลุงโทนตกมาจากชั้นไหน'});
await run('reach_doer','reach',{fill:{...T,doer:'lamun'},why:'คนที่ปิดตะแกรงยังไม่ถูก'});
await run('lift','lift',{fill:{...T,boss:'bas'},why:'ชี้ถูกครึ่งเดียว'});});
await part('c',async()=>{for(const w of ['lamun','sadap','nine','lungpan','pamaew','mild','im'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});});
await part('d',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
await run('road','road',{roll:1,cond:2,why:W});
await run('gone','gone',{roll:1,heat:98,why:W});
await run('none','lift',{fill:{...T,boss:'none'},why:'ชี้ถูกครึ่งเดียว'});
await run('near','near',{node:'c_meet',hr:31,picks:{c_meet:1},why:W});
await run('walk','walk',{node:'n4',hr:24,picks:{n4:2},why:W});
await run('empty','empty',{roll:11,trust:1,why:W});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==11){bad++;console.log('FAIL ตอนจบต้องมี 11 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
