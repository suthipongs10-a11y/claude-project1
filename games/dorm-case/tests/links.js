// node tests/links.js  ลิงก์ของแต่ละตอน (/s17): สร้าง Worker จริงด้วย build_worker.py แล้วเสิร์ฟในเครื่อง ตรวจหัวเว็บสำหรับแชร์ ภาพแชร์ ตอนที่ยังพัก เปิดเข้าหน้าคดีของตอนนั้น เซฟเดิมไม่หาย และสถิติ lnk/rw
const {execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{pathToFileURL}=require('url'),{chromium}=require('playwright'),{INPAGE}=require('./lib');
const ROOT=path.join(__dirname,'..'),SH=process.env.SHOTS||'';let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
class Store{constructor(){this.m=new Map()}async get(k){return this.m.has(k)?structuredClone(this.m.get(k)):undefined}async put(k,v){this.m.set(k,structuredClone(v))}async delete(k){return this.m.delete(k)}
  async list(o={}){return new Map([...this.m.keys()].filter(k=>!o.prefix||k.startsWith(o.prefix)).sort().map(k=>[k,structuredClone(this.m.get(k))]))}}
(async()=>{const out=fs.mkdtempSync(path.join(os.tmpdir(),'lnk-'));execFileSync('python3',[path.join(ROOT,'build_worker.py'),out]);
const mod=async n=>{const f=path.join(out,n,'index.mjs');fs.copyFileSync(path.join(out,n,'index.js'),f);return import(pathToFileURL(f).href)};const [W,I,B]=[await mod('main'),await mod('img'),await mod('bg')];
const st=new Store(),DO=new W.Stats({storage:st}),env={STATS_KEY:'k-test',STATS:{idFromName:n=>n,get:()=>({fetch:(u,i)=>DO.fetch(new Request(u,i))})},IMG:{fetch:r=>I.default.fetch(r)},BG:{fetch:r=>B.default.fetch(r)}};
const O='https://dorm-case.test.workers.dev',call=(p,o)=>W.default.fetch(new Request(O+p,o),env);
const SRC=fs.existsSync(path.join(out,'src'))?path.join(out,'src'):ROOT,EP=JSON.parse(fs.readFileSync(path.join(SRC,'episodes.js'),'utf8').match(/window\.EPMAN=(\{.*?\});\n/)[1]),ids=Object.keys(EP),L=ids.length;
// ---------- หัวเว็บและภาพ ----------
for(const id of ['',...ids]){const r=await call('/'+id),t=await r.text(),g=k=>(t.match(new RegExp('property="'+k+'" content="([^"]*)"'))||[])[1];
  ok(r.status===200&&!t.includes('<!--og-->')&&(t.match(/og:title/g)||[]).length===1,id+' หน้า');ok(g('og:url')===O+'/'+id&&g('og:image')===O+'/og/'+(id||'home')+'.jpg',id+' url ภาพ '+g('og:image'));
  if(id)ok(g('og:title').startsWith(EP[id].title)&&g('og:description')===EP[id].blurb.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),id+' ชื่อกับคำชวน');
  const im=await call('/og/'+(id||'home')+'.jpg'),u=new Uint8Array(await im.arrayBuffer());ok(im.status===200&&im.headers.get('content-type')==='image/jpeg'&&u[0]===255&&u[1]===216&&u.length<3e5,id+' ภาพแชร์ '+im.status)}
const rd=async p=>{const r=await call(p);return r.status+' '+(r.headers.get('location')||'')};
ok(await rd('/S17/?x=1')==='302 '+O+'/s17?x=1','ตัวใหญ่และมีทับท้าย');ok(await rd('/s99')==='302 '+O+'/','ตอนที่ไม่มี');ok((await call('/s17x')).status===404,'พาธอื่น 404');
if(fs.existsSync(path.join(ROOT,'case'+(L+1)+'.js'))){const n='s'+(L+1);ok(await rd('/'+n)==='302 '+O+'/',n+' ยังพักอยู่ ลิงก์พากลับหน้าแรก');ok((await call('/og/'+n+'.jpg')).status===404,n+' ภาพแชร์ไม่หลุด')}
// ---------- สถิติ ----------
const hit=(e,d,u)=>call('/api/hit',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({u:u||'abcdefgh1234',e,d})}).then(r=>r.status);
ok(await hit('lnk','s17')===200&&await hit('lnk','s99')===400&&await hit('lnk','__proto__')===400,'นับ lnk เฉพาะตอนที่มี');ok(await hit('rw','s1.4')===200&&await hit('rw','s1')===400&&await hit('rw','s99.4')===400,'นับ rw');
await hit('start','s1');await hit('start','s17');const sp=await (await call('/stats?k=k-test')).text();ok(/มาจากลิงก์ของตอน 1 ครั้ง/.test(sp)&&/กดย้อนกลับไปกลางคดี 1 ครั้ง/.test(sp),'หน้าสถิติแสดงสองค่า');
// ---------- ในเบราว์เซอร์ ----------
const srv=http.createServer(async(q,s)=>{const r=await W.default.fetch(new Request('http://localhost:'+srv.address().port+q.url),env);s.writeHead(r.status,Object.fromEntries(r.headers));s.end(Buffer.from(await r.arrayBuffer()))});await new Promise(r=>srv.listen(0,r));const H='http://localhost:'+srv.address().port;
const b=await chromium.launch(),mk=async()=>{const c=await b.newContext({viewport:{width:360,height:640}}),p=await c.newPage();p.bad=[];p.on('pageerror',e=>p.bad.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(H))p.bad.push(r.status()+' '+r.url())});await p.addInitScript(()=>{window.__noTut=1});return p};
const rdy=(p,id)=>p.waitForFunction(id=>window.CASE&&CASE.id===id&&window.__game&&__game.S,id,{timeout:15000}),st8=p=>p.evaluate(()=>({id:CASE.id,ph:__game.S.phase,hub:__game.hub,url:location.pathname+location.search,h:document.querySelector('#main h2').textContent}));
{const p=await mk();await p.goto(H+'/s17?nostat=1&fbclid=abc');await rdy(p,'s17');await p.waitForTimeout(600);let s=await st8(p);ok(s.ph==='intro'&&!s.hub&&s.url==='/?nostat=1&fbclid=abc','คนใหม่เข้าหน้าคดี s17 '+JSON.stringify(s));
 const bt=await p.locator('[data-a=start]').boundingBox();ok(bt&&bt.y+bt.height<=640,'ปุ่มเริ่มอยู่ในจอแรก');if(SH)await p.screenshot({path:path.join(SH,'link_s17.png')});
 await p.click('[data-a=start]');ok((await st8(p)).ph!=='intro','เริ่มเล่นได้');await p.reload();await rdy(p,'s17');s=await st8(p);ok(s.hub&&s.ph!=='intro','รีเฟรชแล้วกลับหน้าแรกตามปกติ เซฟยังอยู่');
 await p.goto(H+'/s17?nostat=1');await rdy(p,'s17');s=await st8(p);ok(s.hub&&s.ph!=='intro'&&await p.locator('[data-a=resume]').count()>0,'เล่นค้างอยู่แล้วเปิดลิงก์เดิม เจอปุ่มเล่นต่อ');
 const sv=await p.evaluate(()=>localStorage.getItem(CASES.s17.save));await p.goto(H+'/s2?nostat=1');await rdy(p,'s2');s=await st8(p);ok(!s.hub&&s.ph==='intro','เปิดลิงก์ตอนอื่น');
 ok(JSON.parse(await p.evaluate(()=>localStorage.getItem(CASES.s17.save))).seed===JSON.parse(sv).seed,'เซฟตอนเดิมไม่หาย');await p.click('#home');ok((await st8(p)).hub,'ปุ่มหน้าแรกใช้ได้');ok(!p.bad.length,'ไม่มี error '+p.bad.slice(0,3));await p.context().close()}
{const p=await mk();await p.goto(H+'/?nostat=1');await rdy(p,'s1');ok((await st8(p)).hub,'ลิงก์หลักยังเปิดหน้าแรก');await p.context().close()}
await b.close();srv.close();console.log('links: pass',pass,'fail',fail);process.exit(fail?1:0)})()
