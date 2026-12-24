// node tests/feedback_worker.js  (STATS_HTML=<ไฟล์> เขียนหน้าสถิติจากข้อความตัวอย่างไว้ถ่ายภาพ)
// ตรวจฝั่ง Worker ของข้อความจากผู้เล่น: สร้าง Worker ด้วย build_worker.py แล้วโหลด main/index.js ใน Node พร้อม Durable Object ปลอมในหน่วยความจำ
// /api/fb ตรวจและตัดค่า · เหตุ grp ของกลุ่มคนเล่นและส่วน "กลุ่มคนเล่น" บนหน้าสถิติ · จำกัดความถี่ต่อเครื่องและต่อไอพี · ไม่เก็บไอพีจริง · หน้า /stats หนีอักขระ HTML ทุกช่อง · ลบ อ่านแล้ว ตัวกรอง · ตัวนับเดิมยังทำงาน
const {execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),{pathToFileURL}=require('url');
const ROOT=path.join(__dirname,'..');let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
// ที่เก็บของ Durable Object แบบง่าย: get put delete list(prefix reverse limit) คัดลอกค่าทุกครั้งเหมือนของจริง
class Store{constructor(){this.m=new Map()}
  async get(k){return this.m.has(k)?structuredClone(this.m.get(k)):undefined}
  async put(k,v){this.m.set(k,structuredClone(v))}
  async delete(k){if(Array.isArray(k)){if(k.length>128)throw new Error('delete >128 keys');let n=0;for(const x of k)n+=this.m.delete(x)?1:0;return n}return this.m.delete(k)}
  async list(o={}){let ks=[...this.m.keys()].filter(k=>!o.prefix||k.startsWith(o.prefix)).sort();if(o.reverse)ks.reverse();if(o.limit)ks=ks.slice(0,o.limit);return new Map(ks.map(k=>[k,structuredClone(this.m.get(k))]))}}
(async()=>{
const out=fs.mkdtempSync(path.join(os.tmpdir(),'fbw-'));execFileSync('python3',[path.join(ROOT,'build_worker.py'),out]);
const mjs=path.join(out,'main','index.mjs');fs.copyFileSync(path.join(out,'main','index.js'),mjs);
const W=await import(pathToFileURL(mjs).href);
const st=new Store(),DO=new W.Stats({storage:st});
const env={STATS_KEY:'key-test-123',STATS:{idFromName:n=>n,get:()=>({fetch:(u,i)=>DO.fetch(new Request(u,i))})},IMG:{fetch:()=>new Response('img')},BG:{fetch:()=>new Response('bg')}};
let NOW=Date.parse('2026-12-20T03:00:00Z');const realNow=Date.now;Date.now=()=>NOW;
const call=(p,o={})=>W.default.fetch(new Request('https://dorm-case.test.workers.dev'+p,o),env);
const fb=async(b,ip='203.0.113.7',raw)=>{const r=await call('/api/fb',{method:'POST',headers:{'content-type':'application/json','cf-connecting-ip':ip},body:raw!=null?raw:JSON.stringify(b)});let j=null;try{j=await r.json()}catch(e){}return {s:r.status,j}};
const msgs=()=>[...st.m].filter(([k])=>k.startsWith('fb|'));const clear=()=>{for(const k of [...st.m.keys()])if(/^(fb|l)\|/.test(k))st.m.delete(k)};
const base={u:'abcdefgh123',t:'like',x:'ชอบตัวละครป้ามาก',c:'',ep:'s1',day:3,hr:0,go:1,ends:['reach'],done:0,end:'',sw:390,dev:'android',app:'line'};
let ipn=0;const nip=()=>'198.51.100.'+(++ipn);

// ---------- 1. ส่งได้ เก็บใต้คีย์ fb|เวลา|สุ่ม ค่าที่เก็บผ่านการตัด ----------
{const r=await fb(base,nip());ok(r.s===200&&r.j&&r.j.ok===true,'valid message accepted '+JSON.stringify(r));
 const m=msgs();ok(m.length===1&&/^fb\|2026-12-20T03:00:00\.000Z\|[a-f0-9]{8}$/.test(m[0][0]),'stored under fb|<ISO>|<random>: '+(m[0]||[])[0]);
 const v=m[0][1];ok(v.t==='like'&&v.x==='ชอบตัวละครป้ามาก'&&v.ep==='s1'&&v.dy===3&&v.go===1&&v.dv==='android'&&v.ap==='line'&&v.sw===390&&v.rd===0&&v.r===0&&v.day==='2026-12-20','stored fields '+JSON.stringify(v));
 ok(!JSON.stringify(v).includes('198.51.100'),'raw ip not in the message')}
clear();
// ---------- 2. ตรวจค่า: หัวข้อ รหัสเครื่อง JSON เสีย ข้อความว่าง คะแนน ----------
{const bad=async(b,why,m,raw)=>{const r=await fb(b,nip(),raw);ok(r.j&&r.j.ok===false&&r.j.why===why&&r.s>=400,m+' -> '+JSON.stringify(r))};
 await bad({...base,t:'spam'},'topic','unknown topic');await bad({...base,t:''},'topic','missing topic');await bad({...base,t:['like']},'topic','topic as array');
 await bad({...base,u:'short'},'bad','short uid');await bad({...base,u:'<>!!<>!!<>'},'bad','uid of symbols only');
 await bad(null,'bad','broken JSON','{"t":"like",');await bad(null,'bad','array body','[1,2]');await bad(null,'bad','string body','"hi"');
 await bad({...base,x:'  a b  '},'empty','2 non-space chars, no rating');await bad({...base,x:'\u200b\u200b\u200b\u200b'},'empty','zero-width only');
 await bad({...base,t:'rating',x:'',r:0},'empty','rating topic without rating');await bad({...base,t:'rating',x:'',r:-3},'empty','negative rating clamps to 0');
 await bad({...base,t:'rating',x:'',r:'abc'},'empty','non-number rating');
 ok(msgs().length===0,'nothing stored from rejected bodies');
 let r=await fb({...base,x:'abc'},nip());ok(r.j.ok,'3 chars accepted');r=await fb({...base,x:'',r:3},nip());ok(r.j.ok,'rating alone accepted for a normal topic');
 r=await fb({...base,t:'rating',x:'',r:9},nip());ok(r.j.ok&&msgs().some(([,v])=>v.t==='rating'&&v.r===4),'rating 9 clamped to 4');
 r=await call('/api/fb');ok(r.status===405,'GET /api/fb is 405')}
clear();
// ---------- 3. ตัดความยาวและอักขระควบคุม · ขนาดเกิน 4KB ----------
{await fb({...base,x:'ก'.repeat(1000),c:'c'.repeat(200)},nip());let v=msgs()[0][1];ok(v.x.length===600&&v.c.length===80,'text 600 / contact 80: '+v.x.length+'/'+v.c.length);clear();
 await fb({...base,x:'บรรทัด1\r\nบรรทัด2\u0000\u0007\u202Eกลับทิศ\u200Bx\n\n\n\n\nท้าย\t!',c:'line:\nabc\u0000'},nip());v=msgs()[0][1];
 ok(v.x==='บรรทัด1\nบรรทัด2กลับทิศx\n\nท้าย !','control/bidi stripped, CRLF and blank lines folded: '+JSON.stringify(v.x));ok(v.c==='line: abc','contact one line: '+JSON.stringify(v.c));clear();
 await fb({...base,ep:'S1<script>x',day:1e9,hr:-5,sw:'abc',dev:'windows',app:'tiktok',ends:Array.from({length:50},(_,i)=>'e'+i+'"<'),done:'yes',end:'best<img>',go:0},nip());v=msgs()[0][1];
 ok(v.ep==='S1script'&&v.dy===99&&v.hr===0&&v.sw===0&&v.dv===''&&v.ap===''&&v.en.length===20&&v.en[0]==='e0'&&v.dn===1&&v.e==='bestimg'&&v.go===0,'short fields cleaned and clamped '+JSON.stringify(v));
 ok(Object.keys(v).sort().join()==='ap,c,day,dn,dv,dy,e,en,ep,go,hr,r,rd,sw,t,ts,u,x','only known fields stored (no ua, no ip): '+Object.keys(v).sort().join());clear();
 const thai={...base,x:'ก'.repeat(600),c:'ข'.repeat(80)};let r=await fb(thai,nip());ok(r.j.ok,'600 Thai chars + 80 contact fits in 4KB ('+Buffer.byteLength(JSON.stringify(thai))+' bytes)');
 r=await fb(null,nip(),JSON.stringify({...base,x:'x'.repeat(4100)}));ok(r.s===413&&r.j.why==='big','body over 4KB rejected 413 '+JSON.stringify(r))}
clear();
// ---------- 4. จำกัดความถี่: 5 ต่อ 10 นาที 20 ต่อวัน ต่อเครื่องและต่อไอพี ----------
{const t0=NOW;let r;for(let i=0;i<5;i++){r=await fb({...base,u:'uidlimit01'},nip());ok(r.j.ok,'uid send '+(i+1))}
 r=await fb({...base,u:'uidlimit01'},nip());ok(r.s===429&&r.j.why==='rate','6th in 10 min from one device refused (new ip) '+JSON.stringify(r));
 NOW+=11*60e3;r=await fb({...base,u:'uidlimit01'},nip());ok(r.j.ok,'after 10 minutes the device can send again');
 const ip='192.0.2.55';for(let i=0;i<5;i++){r=await fb({...base,u:'ipuser000'+i},ip);ok(r.j.ok,'ip send '+(i+1))}
 r=await fb({...base,u:'ipuser0099'},ip);ok(r.s===429&&r.j.why==='rate','6th in 10 min from one ip refused (new device)');
 // ต่อวัน: ส่งห่างกัน 3 นาทีจนครบ 20
 clear();let n=0;for(let i=0;i<25;i++){NOW+=3*60e3;r=await fb({...base,u:'uidday0001'},nip());if(r.j.ok)n++}
 ok(n===20,'20 per device per day, got '+n);
 const all=JSON.stringify([...st.m]);ok(!all.includes('192.0.2.55')&&!all.includes('198.51.100.'),'no raw ip anywhere in storage');
 ok([...st.m.keys()].some(k=>/^l\|2026-12-20\|i\|[a-f0-9]{20}$/.test(k)),'ip kept only as a 20-hex hash key');
 // วันใหม่ (เวลาไทย): เกลือใหม่ ตัวนับเก่าถูกลบ เครื่องเดิมส่งได้อีก
 const salt1=(await st.get('m|fbsalt')).v;NOW=Date.parse('2026-12-20T17:30:00Z');r=await fb({...base,u:'uidday0001'},nip());
 ok(r.j.ok,'next Thai day the device can send again');ok(![...st.m.keys()].some(k=>k.startsWith('l|2026-12-20|')),'old day rate keys deleted');
 ok((await st.get('m|fbsalt')).v!==salt1&&(await st.get('m|fbsalt')).d==='2026-12-21','salt rotated for 2026-12-21');
 r=await fb({...base,u:'noipuser01'},'');ok(r.j.ok,'works without cf-connecting-ip (uid limit only)');NOW=t0}
clear();
// ---------- 5. หน้าสถิติ: กุญแจ หนีอักขระ ตัวกรอง อ่านแล้ว ลบ ----------
const K='key-test-123',form=(p,o)=>call(p,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(o).toString()});
{ok((await call('/stats')).status===404,'/stats without key is 404');ok((await call('/stats?k=wrong')).status===404,'/stats wrong key is 404');
 ok((await form('/stats/fb-del',{k:'wrong',id:'x'})).status===404,'fb-del wrong key is 404');ok((await call('/stats/fb-del?k='+K)).status===405,'GET fb-del with key is 405');
 const env0=env.STATS_KEY;env.STATS_KEY='';ok((await call('/stats?k=')).status===404,'/stats with no secret set is 404');env.STATS_KEY=env0;
 // ตัวนับเดิม
 for(const e of [['visit','direct'],['start','s1'],['end','s1.best'],['fb','stuck']]){const r=await call('/api/hit',{method:'POST',body:JSON.stringify({u:'hituser001',e:e[0],d:e[1]})});ok(r.status===200,'hit '+e.join(':'))}
 ok(st.m.get('c|all|fin|s1')===1&&st.m.has('f|s1|hituser001'),'finished marker f|s1|uid still written');
 // กลุ่มคนเล่น: grp ที่.ชนิด รับได้ เหตุที่ไม่รู้จักยังถูกปฏิเสธ
 const G=[['end.facebook',3],['end.line',1],['rate.line',2],['close.facebook',1],['menu.line',1],['menu.copy',2],['rate.copy',1],['zzz.facebook',1]];
 for(const [d,n] of G)for(let i=0;i<n;i++){const r=await call('/api/hit',{method:'POST',body:JSON.stringify({u:'grpuser0'+i+'x',e:'grp',d})});ok(r.status===200,'hit grp:'+d)}
 ok(st.m.get('c|2026-12-20|grp|end.facebook')===3&&st.m.get('c|2026-12-20|grp|menu.copy')===2,'grp counters stored per day');
 {const r=await call('/api/hit',{method:'POST',body:JSON.stringify({u:'grpuser0x',e:'group',d:'end.facebook'})});ok(r.status===400,'unknown event still rejected')}
 {const r=await call('/api/hit',{method:'POST',body:JSON.stringify({u:'grpuser0x',e:'grp',d:'<b>end.line</b>'})});ok(r.status===200&&st.m.get('c|2026-12-20|grp|bend.lineb')===1,'grp detail cleaned');st.m.delete('c|2026-12-20|grp|bend.lineb')}
 {const h=await (await call('/stats?k='+K)).text();const sec=h.slice(h.indexOf('<h2 id=grp>'),h.indexOf('<h2>แฟ้มลับ'));
  ok(h.includes('<div>กดเข้ากลุ่ม<b>9</b></div>'),'tile กดเข้ากลุ่ม counts joins without copies (3+1+2+1+1+1 other = 9)');
  ok(sec.includes('กลุ่มคนเล่น')&&sec.includes('<tr><td>หน้าตอนจบ</td><td>3</td><td>1</td><td>0</td><td>0</td><td>4</td></tr>'),'group table: ending row '+sec.slice(0,400));
  ok(sec.includes('<tr><td>หลังกดชอบ</td><td>0</td><td>2</td><td>0</td><td>1</td><td>2</td></tr>')&&sec.includes('<tr><td>ปิดเรื่องตอน 10</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td></tr>')&&sec.includes('<tr><td>เมนู</td><td>0</td><td>1</td><td>0</td><td>2</td><td>1</td></tr>'),'group table: rate, close, menu rows (copy separate)');
  ok(sec.includes('<tr><td>ที่อื่น</td><td colspan=4></td><td>1</td></tr>'),'unknown place counted as ที่อื่น');
  ok(h.indexOf('<h2>เลี้ยงกาแฟ</h2>')<h.indexOf('<h2 id=grp>')&&h.indexOf('<h2 id=grp>')<h.indexOf('<h2>รายวัน'),'group section after coffee, before daily');
  ok(h.includes('<th>ข้อความ</th><th>กลุ่ม</th></tr>')&&/<td>20 ธ.ค.<\/td>(<td>\d+<\/td>){8}<td>9<\/td><\/tr><tr class=src><td colspan=10>/.test(h),'daily table has the group column (9 joins today)');
  ok(h.includes('<div>เปิดคิวอาร์กาแฟ<b>')&&h.includes('<h2>เลี้ยงกาแฟ</h2>'),'coffee tile and table kept')}
 const S=[{t:'stuck',x:'ติดวันที่ 4 หากุญแจห้อง 302 ไม่เจอ',ep:'s2',day:4,r:0,u:'sampleuid01',dev:'ios',app:'facebook',sw:375},
  {t:'want',x:'อยากเล่นคดีผีในหอบ้าง\nแล้วก็อยากให้ป้ามีบทเยอะขึ้น',ep:'s9',day:7,done:1,end:'best',ends:['best','quiet'],r:4,u:'sampleuid02',dev:'android',app:'line',sw:412,c:'line: @aun.k'},
  {t:'bug',x:'<script>alert(1)</script> ปุ่มกดไม่ได้',c:'"><img src=x onerror=alert(1)>',ep:'s5',day:2,u:'sampleuid03',dev:'desktop',sw:1440},
  {t:'ask',x:"</p><a href=\"javascript:alert(1)\">คลิก</a><style>body{display:none}</style>&amp; ' \" `",ep:'s4',hr:30,u:'sampleuid04',dev:'ios',app:'messenger',sw:390},
  {t:'rating',x:'',r:2,ep:'s1',done:1,end:'goat',ends:['goat'],u:'sampleuid05',dev:'android',sw:360},
  {t:'rating',x:'',r:1,ep:'s9',done:1,end:'best',u:'sampleuid02',dev:'android',sw:412},
  {t:'like',x:'ชอบตอน 8 ที่สลับอดีตกับปัจจุบันมาก',r:3,ep:'s8',day:5,u:'sampleuid06',dev:'android',app:'other',sw:393}];
 for(const m of S){NOW+=60e3;const r=await fb({go:1,...m},nip());ok(r.j.ok,'sample '+m.t+' '+JSON.stringify(r.j))}
 let r=await call('/stats?k='+K),h=await r.text();ok(r.status===200&&h.includes('ข้อความจากผู้เล่น'),'stats page has the messages section');
 ok(h.includes('<section class=pane id=fb>')&&h.includes('<a href="#fb">ข้อความ<i>'),'messages have their own tab with the unread badge');
 ok(!/<script|<img|<a href="javascript|<style>body\{display/i.test(h),'no live script/img/javascript link/style from player text');
 ok(h.includes('&lt;script&gt;alert(1)&lt;/script&gt;')&&h.includes('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;')&&h.includes('&lt;/p&gt;&lt;a href=&quot;javascript:alert(1)&quot;&gt;')&&h.includes('&amp;amp; &#39; &quot; `'),'payloads render as text');
 ok(h.includes('ซ.1 ตอน 9 · คนเลียนแบบ')&&h.includes('จบแล้ว: '),'episode and ending names in Thai');
 ok(h.includes('ชั่วโมงที่ 30'),'clock episode shows the hour');ok(h.includes('ติดต่อกลับ: <b>line: @aun.k</b>'),'contact shown');
 ok(/ทุกตอน<\/td><td>1 <small>/.test(h),'rating table overall row');
 // คะแนน: เครื่อง sampleuid02 ให้ s9 สองครั้ง (4 แล้ว 1) นับครั้งล่าสุดครั้งเดียว
 const TY=S.filter(m=>m.x&&m.x.trim()||m.c).length,RO=S.length-TY;
 const o=await (await DO.fetch(new Request('https://s/all'))).json();ok(JSON.stringify(o.fb.rate.s9)==='[0,1,0,0,0]'&&JSON.stringify(o.fb.rate.all)==='[0,1,1,1,0]','one vote per device per episode, latest wins '+JSON.stringify(o.fb.rate));
 ok(o.fb.n===S.length&&o.fb.unread===TY&&o.fb.typed===TY&&o.fb.topics.rating===2,'counts '+JSON.stringify({n:o.fb.n,u:o.fb.unread,t:o.fb.topics}));
 ok(!o.fb.list.some(m=>!m.id.startsWith('fb|')),'finished markers f|… never listed as messages');ok(o.c['all|fin|s1']===1&&o.c['2026-12-20|fb|stuck']===1,'old counters intact, fb counter counted');
 // ตัวกรอง
 h=await (await call('/stats?k='+K+'&fb=stuck')).text();ok((h.match(/class="fbm/g)||[]).length===1&&h.includes('หากุญแจห้อง 302'),'filter stuck shows one card');
 h=await (await call('/stats?k='+K+'&fb=%3Cscript%3E')).text();ok((h.match(/class="fbm/g)||[]).length===TY&&!h.includes('<script'),'unknown filter ignored and not echoed');
 // อ่านแล้ว: ยังไม่อ่านขึ้นก่อน
 const ids=o.fb.list.map(m=>m.id),newest=ids[0];r=await form('/stats/fb-read',{k:K,id:newest,f:'',v:'1'});
 ok(r.status===303&&r.headers.get('location')==='/stats?k='+K+'#fb','read redirects back '+r.status+' '+r.headers.get('location'));ok((await st.get(newest)).rd===1,'read flag stored');
 h=await (await call('/stats?k='+K)).text();const cards=h.split('class="fbm').slice(1);ok(cards.length===TY&&cards[cards.length-1].startsWith('"><')&&cards.slice(0,-1).every(c=>c.startsWith(' new')),'unread first, read last and not highlighted');
 ok(cards[cards.length-1].includes('ทำเป็นยังไม่อ่าน'),'read card offers mark unread');
 r=await form('/stats/fb-read',{k:K,id:newest,v:'0',f:'unread'});ok((await st.get(newest)).rd===0&&r.headers.get('location').endsWith('&fb=unread#fb'),'mark unread keeps filter');
 h=await (await call('/stats?k='+K+'&fb=unread')).text();ok((h.match(/class="fbm/g)||[]).length===TY,'unread filter');
 ok(/<details class=fbro><summary>กดคะแนนอย่างเดียว ไม่ได้พิมพ์ /.test((await (await call('/stats?k='+K)).text()))===(RO>0),'rating-only entries folded into a details block ('+RO+')');
 // ลบ
 const bug=o.fb.list.find(m=>m.t==='bug').id;r=await form('/stats/fb-del',{k:'nope',id:bug});ok(r.status===404&&await st.get(bug),'delete with wrong key refused, message kept');
 r=await form('/stats/fb-del',{k:K,id:'c|all|players|'});ok(r.status===303&&st.m.has('c|all|players|'),'delete of a non-message key is a no-op');
 r=await form('/stats/fb-del',{k:K,id:bug,f:'bug'});ok(r.status===303&&!(await st.get(bug)),'delete removes the message');
 h=await (await call('/stats?k='+K)).text();ok(!h.includes('ปุ่มกดไม่ได้')&&(h.match(/class="fbm/g)||[]).length===TY-1,'deleted message gone from the page');
 ok(h.includes('<form method=post action="/stats/fb-del" onsubmit=')&&h.includes('name=k value="'+K+'"'),'delete form carries the key');
 // ตัวอย่างไว้ถ่ายภาพ: ใส่ข้อความ bug กลับไปเพื่อให้เห็นตัวอย่างการหนีอักขระ
 await fb({go:1,...S[2]},nip());
 if(process.env.STATS_HTML)fs.writeFileSync(process.env.STATS_HTML,await (await call('/stats?k='+K)).text())}
// ---------- 6. เส้นทางเดิม ----------
{ok((await call('/')).status===200&&(await call('/index.html')).headers.get('content-type').startsWith('text/html'),'game page served');ok((await call('/feedback.js')).status===200,'feedback.js bundled');
 ok(await (await call('/img/x.png')).text()==='img','img via binding');ok((await call('/nope')).status===404,'unknown path 404')}
Date.now=realNow;fs.rmSync(out,{recursive:true,force:true});
console.log('pass',pass,'fail',fail);process.exit(fail?1:0)})().catch(e=>{console.log('ERROR',e);process.exit(1)});
