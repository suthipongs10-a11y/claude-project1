// node tests/ends_s29.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s29 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s29');
const T=TRUE.s29,seen=new Set();let bad=0,n=0;
const G300={line:1,market:19,far:9,stud:6,dorm:3},G200={line:1,market:19,far:9},TB={a:{},b:{},c:{},miss:0},CL={otesafe:1};
const BEXT=['doorOpen','wantGold','warrant830','mustCome','stairs29','duckVan','nightShift','panRescue','qOne','dormList46'];
const HEXT=['custList','earlyNote','rentSign','goldSame','page12','sealedEnv','blankHead','hitList','jobPost'];
const END={f1:0,f2:0,f3:1,f4:1,f5:0};
const CALLS=Object.fromEntries(['c_two','c_order','c_diw','c_dark','c_early'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=CL,drop=[],gp=G300,picks=END,node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,gp,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.gp={...gp};S.th={a:{},b:{},c:{},miss:0};S.w3={w:'a',at:S.hr||0,u:{}};
   S.hr=roll?roll===1?5:roll:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,gp,hr,cond,heat,trust,roll||0,CALLS]);
 if(roll&&trust<25){await click('[data-tab=dorm]');await click('[data-a=act][data-id=calm]')}
 else if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=sri]');await click('[data-a=ans][data-k=g]')}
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
 if(SH)await p.screenshot({path:`${SH}/s29_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ทุกคนได้อ่านก่อน',text:'ลายมือเก้าแบบ'});
await run('best_302','best',{fill:T,gp:{line:1,market:19,far:9,stud:6,dorm:3},picks:{...END,f3:2},why:'ทุกคนได้อ่านก่อน',text:'คนแก่ปลายซอย 29 เล่ม'});
await run('best_edge','best',{fill:T,drop:[...BEXT,...HEXT.slice(0,7)],why:'ทุกคนได้อ่านก่อน'});
await run('f_264','found',{fill:T,gp:{line:1,market:19,far:9,stud:6},why:'ยังไม่ถึงสามร้อย'});
await run('f_218','found',{fill:T,gp:G200,why:'218 เล่ม'});
await run('f_ote','found',{fill:T,flags:{},why:'ไม่มีใครได้นั่งด้วย'});
await run('f_stop','found',{fill:T,picks:{...END,f4:0},why:'คำสุดท้ายที่พูดหน้าร้าน'});
await run('f_torn','found',{fill:T,picks:{...END,f4:2},why:'คำสุดท้ายที่พูดหน้าร้าน'});
await run('pen','pen',{fill:T,picks:{...END,f4:3},why:'ไม่มีใครพูดอะไร'});
await run('grab','grab',{fill:T,picks:{...END,f3:0},why:'ไม่มีใครถามเจ้าของ'});
});
await part('b',async()=>{
await run('reach_n4','reach',{fill:{...T,pay:'fee'},why:'ห้าช่องยังผิดอยู่ 1 ช่อง'});
await run('reach_n2','reach',{fill:{...T,pay:'bank',right:'door',want:'old'},why:'ห้าช่องยังผิดอยู่ 3 ช่อง'});
await run('reach_b','reach',{fill:T,drop:[...BEXT,'phumList','askOwn'],why:'รู้ไม่ถึงสิบห้าข้อ'});
await run('reach_h','reach',{fill:T,drop:[...HEXT,'fakeMsg'],why:'รู้ไม่ถึงสิบเอ็ดข้อ'});
await run('reach_190','reach',{fill:T,gp:{line:1,market:19,dorm:3},why:'ไม่ถึงสองร้อย'});
await run('reach_chain','reach',{fill:T,drop:['chain'],why:'โต๊ะสามสายยังไม่ครบสามเรื่อง'});
await run('reach_doer','reach',{fill:{...T,doer:'bird'},why:'คนขับรถหกโมงยังไม่ถูก'});});
await part('c',async()=>{for(const w of ['boon','ote','phum','sajee','diw','lungpan','mild','bird','may','jiab'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ไม่ใช่คนที่ทั้งแถวจะลุกตาม'});});
await part('d',async()=>{
await run('drop','drop',{roll:1,cond:2,why:'ไม่มีใครตื่นอยู่'});
await run('early','early',{roll:1,heat:98,why:'เขามาก่อน'});
await run('none','walk',{fill:{...T,boss:'none'},why:'วางสายก่อนเช้า'});
await run('walk','walk',{node:'n4',hr:24,picks:{n4:1},why:'วางสายไปแล้ว'});
await run('empty','empty',{roll:11,trust:1,why:'ไม่มีใครเชื่อ'});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==10){bad++;console.log('FAIL ตอนจบต้องมี 10 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
