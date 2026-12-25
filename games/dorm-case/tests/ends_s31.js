// node tests/ends_s31.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s31 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s31');
const T=TRUE.s31,seen=new Set();let bad=0,n=0;
const ASK={extra:{ok:1,a:'origin'},ask:{ok:1,a:'guard'},empty:{ok:1,a:'dech'}},NOASK={extra:{ok:1,a:'origin'},ask:{ok:1,a:'guard'}},CL={sign:1};
const BOSS=['gash','screw','holes','crumbs','slipW','gap5','wt5','glove','keeTwo','keeDech','dech113','narNote','guardBag','dechIn','thud','dahSaw','wdSaw'],HAND=['stop4','dew','lampRed','twoDest','draft31','env500','wdNo','wdHang','letter'];
const END={f1:0,f2:0,pa1:1,pa2:1,pa3:1,f3:0,f4:0},CALLS=Object.fromEntries(['c_bear','c_last','c_find','c_ring','c_door'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=CL,drop=[],ask=ASK,picks=END,node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,ask,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.ask=JSON.parse(JSON.stringify(ask));
   S.hr=roll?roll===1?5:roll:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,ask,hr,cond,heat,trust,roll||0,CALLS]);
 if(roll&&trust<25){await click('[data-tab=dorm]');await click('[data-a=act][data-id=milk]')}
 else if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=maiprom]');await click('[data-a=ans][data-k=g]')}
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
 if(SH)await p.screenshot({path:`${SH}/s31_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ชี้ถูกตัว',text:'คุณนับคนที่ลงจากรถได้สี่สิบเอ็ด'});
await run('best_edge','best',{fill:T,cond:40,drop:[...BOSS.slice(0,14),'dew','lampRed','draft31','env500','wdNo','wdHang','letter','stop4'],why:'ชี้ถูกตัว'});
await run('best_ging','best',{fill:T,flags:{sign:1,ginger:1},why:'ชี้ถูกตัว',text:'หนูนับใหม่แล้ว สี่สิบสองถูกแล้ว'});
await run('f_cond39','found',{fill:T,cond:39,why:'ความสงบเหลือไม่ถึง 40'});
await run('f_nosign','found',{fill:T,flags:{},why:'ชื่อบ้านคอยยังไม่ได้กลับเข้าตารางเดินรถ'});
await run('f_nobag','found',{fill:T,drop:['bag36'],why:'กระเป๋าใบเล็กของคนคุมโลงยังไม่มีใครเจอ',text:'บ้านคอย 01:40'});
await run('reach_ask','reach',{fill:T,ask:NOASK,why:'ยังตอบสามคำถามไม่ครบ'});
});
await part('b',async()=>{
await run('reach_n4','reach',{fill:{...T,why:'fee'},why:'สรุปยังผิด 1 ช่อง'});
await run('reach_n3','reach',{fill:{...T,extra:'plat',why:'fright'},why:'สรุปยังผิด 2 ช่อง'});
await run('reach_b11','reach',{fill:T,drop:BOSS.slice(0,17),why:'หลักฐาน'});
await run('reach_h5','reach',{fill:T,drop:[...HAND.filter(c=>c!=='twoDest'),'somDown'],why:'มีไม่ถึงหกชิ้น'});
await run('reach_swap','reach',{fill:T,drop:['swap'],picks:{...END,f1:1},why:'ยังไม่ได้หาว่าในโลงมีอะไรตอนไหน'});
await run('reach_doer','reach',{fill:{...T,doer:'somkid'},why:'คนที่แขวนโคมแดงยังไม่ถูก'});
await run('woke','woke',{fill:{...T,boss:'dahla'},why:'นับเธอไว้'});});
await part('c',async()=>{for(const w of ['wangdee','chuen','sompong','kee','maiprom','somkid'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});});
await part('d',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
await run('stop','stop',{roll:1,cond:2,why:W});
await run('off','off',{roll:1,heat:98,why:W});
await run('none','ghost',{fill:{...T,boss:'none'},why:'ชี้ถูกครึ่ง'});
await run('door','door',{node:'c_door',hr:31,picks:{c_door:1},why:W});
await run('sign','ghost',{node:'n4',hr:24,picks:{n4:2},why:W});
await run('empty','empty',{roll:11,trust:1,why:W});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==10){bad++;console.log('FAIL ตอนจบต้องมี 10 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
