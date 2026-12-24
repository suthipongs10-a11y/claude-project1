// node tests/stats_page.js   (SHOTS=<โฟลเดอร์> เก็บภาพ)
// หน้าสถิติของเจ้าของเกม (stats_page.mjs): ทุกตอนของทุกซีซั่นขึ้นเสมอแม้ยังไม่มีคนเล่น · แท็บสลับได้โดยไม่ใช้ JavaScript · จำนวนคนต่อซีซั่นไม่นับซ้ำ · ไม่ล้นจอ
const {execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.SHOTS;let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
class Store{constructor(){this.m=new Map()}async get(k){return this.m.has(k)?structuredClone(this.m.get(k)):undefined}async put(k,v){this.m.set(k,structuredClone(v))}
  async delete(k){for(const x of [].concat(k))this.m.delete(x)}async list(o={}){let ks=[...this.m.keys()].filter(k=>!o.prefix||k.startsWith(o.prefix)).sort();if(o.reverse)ks.reverse();return new Map(ks.map(k=>[k,this.m.get(k)]))}}
(async()=>{const out=fs.mkdtempSync(path.join(os.tmpdir(),'stp-'));execFileSync('python3',[path.join(ROOT,'build_worker.py'),out]);
const mjs=path.join(out,'main','index.mjs');fs.copyFileSync(path.join(out,'main','index.js'),mjs);const W=await import(pathToFileURL(mjs).href),st=new Store(),DO=new W.Stats({storage:st}),K='key-test';
const env={STATS_KEY:K,STATS:{idFromName:n=>n,get:()=>({fetch:(u,i)=>DO.fetch(new Request(u,i))})},BG:{fetch:r=>new Response(fs.readFileSync(path.join(ROOT,new URL(r.url).pathname)),{headers:{'content-type':'image/png'}})},IMG:{fetch:()=>new Response('')}};
const call=(p,b)=>W.default.fetch(new Request('https://x.workers.dev'+p,b?{method:'POST',body:JSON.stringify(b)}:{}),env),hit=(u,e,d)=>call('/api/hit',{u,e,d,n:0});
const EM=JSON.parse(/window\.EPMAN=(\{.*?\});\n/.exec(fs.readFileSync(path.join(ROOT,'episodes.js'),'utf8'))[1]),LAST=JSON.parse(fs.readFileSync(path.join(ROOT,'release.json'),'utf8')).last,eps=Object.keys(EM).filter(e=>+e.slice(1)<=LAST),S2=eps.filter(e=>/ซีซั่น 2/.test(EM[e].season)),S3=eps.filter(e=>/ซีซั่น 3/.test(EM[e].season)),S1=eps.filter(e=>!S2.includes(e)&&!S3.includes(e)),SN=e=>S3.includes(e)?3:S2.includes(e)?2:1;
const pane=(h,id)=>{const i=h.indexOf('<section class=pane id='+id+'>');return i<0?'':h.slice(i,h.indexOf('</section>',i))};
// ---------- 1. ยังไม่มีข้อมูลเลย ----------
let h=await (await call('/stats?k='+K)).text();ok(S1.length===10&&S2.length===6&&S1.length+S2.length+S3.length===LAST,'every released episode has a season');
ok(eps.every(e=>pane(h,'s'+SN(e)).includes('<b>'+EM[e].title+'</b>')),'every episode listed with no data at all');
ok((pane(h,'s2').match(/ยังไม่มีคนเล่น/g)||[]).length===6&&!/undefined|NaN|null/.test(h.replace(/<style>.*?<\/style>/s,'')),'empty state, no undefined/NaN');
ok(eps.every(e=>{const i=eps.indexOf(e);return i>=0&&pane(h,'s'+SN(e)).includes('cover'+SN(e)+'.png')}),'covers from the right sheet');
// ---------- 2. คนเดิมเล่นหลายตอนนับหนึ่งต่อซีซั่น ----------
for(const [u,e] of [['devaaaaaa1','s1'],['devaaaaaa1','s2'],['devaaaaaa1','s11'],['devbbbbbb2','s11'],['devbbbbbb2','s12'],['devcccccc3','s1']]){await hit(u,'visit','facebook-app');await hit(u,'start',e)}
await hit('devaaaaaa1','visit','l.facebook.com');await hit('devaaaaaa1','visit','line-app');
for(const d of [2,3,4])await hit('devaaaaaa1','day','s11.'+d);await hit('devbbbbbb2','day','s11.2');await hit('devaaaaaa1','end','s11.best');await hit('devaaaaaa1','end','s11.goat');await hit('devzzzzzz9','start','zz');await hit('devzzzzzz9','end','constructor.x');
for(const [u,r] of [['devaaaaaa1',4],['devbbbbbb2',3]])await call('/api/fb',{u,t:'rating',r,ep:'s11',go:1});
const o=await (await DO.fetch(new Request('https://s/all'))).json();ok(JSON.stringify(o.dev)==='{"1":{"p":2,"f":0},"2":{"p":2,"f":1}}','unique devices per season '+JSON.stringify(o.dev));
h=await (await call('/stats?k='+K)).text();const p2=pane(h,'s2');
ok(p2.includes('<div>คนเล่นซีซั่นนี้<b>2</b></div>')&&p2.includes('<div>จบอย่างน้อย 1 ตอน<b>1</b></div>')&&p2.includes('<div>เล่นจบ (รอบ)<b>2</b></div>')&&p2.includes('<div>ได้ตอนจบดีที่สุด (รอบ)<b>1</b></div>'),'season 2 tiles');
ok(p2.includes('เริ่ม <strong>2</strong> · จบ <strong>1</strong> (50%)')&&p2.includes('คะแนนเฉลี่ย 3.50 จาก 4 (2 คน)'),'episode row and rating');
ok(p2.includes(EM.s11.ENDS.best[0]+'<em>ดีที่สุด</em>')&&p2.includes('ยังไม่มีใครได้ '+(Object.keys(EM.s11.ENDS).length-2)+' แบบ'),'endings with best mark and the ones nobody got');
ok((p2.match(/<details class=ep>/g)||[]).length===2&&(p2.match(/ยังไม่มีคนเล่น/g)||[]).length===4,'two played, four empty');
ok(pane(h,'ov').includes('<span>Facebook</span>')&&!/l\.facebook/.test(h),'sources merged by name');ok(!/<script/i.test(h),'no script on the page');
// ---------- 3. เบราว์เซอร์: แท็บ ล้นจอ ----------
const srv=http.createServer(async(q,s)=>{const r=await W.default.fetch(new Request('http://127.0.0.1'+q.url),env);s.writeHead(r.status,Object.fromEntries(r.headers));s.end(Buffer.from(await r.arrayBuffer()))}).listen(0);await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch(),B='http://127.0.0.1:'+srv.address().port+'/stats?k='+K;
for(const w of [360,420,1000]){const c=await b.newContext({viewport:{width:w,height:800},deviceScaleFactor:SHOTS?2:1}),p=await c.newPage();await p.route(/googleapis|gstatic/,r=>r.abort());await p.goto(B);
  const vis=()=>p.evaluate(()=>[...document.querySelectorAll('.pane')].filter(x=>x.offsetHeight).map(x=>x.id).join()),on=()=>p.evaluate(()=>[...document.querySelectorAll('nav a')].filter(a=>getComputedStyle(a).color==='rgb(26, 20, 8)').map(a=>a.getAttribute('href')).join());
  ok(await vis()==='ov'&&await on()==='#ov','overview first '+w);
  for(const t of ['s3','s2','s1','fb','lb','sup','ov']){await p.click(`nav a[href="#${t}"]`);ok(await vis()===t&&await on()==='#'+t,'tab '+t+' '+w+' '+await vis()+' '+await on());
    if(t==='s2')await p.locator('#s2 details.ep summary').first().click();
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&scrollY===0),'fits and starts at top '+t+' '+w);
    ok(await p.evaluate(()=>[...document.querySelectorAll('nav a,summary,button,.fbf')].filter(e=>e.offsetHeight&&e.offsetHeight<38).length)===0,'tap size '+t);
    if(SHOTS)await p.screenshot({path:path.join(SHOTS,'stats_'+w+'_'+t+'.png'),fullPage:true})}
  await p.click('.sc.c2');ok(await vis()==='s2','season card opens the season tab');await p.goto(B+'&fb=unread#fb');ok(await vis()==='fb','filter link lands on messages');await p.goto(B+'#grp');ok(await vis()==='sup','old #grp link opens support');await c.close()}
await b.close();srv.close();fs.rmSync(out,{recursive:true,force:true});console.log('stats_page: '+pass+' passed, '+fail+' failed');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
