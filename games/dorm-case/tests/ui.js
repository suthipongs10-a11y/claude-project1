// node tests/ui.js  หน้าตา: ความต่างสีของชุดสีทุกตอน ตอนในซีซั่นเดียวกันสีไม่ใกล้กัน หน้าแรก แถบหัว และภาพปกครบทุกตอน (ไฟล์เดียวจบในหนึ่งนาที)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const R=path.join(__dirname,'..'),URL='file://'+R+'/index.html?norand=1&seed=1';
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255),lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,lum=h=>{const v=rgb(h).map(lin);return .2126*v[0]+.7152*v[1]+.0722*v[2]},cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const lab=h=>{const [r,g,b]=rgb(h).map(lin),l=Math.cbrt(.4122*r+.5363*g+.0515*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.6300*b);return [.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s]},dist=(a,b)=>Math.hypot(...lab(a).map((v,i)=>v-lab(b)[i]));
const MIN=[['lamp','night',6.5],['lamp','panel',5],['lamp','deep',6.5],['dim','panel',4.5],['dim','night',5],['dim','deep',5],['paper','panel',8],['ink','paper',8],['sub','paper',5],['stamp','paper',4.5],['onlamp','lamp',5.5],['onlamp2','lamp',4.5]];
(async()=>{const b=await chromium.launch(),errs=[];
const mk=async(w,h=740)=>{const p=await(await b.newContext({viewport:{width:w,height:h}})).newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));return p};
const ready=p=>p.waitForFunction(()=>window.__game&&__game.S&&window.CASE&&CASE.C,null,{timeout:8000});
const p=await mk(360,640);await p.goto(URL);await ready(p);
// ---------- 1. ชุดสี ----------
const V=await p.evaluate(ks=>{const o={},r=document.documentElement;for(const id of Object.keys(CASES)){const d=document.createElement('div');d.dataset.ep=id;document.body.appendChild(d);const c=getComputedStyle(d);o[id]={};ks.forEach(k=>o[id][k]=c.getPropertyValue('--'+k).trim());o[id].sea=+(/ซีซั่น (\d)/.exec(CASES[id].season||'')||[0,1])[1];d.remove()}return o},['night','deep','panel','line','dim','lamp','onlamp','onlamp2','paper','ink','sub','stamp','bad','badp','badf']);
for(const [id,v] of Object.entries(V)){for(const [a,z,m] of MIN)ok(cr(v[a],v[z])>=m,`${id} ${a} บน ${z} ต่าง ${cr(v[a],v[z]).toFixed(2)} ต้อง ${m}`);
  ok(cr(v.bad,v.panel)>=4.5&&cr(v.badp,v.paper)>=4.5&&cr('#ffffff',v.badf)>=4,id+' สีเตือน '+[cr(v.bad,v.panel),cr(v.badp,v.paper),cr('#ffffff',v.badf)].map(x=>x.toFixed(2)))}
const ids=Object.keys(V);ids.forEach((a,i)=>ids.slice(i+1).forEach(z=>{if(V[a].sea===V[z].sea){const d=dist(V[a].lamp,V[z].lamp);ok(d>=.055,`สีประจำตอน ${a} กับ ${z} ใกล้กันเกินไป ${d.toFixed(3)}`)}}));
// ---------- 2. หน้าแรก: ทุกตอนมีภาพปก ประโยค เลขตอน ไม่มีข้อความล้น ----------
const files=new Set();for(const w of [320,360,420]){await p.setViewportSize({width:w,height:640});for(const s of [1,2,3]){await p.click(`[data-a=sea][data-n="${s}"]`);
  const t=await p.evaluate(()=>[...document.querySelectorAll('.pane:not([hidden]) .tile')].map(x=>{const c=getComputedStyle(x.querySelector('.tpic'));return {id:x.dataset.id,bg:c.backgroundImage,pos:c.backgroundPosition,tag:(x.querySelector('.ttag')||{}).textContent||'',no:x.querySelector('.tno').textContent,over:[...x.querySelectorAll('*')].some(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'),lamp:getComputedStyle(x.querySelector('.tbody b')).color}}));
  ok(t.length===(s===1?10:s===2?6:require('fs').readdirSync('.').filter(f=>/^case(1[7-9]|20)\.js$/.test(f)).length),w+' จำนวนโปสเตอร์ '+t.length);ok(new Set(t.map(x=>x.bg+x.pos)).size===t.length,w+' ภาพปกซ้ำกัน');ok(new Set(t.map(x=>x.lamp)).size===t.length,w+' สีชื่อตอนซ้ำกัน');
  for(const x of t){const f=/bg\/cover\d\.png/.exec(x.bg);ok(f&&x.tag&&+x.no===(+x.id.slice(1)-[0,0,10,16][s])&&!x.over,w+' โปสเตอร์ '+JSON.stringify(x));if(f)files.add(f[0])}
  const f=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,w:innerWidth,h1:document.querySelector('h1').getClientRects()[0].height}));ok(f.sw<=f.w,w+' ล้นแนวนอน');ok(f.h1<44,w+' ชื่อเกมตกบรรทัด')}}
for(const f of files)ok(fs.existsSync(path.join(R,f)),'ไม่มีไฟล์ '+f);
// ---------- 3. ทุกตอน: สีของหน้า ชื่อบนแถบหัว ฉากหน้าเปิดคดี ปุ่มเริ่มอยู่ในจอแรก ปุ่มทุกตอน ----------
await p.setViewportSize({width:360,height:640});
for(const id of ids){await p.evaluate(id=>{localStorage.clear();localStorage.setItem('dormcase_cur',id);localStorage.setItem('dormcase_tut','1')},id);await p.reload();await ready(p);
  const h=await p.evaluate(()=>({hero:document.querySelector('.hero').dataset.ep,st:document.querySelector('.hero [data-a=start]').getBoundingClientRect().bottom}));ok(h.hero===id&&h.st<=640,id+' การ์ดบนหน้าแรก '+JSON.stringify(h));
  await p.click('.hero [data-a=season]');const c=await p.evaluate(()=>({ep:document.documentElement.dataset.ep,tt:document.querySelector('h1 .tt').textContent,t:CASE.title,st:document.querySelector('[data-a=start]').getBoundingClientRect().bottom,home:document.querySelector('#home').getBoundingClientRect().width}));
  ok(c.ep===id&&c.tt===c.t&&c.home>=44,id+' หน้าเปิดคดี '+JSON.stringify(c));ok(c.st<=640,id+' ปุ่มเริ่มบนหน้าเปิดคดีไม่อยู่ในจอแรก '+Math.round(c.st));
  // กลับหน้าแรกกลางเกมแล้วเล่นต่อ: สถานะเดิมทุกอย่าง
  await p.click('[data-a=start]');const s0=await p.evaluate(()=>JSON.stringify(__game.S)+document.querySelector('#main').innerText);if(await p.locator('#home').isVisible()){await p.click('#home');ok(await p.locator('.hero [data-a=resume]').count()===1,id+' หน้าแรกมีปุ่มเล่นต่อ');await p.click('.hero [data-a=resume]');
    ok(await p.evaluate(()=>JSON.stringify(__game.S)+document.querySelector('#main').innerText)===s0,id+' ออกไปหน้าแรกแล้วกลับมา สถานะเปลี่ยน')}else ok(await p.evaluate(()=>__game.S.phase==='mg'),id+' ปุ่มทุกตอนหายระหว่างเล่น')}
ok(!errs.length,'error '+errs.slice(0,3));await b.close();console.log(`${bad?'FAIL':'ok'}  ui ${n-bad}/${n}`);process.exit(bad?1:0)})();
