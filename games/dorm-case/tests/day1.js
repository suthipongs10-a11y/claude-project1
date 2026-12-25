// วันแรกของคนใหม่: ฉากเปิด (K.op0) กล่องสอนทีละอย่าง งานอื่นที่พับไว้ และทางเข้าซีซั่น 2 บนหน้าแรก · node tests/day1.js
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const R=path.join(__dirname,'..'),DOOR=['s34','s30','s25','s21','s17','s11'].filter(e=>fs.existsSync(path.join(R,'case'+e.slice(1)+'.js')));/* ชุดไฟล์ที่ปล่อย (release.py) อาจยังไม่มีซีซั่นหลัง ๆ */
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png'};let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
const sv=http.createServer((q,r)=>fs.readFile(path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html')),(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(q.url.split('?')[0])]||'text/html'});r.end(d)})).listen(0,async()=>{
const b=await chromium.launch(),U='http://localhost:'+sv.address().port+'/?nostat=1&norand=1';
const mk=async(w,h,ls)=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>ok(false,'pageerror '+e.message));await p.goto(U);if(ls){await p.evaluate(o=>{localStorage.clear();for(const k in o)localStorage.setItem(k,o[k])},ls);await p.reload()}await p.waitForFunction(()=>window.__game&&__game.S);return p};
const G=p=>p.evaluate(()=>{const S=__game.S;return {ph:S.phase,node:S.node,day:S.day,slot:S.slot,money:S.money,trust:S.trust,cond:S.cond,heat:S.heat,n:S.clues.length,gd:S.gd,gs:S.gs||0}}),tip=async p=>await p.locator('#tut.one .tutbox b').count()?p.locator('#tut.one .tutbox b').innerText():null;
const fits=(p,s)=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth},s);
for(const [w,h,k] of [[360,640,0],[390,844,1],[420,780,0]]){const p=await mk(w,h);
  const door=await p.locator('.s2door[data-sea="2"]').innerText();ok(/ซีซั่น 2/.test(door)&&/ไม่ต้องเล่นซีซั่น 1/.test(door),'door text '+door);ok(await p.locator('#main button').first().getAttribute('data-a')==='start','start is still first');
  await p.click('[data-a=start]');const base=await G(p);ok(base.node==='op1'&&base.ph==='node','opening starts '+JSON.stringify(base));
  for(let i=1;i<=3;i++){ok(await p.locator('#stats .stat').count()===0&&await p.locator('#tut').count()===0&&await p.locator('nav').isHidden(),w+' opening '+i+' shows only the story');ok(!/ไม่เปลี่ยนค่าใด/.test(await p.locator('#main').innerText()),'no effect label in the opening');
    ok(await fits(p,`#main .btns [data-a=pick]:${w<390?'first':'last'}-child`),w+' opening '+i+' choices on the first screen');if(i===2){await p.reload();await p.waitForFunction(()=>window.__game&&__game.S);await p.click('[data-a=resume]');ok((await G(p)).node==='op2','reload keeps the opening')}
    await p.locator('[data-a=pick]').nth(k).click()}
  const d=await G(p);ok(d.ph==='play'&&['money','trust','cond','heat','n','slot','day'].every(x=>d[x]===base[x]),'opening changes no value '+JSON.stringify(d));
  ok(await tip(p)==='เริ่มจากตรงนี้','first tip '+await tip(p));ok(await fits(p,'#tut .tutbox'),w+' tip on screen');
  ok(await p.locator('[data-a=mg]').count()===0&&await p.locator('[data-a=unfold]').count()===1,'other work folded on day 1');
  // กดปุ่มจริงได้ทั้งที่กล่องสอนยังเปิดอยู่
  await p.locator('#main [data-a=ins]').first().click();ok((await G(p)).slot===1,'real button works under the tip');ok(await tip(p)==='ได้หลักฐานแล้ว','second tip '+await tip(p));await p.click('[data-a=tutnext]');ok(await tip(p)===null,'closed tip does not come back');
  await p.click('[data-a=unfold]');ok(await p.locator('[data-a=mg]').count()===4&&await p.locator('[data-s=threat]').count()===1,'unfold shows every action');
  await p.locator('#main [data-a=ins]:not([disabled])').last().click();ok(await tip(p)==='ไปคุยกับคนบ้าง','third tip '+await tip(p));await p.click('[data-a=tutnext]');
  await p.evaluate(()=>{const S=__game.S;S.day=2;S.slot=0;S.phase='play';S.node=null;__game.render()});ok(await tip(p)==='สี่ค่าของหอ','fourth tip');await p.click('[data-a=tutnext]');ok(await p.evaluate(()=>localStorage.getItem('dormcase_tut'))==='1','guide done');ok(await p.locator('[data-a=mg]').count()===4,'nothing folded on day 2');
  await p.context().close()}
// ปุ่มไม่ต้องสอนแล้ว
{const p=await mk(390,844);await p.click('[data-a=start]');for(let i=0;i<3;i++)await p.locator('[data-a=pick]').first().click();await p.click('[data-a=tutskip]');await p.locator('#main [data-a=ins]').first().click();ok(await tip(p)===null,'skip stops every tip');await p.context().close()}
// คนที่เคยเล่นแล้ว: ไม่มีฉากเปิด ไม่พับ
{const p=await mk(390,844,{dormcase_cur:'s1',dormcase2_ends:'["goat"]'});await p.click('[data-a=start]');const g=await G(p);ok(g.ph==='play'&&!g.gd&&await p.locator('[data-a=mg]').count()===4&&await p.locator('#tut').count()===0,'returning player goes straight in '+JSON.stringify(g));await p.context().close()}
// ทางเข้าซีซั่น 2: กดแล้วเปิดตอนแรก วิธีเล่นเต็มขึ้นหลังฉากเปิดของตอนนั้นจบ ไม่ทับเรื่อง แล้วการ์ดหายเมื่อเริ่มแล้ว
{const p=await mk(390,844);ok(await p.locator('.s2door').count()===DOOR.length&&await p.locator('.s2door').first().getAttribute('data-ep')===DOOR[0],'newest season door first');await p.click('.s2door[data-sea="2"]');await p.waitForFunction(()=>CASE.id==='s11');await p.click('[data-a=start]');ok((await G(p)).ph==='node'&&await p.locator('#tut').count()===0,'tutorial waits for the story');
  for(let i=0;i<12&&(await G(p)).ph==='node';i++)await p.locator('[data-a=pick]:not([disabled])').first().click();ok((await G(p)).ph==='play'&&await p.locator('#tut .tutbox').count()===1&&await p.locator('#tut.one').count()===0,'full tutorial after the story');await p.click('[data-a=tutskip]');
  await p.click('#home');ok(await p.locator('.s2door').count()===DOOR.length-1&&await p.locator('.s2door').first().getAttribute('data-ep')===DOOR[0],'door of an opened season is gone');await p.context().close()}
console.log(`day1: pass ${pass} fail ${fail}`);await b.close();sv.close();process.exit(fail?1:0)});
