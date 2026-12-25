// node tests/support.js  (SHOTS=<โฟลเดอร์> เก็บภาพการ์ดทุกสถานะและส่วนผู้สนับสนุนของหน้าสถิติ ที่ 390px)
// ผู้สนับสนุน 49 บาท: support.js กับ /api/sup /stats ของ Worker · สร้าง Worker ด้วย build_worker.py จากสำเนาในโฟลเดอร์ชั่วคราว
// (ถ้ายังไม่มี files.js หรือ sf1.js ใส่ไฟล์เปล่าในสำเนาเท่านั้น) โหลด main/index.js ใน Node พร้อม Durable Object ปลอม
// ส่วนหน้าเว็บ: ทุกคำขอผ่าน Worker ตัวเดียวกันที่ 127.0.0.1?fbtest=1 การ์ดวางใน #main เองแบบที่ files.js ทำ
const {execFileSync,spawnSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{pathToFileURL}=require('url');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
class Store{constructor(){this.m=new Map()}
  async get(k){return this.m.has(k)?structuredClone(this.m.get(k)):undefined}
  async put(k,v){this.m.set(k,structuredClone(v))}
  async delete(k){if(Array.isArray(k)){if(k.length>128)throw new Error('delete >128 keys');let n=0;for(const x of k)n+=this.m.delete(x)?1:0;return n}return this.m.delete(k)}
  async list(o={}){let ks=[...this.m.keys()].filter(k=>!o.prefix||k.startsWith(o.prefix)).sort();if(o.reverse)ks.reverse();if(o.limit)ks=ks.slice(0,o.limit);return new Map(ks.map(k=>[k,structuredClone(this.m.get(k))]))}}
(async()=>{
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sup-')),src=path.join(tmp,'src'),out=path.join(tmp,'out');
fs.cpSync(ROOT,src,{recursive:true,filter:f=>path.basename(f)!=='tests'});
{const r=path.join(src,'release.json');fs.writeFileSync(r,JSON.stringify({...JSON.parse(fs.readFileSync(r,'utf8')),last:999}))}// สำเนาไม่มี git จึงไม่ตัดตอนที่พักไว้
// ---------- 0. สร้างไม่ได้ถ้าไฟล์ขาด ----------
for(const f of ['files.js','sf1.js','sf2.js'])if(!fs.existsSync(path.join(src,f)))fs.writeFileSync(path.join(src,f),'/* placeholder */\n');
for(const f of ['files.js','sf1.js','sf2.js','support.js']){const p=path.join(src,f),keep=fs.readFileSync(p);fs.unlinkSync(p);
  const r=spawnSync('python3',[path.join(src,'build_worker.py'),out],{encoding:'utf8'});ok(r.status!==0&&r.stderr.includes('missing game file')&&r.stderr.includes(f),'build fails clearly without '+f+': '+r.stderr.slice(-200));fs.writeFileSync(p,keep)}
execFileSync('python3',[path.join(src,'build_worker.py'),out]);
const mjs=path.join(out,'main','index.mjs');fs.copyFileSync(path.join(out,'main','index.js'),mjs);
const W=await import(pathToFileURL(mjs).href);
const st=new Store(),DO=new W.Stats({storage:st});const K='key-test-123';
const disk=req=>{const f=path.join(src,new URL(req.url).pathname);return fs.existsSync(f)?new Response(fs.readFileSync(f),{headers:{'content-type':'image/png'}}):new Response('',{status:404})};
const env={STATS_KEY:K,STATS:{idFromName:n=>n,get:()=>({fetch:(u,i)=>DO.fetch(new Request(u,i))})},IMG:{fetch:disk},BG:{fetch:disk}};
const realNow=Date.now;let NOW=Date.parse('2026-12-22T03:00:00Z');Date.now=()=>NOW;
const call=(p,o={})=>W.default.fetch(new Request('https://dorm-case.test.workers.dev'+p,o),env);
let ipn=0;const nip=()=>'198.51.'+(ipn>>8)+'.'+(++ipn&255);
const sup=async(b,ip=nip(),raw)=>{const r=await call('/api/sup',{method:'POST',headers:{'content-type':'application/json','cf-connecting-ip':ip},body:raw!=null?raw:JSON.stringify(b)});let j=null;try{j=await r.json()}catch(e){}return {s:r.status,j}};
const form=(p,o)=>call(p,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(o).toString()});
const set=(c,v)=>form('/stats/sup-set',{k:K,id:c,v});
const hit=(u,e,d)=>call('/api/hit',{method:'POST',body:JSON.stringify({u,e,d})});
const stats=async()=>(await call('/stats?k='+K)).text();
const rec=c=>st.m.get('sup|'+c);
const wipe=()=>{for(const k of [...st.m.keys()])if(/^(sup|supu|l|sf)\|/.test(k)||k.startsWith('c|all|sf|'))st.m.delete(k)};

// ---------- 1. ข้อมูลเดิมก่อนมีระบบนี้ยังอ่านได้ เส้นทางเดิมยังทำงาน ----------
{await st.put('c|all|players|',7);await st.put('c|2026-12-01|visit|direct',5);await st.put('c|all|fin|s1',3);
 await st.put('fb|2026-12-01T00:00:00.000Z|aaaaaaaa',{ts:'2026-12-01T00:00:00.000Z',t:'like',x:'ข้อความเก่า',u:'olduser0001',ep:'s1',r:3,en:[],rd:0});
 await st.put('lb|olduser0001',{n:'คนเก่า',s:50,e:{s1:['best']},t:1,c:1,h:0,g:'ab12',bt:{}});
 let h=await stats();ok(h.includes('ข้อความเก่า')&&h.includes('คนเก่า')&&h.includes('<div>ผู้เล่นทั้งหมด<b>7</b></div>'),'old data renders');
 ok(h.includes('<section class=pane id=sup><h2>ผู้สนับสนุน</h2>')&&h.includes('ไม่มีรายการรอตรวจ'),'supporter section near the top, empty');
 let r=await call('/api/fb',{method:'POST',body:JSON.stringify({u:'fbuser00001',t:'like',x:'ยังส่งได้',ep:'s1'})});ok(r.status===200,'/api/fb still works');
 r=await call('/api/lb?u=olduser0001');let j=await r.json();ok(j.ok&&j.me&&j.me.n==='คนเก่า','/api/lb GET still works');
 r=await call('/api/lb',{method:'POST',body:JSON.stringify({v:1,u:'lbuser000001',n:'ต้น',e:{s1:['best']},sign:1})});ok((await r.json()).ok,'/api/lb POST still works');
 ok((await hit('hituser0001','end','s1.best')).status===200&&st.m.get('c|all|fin|s1')===4,'/api/hit end still works');
 ok((await call('/')).status===200&&(await call('/support.js')).status===200&&(await call('/files.js')).status===200&&(await call('/sf1.js')).status===200&&(await call('/sf2.js')).status===200,'new files served');
 ok((await call('/tests/support.js')).status===404,'tests not served')}
// ---------- 2. ส่งข้อมูลโอน: ตรวจค่า ----------
const base={a:'send',u:'devaaaaaaa1',tm:'21:05',ref:'0482',note:''};
{for(const [m,b,why] of [['bad time',{tm:'25:00'},'time'],['time with text',{tm:'21:05x'},'time'],['time number',{tm:2105},'time'],['no time',{tm:undefined},'time'],['ref 3',{ref:'123'},'ref'],['ref 5',{ref:'12345'},'ref'],
   ['ref letters',{ref:'12ab'},'ref'],['ref number',{ref:1234},'ref'],['ref array',{ref:['1234']},'ref'],['note object',{note:{a:1}},'bad'],['short uid',{u:'abc'},'bad'],['uid number',{u:123456789012},'bad'],['unknown action',{a:'admin'},'bad']]){
   const r=await sup({...base,...b});ok(r.s===400&&r.j.ok===false&&r.j.why===why,m+' -> '+JSON.stringify(r))}
 for(const raw of ['{','[1]','"x"','null','5']){const r=await sup(null,nip(),raw);ok(r.s===400&&r.j.why==='bad','body '+raw+' -> '+JSON.stringify(r))}
 let r=await sup(null,nip(),JSON.stringify({...base,note:'x'.repeat(2000)}));ok(r.s===413,'big body 413');
 ok((await call('/api/sup')).status===405,'GET /api/sup 405');
 ok(![...st.m.keys()].some(k=>/^supu?\|/.test(k)),'nothing stored from bad input')}
// ---------- 3. รหัส รายการเดียวต่อเครื่อง ----------
let CODE;
{let r=await sup({...base,note:'  โอนจากแอป\n\u202Eกข  '+'ย'.repeat(100),extra:'zzz',s:'ok',st:'ok'});CODE=r.j.c;
 ok(r.s===200&&r.j.ok&&r.j.s==='new'&&/^JR-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/.test(CODE),'code created '+JSON.stringify(r));
 let v=rec(CODE);ok(v.note.length===80&&!/[\n\u202E]/.test(v.note)&&v.devs.join()==='devaaaaaaa1'&&Object.keys(v).sort().join()==='at,c,devs,dt,nn,note,ref,st,tm,ts,u','stored cleaned, only known fields, client cannot set state '+Object.keys(v).sort().join());
 NOW+=60e3;r=await sup({...base,tm:'21:09',ref:'1111'});ok(r.j.c===CODE&&rec(CODE).tm==='21:09'&&rec(CODE).ref==='1111'&&rec(CODE).at!==rec(CODE).ts,'second submit edits the same open entry');
 ok([...st.m.keys()].filter(k=>k.startsWith('sup|')).length===1,'one entry');
 ok(!JSON.stringify([...st.m]).includes('198.51.'),'no raw ip stored');
 const codes=new Set();for(let i=0;i<300;i++){wipe();codes.add((await sup({...base,u:'gen'+String(i).padStart(9,'0')})).j.c)}ok(codes.size===300&&new Set([...codes].join('').replace(/JR|-/g,'')).size===31,'300 distinct codes using the whole alphabet');wipe()}
// ---------- 4. ใช้รหัสบนเครื่องอื่น 5 เครื่อง ----------
{CODE=(await sup(base)).j.c;
 let r=await sup({a:'check',u:'devbbbbbbb2',c:CODE});ok(r.s===404&&r.j.why==='invalid'&&!('s' in r.j),'check from a device not bound to the code tells nothing '+JSON.stringify(r));
 const raw=CODE.replace(/-/g,'').slice(2);
 r=await sup({a:'code',u:'devbbbbbbb2',c:'  '+CODE.toLowerCase()+' '});ok(r.j.ok&&r.j.c===CODE&&r.j.s==='new','redeem lower case with spaces');
 r=await sup({a:'code',u:'devccccccc3',c:raw});ok(r.j.ok,'redeem without JR and dashes');
 for(const u of ['devddddddd4','deveeeeeee5'])ok((await sup({a:'code',u,c:CODE})).j.ok,'redeem '+u);
 const full=await sup({a:'code',u:'devfffffff6',c:CODE}),wrong=await sup({a:'code',u:'devfffffff6',c:'JR-2222-3333-4444'});
 ok(full.s===404&&JSON.stringify(full.j)===JSON.stringify(wrong.j)&&wrong.j.why==='invalid','6th device refused with the same answer as a wrong code');
 ok(rec(CODE).devs.length===5,'5 devices');ok((await sup({a:'code',u:'devbbbbbbb2',c:CODE})).j.ok,'a bound device can enter the code again');
 ok((await sup({a:'check',u:'devccccccc3',c:CODE})).j.s==='new','bound device check');
 for(const c of [123,['x'],{},null,'x'.repeat(100),'<script>']){const x=await sup({a:'code',u:'devhostile01',c});ok(x.s===404&&x.j.why==='invalid','hostile code '+JSON.stringify(c))}}
// ---------- 5. จำกัดความถี่ ----------
{wipe();let r;CODE=(await sup(base)).j.c;
 for(let i=0;i<8;i++){r=await sup({a:'code',u:'guesser0001',c:'JR-2222-3333-444'+(i+2)});ok(r.s===404,'guess '+(i+1))}
 r=await sup({a:'code',u:'guesser0001',c:CODE});ok(r.s===429&&r.j.why==='rate','after 8 wrong codes even the right one is refused');
 NOW+=11*60e3;ok((await sup({a:'code',u:'guesser0001',c:CODE})).j.ok,'10 minutes later ok');
 const ip='192.0.2.77';for(let i=0;i<30;i++)await sup({a:'code',u:'ipguess'+String(i).padStart(4,'0'),c:'JR-2222-3333-4444'},ip);
 r=await sup({a:'code',u:'ipguess9999',c:'JR-2222-3333-4444'},ip);ok(r.s===429,'ip limit on wrong codes');
 ok((await sup({a:'check',u:base.u,c:CODE},ip)).j.ok,'status check of a bound device is not blocked by the guess limit');
 for(let i=0;i<5;i++)ok((await sup({...base,u:'sender00001'})).j.ok,'send '+(i+1));
 r=await sup({...base,u:'sender00001'});ok(r.s===429&&r.j.why==='rate','6th send in 10 minutes refused');
 let n=0;for(let i=0;i<20;i++){r=await sup({...base,u:'ipsender'+String(i).padStart(4,'0')},'192.0.2.90');if(r.j.ok)n++}ok(n===15,'15 sends per ip per 10 min, got '+n);
 n=0;for(let i=0;i<25;i++){NOW+=3*60e3;if((await sup({...base,u:'daysender01'})).j.ok)n++}ok(n===20,'20 sends per device per day, got '+n)}
// ---------- 6. หน้าทีมงาน: ยืนยัน ไม่พบยอด ย้อนกลับ ส่งใหม่ ----------
{wipe();NOW=Date.parse('2026-12-22T05:00:00Z');CODE=(await sup(base)).j.c;const check=async()=>(await sup({a:'check',u:base.u,c:CODE})).j.s;
 ok((await call('/stats')).status===404,'stats without key');ok((await form('/stats/sup-set',{id:CODE,v:'ok'})).status===404&&(await form('/stats/sup-set',{k:'nope',id:CODE,v:'ok'})).status===404&&rec(CODE).st==='new','admin without/wrong key refused');
 ok((await call('/stats/sup-set?k='+K+'&id='+CODE+'&v=ok')).status===405&&rec(CODE).st==='new','GET cannot change');
 env.STATS_KEY='';ok((await form('/stats/sup-set',{k:'',id:CODE,v:'ok'})).status===404,'no secret set: refused');env.STATS_KEY=K;
 let r=await call('/supset',{method:'POST',body:JSON.stringify({id:CODE,v:'ok'})});ok(r.status===404&&rec(CODE).st==='new','internal DO path not reachable');
 r=await set(CODE,'gold');ok(r.status===303&&rec(CODE).st==='new','unknown value ignored');await set('JR-2222-2222-2222','ok');ok(!rec('JR-2222-2222-2222'),'unknown code creates nothing');
 r=await set(CODE,'ok');ok(r.status===303&&r.headers.get('location')==='/stats?k='+K+'#sup'&&await check()==='ok','confirm');
 let h=await stats();ok(h.includes('<div>ยืนยันแล้ว<b>1</b></div>')&&h.includes('<div>ยอดที่ยืนยัน (บาท)<b>49</b></div>')&&h.includes('ย้อนกลับ'),'totals after confirm');
 r=await sup({...base,tm:'01:01'});ok(r.j.s==='ok'&&r.j.c===CODE&&rec(CODE).tm==='21:05','confirmed entry not changed by resubmit');
 await set(CODE,'new');ok(await check()==='new','undo');
 await set(CODE,'no');ok(await check()==='no'&&rec(CODE).nn===1,'reject');
 r=await sup({a:'code',u:'devbbbbbbb2',c:CODE});ok(r.j.ok&&r.j.s==='no','code of rejected entry reports no');
 r=await sup({...base,tm:'22:00',c:CODE});ok(r.j.c===CODE&&r.j.s==='new'&&rec(CODE).nn===1&&rec(CODE).tm==='22:00','resubmit keeps the code and returns to pending');
 await set(CODE,'no');r=await sup({...base,u:'devbbbbbbb2',tm:'22:10',c:CODE});ok(r.j.c===CODE&&r.j.s==='new','second bound device can resubmit the same entry');
 await set(CODE,'no');await set(CODE,'new');ok(rec(CODE).nn===2,'undo takes the count back');
 // หนีอักขระ ลำดับ
 NOW+=60e3;const h2=await sup({...base,u:'hostileuser1',note:'<script>alert(1)</script>"\'&'});await sup({...base,u:'newestuser01',note:'ล่าสุด'});await set(CODE,'ok');
 h=await stats();ok(!/<script/i.test(h)&&h.includes('&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;&amp;'),'note escaped');
 ok(h.indexOf('ล่าสุด')<h.indexOf(CODE)&&h.indexOf(h2.j.c)<h.indexOf(CODE),'pending entries before decided ones');
 ok(h.includes('<div>รอตรวจ<b>2</b></div>')&&h.includes('เลขท้าย <b>0482</b>')&&h.includes('22 ธ.ค. 12:'),'pending count, digits, Thai time');
 ok(!h.includes('STATS_KEY'),'no secret name on page')}
// ---------- 7. กรวยแฟ้มลับ นับเป็นเครื่อง ----------
{for(const [u,d,n] of [['funnel000001','open.f1',3],['funnel000002','open.f1',1],['funnel000001','gate.f1',2],['funnel000001','buy.open',1],['funnel000001','buy.sent',1],['funnel000002','buy.code',1],['funnel000001','end.f1.best',2],['funnel000001','see.end',1],['funnel000002','see.menu',1],['funnel000001','open.f2',1],['funnel000002','open.f2',1],['funnel000002','gate.f2',1],['funnel000002','end.f2.dawn',1]])
   for(let i=0;i<n;i++)ok((await hit(u,'sf',d)).status===200,'hit sf '+d);
 for(const d of ['','zzz','see.end.x.y','open.f1.a.b'])ok((await hit('funnel000003','sf',d)).status===400,'bad sf detail '+d);
 ok(st.m.get('c|all|sf|open.f1')===2&&st.m.get('c|all|sf|gate.f1')===1&&st.m.get('c|all|sf|end.f1.best')===1,'unique device counts');
 const h=await stats();ok(h.includes('<tr><td>เปิดแฟ้มลับที่ 1</td><td>2 <small>100%</small></td></tr>')&&h.includes('<tr><td>แฟ้ม 1 ถึงจุดล็อก</td><td>1 <small>50%</small></td></tr>')&&h.includes('จบ: เวรที่ไม่มีใครเซ็นแทนใคร')&&h.includes('<tr><td>เห็นการ์ดบนหน้าตอนจบ</td><td>1</td></tr>'),'funnel rows');
 ok(h.includes('<tr><td>เปิดแฟ้มลับที่ 2</td><td>2 <small>100%</small></td></tr>')&&h.includes('<tr><td>แฟ้ม 2 ถึงจุดล็อก</td><td>1 <small>50%</small></td></tr>')&&h.includes('<tr><td>จบ: คนดูคนที่หนึ่ง</td><td>1 <small>50%</small></td></tr>'),'file 2 funnel');
 ok(h.includes('<section class=pane id=s2>')&&h.includes('<h2 id=grp>'),'rest of the page intact')}

// ====================== หน้าเว็บ ======================
wipe();Date.now=realNow;
let srvMode='ok';const reqs=[];
const srv=http.createServer(async(q,res)=>{const chunks=[];for await(const c of q)chunks.push(c);const u=new URL(q.url,'http://127.0.0.1');
  if(u.pathname==='/api/sup'){reqs.push(Buffer.concat(chunks).toString());if(srvMode==='500'){res.writeHead(502);return res.end('<html>bad</html>')}}
  const r=await W.default.fetch(new Request('http://127.0.0.1'+q.url,{method:q.method,headers:{...q.headers,'cf-connecting-ip':q.headers['x-test-ip']||'203.0.113.1'},body:/GET|HEAD/.test(q.method)?undefined:Buffer.concat(chunks)}),env);
  let body=Buffer.from(await r.arrayBuffer());const h=Object.fromEntries(r.headers);
  if(u.pathname==='/index.html'&&!body.includes('support.js'))body=Buffer.from(body.toString().replace('<script src="game.js">','<script src="support.js"></script>\n<script src="game.js">'));
  res.writeHead(r.status,h);res.end(body)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const ORIGIN='http://127.0.0.1:'+srv.address().port,BASE=ORIGIN+'/index.html';
const b=await chromium.launch();const errs=[];let dev=0;
// การ์ดใน #main แบบที่ files.js ทำ: วาดใหม่เมื่อ onChange
const mount=p=>p.evaluate(()=>{window.__changes=0;window.__draw=()=>{document.getElementById('main').innerHTML=SUP.has()&&!window.__showCard?'<div class="card" id="unlocked"><h2>อ่านต่อ</h2></div>':SUP.lockHtml('f1');document.getElementById('nav').style.display='none';document.getElementById('stats').innerHTML=''};
  SUP.onChange=()=>{window.__changes++;__draw()};__draw()});
const mk=async(w=390,q='?fbtest=1')=>{const ctx=await b.newContext({viewport:{width:w,height:844},extraHTTPHeaders:{'x-test-ip':'203.0.113.'+(++dev)},permissions:[]});const p=await ctx.newPage();
  await p.addInitScript(()=>{window.__ev=[];window.__noTut=1;window.__noWelcome=1;window.dcStat=(e,d)=>window.__ev.push(e+':'+d)});p.on('pageerror',e=>errs.push(e.message));
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());p.ctx=ctx;p.open=async()=>{await p.goto(BASE+q);await p.waitForFunction(()=>window.SUP&&window.__game&&__game.S);await mount(p)};await p.open();return p};
const shot=async(p,n,el='#main [data-supcard]')=>{if(!SHOTS)return;await p.waitForTimeout(150);const f=path.join(SHOTS,n+'.png');if(el){await p.locator(el).first().screenshot({path:f})}else await p.screenshot({path:f})};
const layout=p=>p.evaluate(()=>{const roots=[...document.querySelectorAll('[data-supcard],#supmodal')];const all=roots.flatMap(r=>[r,...r.querySelectorAll('*')]).filter(e=>e.getClientRects().length);
  return {over:all.filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+.5||r.left<-.5}).map(e=>e.tagName+'.'+e.className),scroll:document.documentElement.scrollWidth-innerWidth,
    small:roots.flatMap(r=>[...r.querySelectorAll('button,a,input')]).filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<44).map(e=>e.outerHTML.slice(0,80))}});
const fits=async(p,m)=>{const l=await layout(p);ok(!l.over.length&&l.scroll<=0&&!l.small.length,m+' layout '+JSON.stringify(l))};
const has=p=>p.evaluate(()=>[SUP.has(),SUP.badge(),(SUP.state()||{}).s||null]);
const txt=p=>p.evaluate(()=>document.getElementById('main').innerText);
const resync=async p=>{await p.evaluate(()=>{localStorage.removeItem('dormcase_sup_ck')});await p.evaluate(()=>SUP.sync())};
const emoji=s=>/\p{Extended_Pictographic}/u.test(s);

// ---------- 8. นอกลิงก์เกม ----------
{const p=await mk(390,'');ok(await p.evaluate(()=>SUP.on===false&&!SUP.has()),'off without fbtest');ok((await txt(p)).includes('ลิงก์ dorm-case.tanakonp99.workers.dev')&&await p.locator('#main button[data-sup]').count()===0,'off: says game link only');await p.ctx.close()}
// ---------- 9. ทุกความกว้าง: การ์ด ฟอร์ม ช่องรหัส ----------
for(const w of [320,390]){const p=await mk(w);let t=await txt(p);
  ok(t.includes('49 บาท')&&t.includes('ครั้งเดียว')&&t.includes('ตอน 1 ถึง 10 เล่นฟรี')&&t.includes('ไม่ต้องจ่ายเพิ่ม')&&!emoji(t),'card text');ok((await has(p))[0]===false,'locked at first: no accidental unlock');
  await fits(p,w+' collapsed');await shot(p,'card_locked_'+w);
  await p.click('#main [data-sup=open]');await p.click('#main [data-sup=hascode]');await fits(p,w+' open');ok(await p.evaluate(()=>__ev.includes('sf:buy.open')),'buy.open');
  const q=await p.evaluate(()=>{const i=document.querySelector('.supqr'),a=document.querySelector('[data-supcard] a[download]');return {w:i.naturalWidth,src:i.getAttribute('src'),a:a.getAttribute('href'),dl:a.download}});ok(q.w>0&&q.src==='img/qr.png'&&q.a==='img/qr.png'&&q.dl.endsWith('.png'),'qr and save button '+JSON.stringify(q));
  t=await txt(p);ok(/ไม่ต้องใส่ชื่อ เบอร์โทร เลขบัญชี/.test(t)&&t.includes('เก็บสลิปไว้')&&!emoji(t),'privacy and keep slip');
  ok(await p.isDisabled('#main [data-sup=send]')&&await p.isDisabled('#main [data-sup=redeem]'),'buttons disabled while empty');await shot(p,'card_form_'+w);
  await p.evaluate(()=>localStorage.clear());await p.ctx.close()}
// ---------- 10. ส่ง ปลดล็อกทันที โหลดใหม่ ----------
const p=await mk();await p.click('#main [data-sup=open]');
await p.fill('#supTm','21:05');await p.fill('#supRef','๐4a82999');ok(await p.inputValue('#supRef')==='0482','ref keeps 4 digits, Thai digits converted: '+await p.inputValue('#supRef'));
await p.fill('#supNote','<img src=x onerror=window.__xss=1>"');
await p.evaluate(()=>__draw());ok(await p.inputValue('#supTm')==='21:05'&&await p.inputValue('#supRef')==='0482'&&(await p.inputValue('#supNote')).startsWith('<img'),'input survives engine re-render');
await p.open();ok(await p.inputValue('#supTm')==='21:05'&&await p.inputValue('#supRef')==='0482','draft survives reload (after switching to the bank app)');
ok(!await p.isDisabled('#main [data-sup=send]'),'send enabled');
await p.ctx.setOffline(true);const n0=reqs.length;await p.click('#main [data-sup=send]');ok(/ไม่ได้ต่อเน็ต/.test(await txt(p))&&reqs.length===n0&&!(await has(p))[0],'offline submit: message, not unlocked');await p.ctx.setOffline(false);
srvMode='500';await p.click('#main [data-sup=send]');await p.waitForFunction(()=>/ส่งไม่สำเร็จ/.test(document.getElementById('main').innerText));ok(!(await has(p))[0]&&await p.inputValue('#supRef')==='0482','server error: not unlocked, input kept');srvMode='ok';
await p.click('#main [data-sup=send]');await p.waitForSelector('#supmodal');
const code=await p.textContent('#supmodal .supcode');ok(/^JR-/.test(code)&&(await has(p))[0]&&!(await has(p))[1],'unlocked immediately with code '+code);
ok(await p.evaluate(()=>__ev.includes('sf:buy.sent')&&window.__changes===1&&!!document.getElementById('unlocked')&&!window.__xss),'onChange, engine continues, modal stays');
ok(Object.keys(JSON.parse(reqs[reqs.length-1])).sort().join()==='a,note,ref,tm,u','only these fields are sent');
ok((await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('dormcase_sup'))).sort().join()))==='c,s,t','storage shape');
await fits(p,'modal');await shot(p,'modal_code',null);
await p.click('#supmodal [data-sup=copy]');ok(/คัดลอก/.test(await p.textContent('#supmodal [data-sup=copy]')),'copy button answers');
await p.click('#supmodal [data-sup=done]');ok(await p.locator('#supmodal').count()===0,'modal closes');
await p.open();ok((await has(p))[0],'still unlocked after reload');
await p.evaluate(()=>{window.__showCard=1;__draw()});let t=await txt(p);ok(t.includes(code)&&t.includes('รอทีมงานตรวจยอด')&&t.includes('โอนเวลา 21:05')&&await p.locator('#main input').count()===0,'read-only state after submitting');
ok(await p.locator('#main [data-supcard] img').count()===0&&!await p.evaluate(()=>window.__xss),'hostile note shown as text');await fits(p,'pending');await shot(p,'card_pending');
// แก้ข้อมูล
await p.click('#main [data-sup=edit]');await p.fill('#supTm','21:15');await p.fill('#supNote','แก้เวลา');await shot(p,'card_edit');await p.click('#main [data-sup=send]');await p.waitForFunction(()=>/21:15/.test(document.getElementById('main').innerText));
ok(rec(code).tm==='21:15'&&[...st.m.keys()].filter(k=>k.startsWith('sup|')).length===1&&await p.locator('#supmodal').count()===0,'edit updates the same entry');
// ---------- 11. เครื่องที่สองใช้รหัส เครื่องที่หก ----------
const p2=await mk();await p2.click('#main [data-sup=hascode]');await p2.fill('#supCi','JR-2222-3333-4444');await p2.click('#main [data-sup=redeem]');await p2.waitForFunction(()=>/ใช้รหัสนี้ไม่ได้/.test(document.getElementById('main').innerText));
ok(!(await has(p2))[0]&&await p2.inputValue('#supCi')==='JR-2222-3333-4444','wrong code: stays locked, input kept');await shot(p2,'card_badcode');
await p2.fill('#supCi',code.toLowerCase());await p2.click('#main [data-sup=redeem]');await p2.waitForSelector('#supmodal');ok((await has(p2))[0]&&await p2.evaluate(()=>__ev.includes('sf:buy.code')),'second device unlocked by code');await p2.click('#supmodal [data-sup=done]');
for(let i=3;i<=5;i++)await sup({a:'code',u:'otherdevice0'+i,c:code});
{const p6=await mk();await p6.click('#main [data-sup=hascode]');await p6.fill('#supCi',code);await p6.click('#main [data-sup=redeem]');await p6.waitForFunction(()=>/ไม่เกิน 5 เครื่อง/.test(document.getElementById('main').innerText));ok(!(await has(p6))[0],'6th device refused');await p6.ctx.close()}
// ---------- 12. ไม่พบยอด ย้อนกลับ ยืนยัน ออฟไลน์ ----------
let c0=reqs.length;await resync(p);ok(reqs.length===c0+1&&(await has(p))[2]==='new','sync asks the server');
await set(code,'no');c0=reqs.length;await p.evaluate(()=>SUP.sync());await p.evaluate(()=>SUP.sync());ok(reqs.length===c0&&(await has(p))[0],'no second request within a few minutes');
await p.ctx.setOffline(true);await resync(p);ok((await has(p))[0],'offline never locks');await p.ctx.setOffline(false);
srvMode='500';await resync(p);ok((await has(p))[0],'server error never locks');srvMode='ok';
{const keep=rec(code);st.m.delete('sup|'+code);await resync(p);ok((await has(p))[0],'unknown code answer does not lock');await st.put('sup|'+code,keep)}
await p.evaluate(()=>{window.__showCard=0;__draw();window.__changes=0});await resync(p);ok((await has(p))[2]==='no'&&!(await has(p))[0]&&await p.evaluate(()=>__changes===1),'definite no locks again');
t=await txt(p);ok(t.includes('ยังไม่พบยอด')&&t.includes(code)&&t.includes('ติดต่อทีมงาน')&&t.includes('ส่งข้อมูลการโอนอีกครั้ง')&&t.includes('มีรหัสแล้ว'),'kind message with ways forward');await fits(p,'rejected');await shot(p,'card_rejected');
await p.click('#main [data-a=sheet][data-s=fb]');ok(await p.locator('#sheet #fbx').count()===1||await p.evaluate(()=>!!document.querySelector('#sheet.on #fbx')),'contact button opens the message sheet');await p.evaluate(()=>{const x=document.querySelector('#sheet [data-a=close]');x&&x.click()});await mount(p);
await set(code,'new');await resync(p);ok((await has(p))[0]&&(await has(p))[2]==='new','undo unlocks again');
await set(code,'no');await resync(p);await p.click('#main [data-sup=open]');ok((await txt(p)).includes('ไม่ต้องโอนซ้ำ'),'do not pay twice');await fits(p,'resubmit form');await shot(p,'card_resubmit');
await p.fill('#supTm','21:20');await p.fill('#supRef','0482');await p.click('#main [data-sup=send]');await p.waitForSelector('#supmodal');
ok((await p.textContent('#supmodal .supcode'))===code&&(await has(p))[0]&&rec(code).st==='new','resubmit unlocks, same code');await p.click('#supmodal [data-sup=done]');
await set(code,'ok');await resync(p);ok((await has(p))[1],'badge after confirm');await p.evaluate(()=>{window.__showCard=1;__draw()});t=await txt(p);ok(t.includes('ยืนยันแล้ว')&&t.includes(code)&&!t.includes('รอทีมงาน'),'confirmed card');await fits(p,'confirmed');await shot(p,'card_confirmed');
await resync(p2);ok((await has(p2))[1],'second device gets the badge too');
await p.setViewportSize({width:320,height:700});await fits(p,'320 confirmed');await set(code,'no');await resync(p);await fits(p,'320 rejected');await set(code,'new');await resync(p);await fits(p,'320 pending');
// ---------- 14. ต่อกับเอนจินแฟ้มลับจริง (ข้ามเมื่อยังไม่มี files.js) ----------
if(fs.existsSync(path.join(ROOT,'files.js'))&&fs.existsSync(path.join(ROOT,'sf1.js'))){const g=await mk();
  await g.evaluate(()=>{localStorage.setItem('dormcase2_ends',JSON.stringify(['reach']));localStorage.setItem('dormcase_sf1',JSON.stringify({v:1,ph:'node',g:1,m:1500,trust:50}))});
  await g.reload();await g.waitForFunction(()=>window.SF&&window.__game&&__game.S);await g.evaluate(()=>SF.open('f1'));await g.waitForSelector('#main [data-supcard]');
  await fits(g,'gate in files engine');await shot(g,'gate_in_engine',null);
  await g.click('#main [data-sup=open]');await g.fill('#supTm','10:30');await g.fill('#supRef','5555');
  await g.evaluate(()=>SF.render());ok(await g.inputValue('#supRef')==='5555','engine re-render keeps input');
  await g.click('#main [data-a=sheet][data-s=fb]').catch(()=>{});
  await g.click('#main [data-sup=send]');await g.waitForSelector('#supmodal');
  ok(await g.locator('#main [data-supcard]').count()===0&&await g.evaluate(()=>SUP.has()&&SF.on),'engine drops the lock card as soon as it unlocks, code stays in the modal');
  await shot(g,'gate_unlocked_modal',null);await g.click('#supmodal [data-sup=done]');await g.ctx.close()}
// ---------- 13. ภาพหน้าสถิติ ----------
if(SHOTS){await sup({a:'send',u:'shotuser0001',tm:'08:12',ref:'7731',note:'โอนจากบัญชีแม่นะครับ <b>ตัวหนา</b>'});await sup({a:'send',u:'shotuser0002',tm:'23:47',ref:'0915'});
  const x=(await sup({a:'send',u:'shotuser0003',tm:'12:00',ref:'1234'})).j.c;await set(x,'no');
  const s=await mk();await s.goto(ORIGIN+'/stats?k='+K+'#sup');await s.waitForSelector('#sup');
  const clip=await s.evaluate(()=>{const a=document.querySelector('#sup').getBoundingClientRect(),z=a;return {x:0,y:a.top+scrollY-8,width:innerWidth,height:z.height}});
  await s.screenshot({path:path.join(SHOTS,'stats_supporters.png'),fullPage:true,clip});ok(await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'stats page fits 390');
  s.on('dialog',d=>d.accept());const before=await s.locator('button.sup-ok').count();await s.locator('button.sup-ok').first().click();await s.waitForLoadState();await s.waitForSelector('#sup');ok(await s.locator('button.sup-ok').count()===before-1,'confirm button works in the browser');await s.ctx.close()}
ok(!errs.length,'page errors '+JSON.stringify(errs));
await b.close();srv.close();fs.rmSync(tmp,{recursive:true,force:true});
console.log('support: '+pass+' passed, '+fail+' failed');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
