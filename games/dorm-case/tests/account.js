// node tests/account.js  (SHOTS=<โฟลเดอร์> เก็บภาพ)  บัญชีผู้เล่น: /api/acc ของ Worker จริงใน Node กับ account.js store.js ในเบราว์เซอร์
const {execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
class Store{constructor(){this.m=new Map()}async get(k){return this.m.has(k)?structuredClone(this.m.get(k)):undefined}async put(k,v){this.m.set(k,structuredClone(v))}
  async delete(k){return this.m.delete(k)}async deleteAll(){this.m.clear()}async list(o={}){let ks=[...this.m.keys()].filter(k=>!o.prefix||k.startsWith(o.prefix)).sort();if(o.reverse)ks.reverse();return new Map(ks.map(k=>[k,structuredClone(this.m.get(k))]))}}
(async()=>{
const out=fs.mkdtempSync(path.join(os.tmpdir(),'acc-'));execFileSync('python3',[path.join(ROOT,'build_worker.py'),out]);
const mjs=path.join(out,'main','index.mjs');fs.copyFileSync(path.join(out,'main','index.js'),mjs);const W=await import(pathToFileURL(mjs).href);
const DOS=new Map(),dob=n=>{if(!DOS.has(n)){const st=new Store();DOS.set(n,{st,o:new W.Stats({storage:st})})}return DOS.get(n)};
const disk=req=>{const f=path.join(ROOT,new URL(req.url).pathname);return fs.existsSync(f)?new Response(fs.readFileSync(f),{headers:{'content-type':'image/png'}}):new Response('',{status:404})};
const env={STATS_KEY:'k-test',STATS:{idFromName:n=>n,get:n=>({fetch:(u,i)=>dob(n).o.fetch(new Request(u,i))})},IMG:{fetch:disk},BG:{fetch:disk}};
let ipn=0;const api=async(b,ip,raw)=>{const r=await W.default.fetch(new Request('https://x.workers.dev/api/acc',{method:'POST',headers:{'cf-connecting-ip':ip||'198.51.100.'+(++ipn%250)},body:raw!=null?raw:JSON.stringify(b)}),env);return {s:r.status,...await r.json()}};
const K=c=>c.repeat(64),realNow=Date.now;let skew=0;Date.now=()=>realNow()+skew;
// ---------- เซิร์ฟเวอร์ ----------
{let r=await api({a:'reg',n:'มิ้นท์_01',k:K('a')});ok(r.ok&&/^[0-9a-f]{64}$/.test(r.t)&&/^GK-(\w{4}-){2}\w{4}$/.test(r.rc),'register');const t=r.t,rc=r.rc,n='มิ้นท์_01',box=dob('acc|'+n).st;
 const dump=JSON.stringify([...box.m]);ok(!dump.includes(K('a'))&&!dump.includes(t)&&!dump.includes(rc)&&!dump.includes(rc.replace(/-/g,'').slice(2)),'no key, ticket or recovery code stored in clear');
 ok((await api({a:'reg',n,k:K('b')})).why==='taken','name taken');ok((await api({a:'reg',n:' '+n+' ',k:K('b')})).why==='taken','trimmed name taken');
 for(const x of ['ab','a b c','<img>','x'.repeat(21),'a@b.com',5,null,'__proto__!'])ok(!(await api({a:'reg',n:x,k:K('a')})).ok,'bad name '+x);
 ok((await api({a:'reg',n:'nokey',k:'zz'})).ok===false,'bad key');ok((await api(null,null,'{bad')).s===400&&(await api([])).s===400&&(await api({a:'zzz',n})).s===400,'garbage body');
 ok((await api(null,null,' '.repeat(2000001))).s===413,'oversize body');
 const no=await api({a:'login',n:'nobody99',k:K('a')}),wr=await api({a:'login',n,k:K('b')});ok(no.why==='bad'&&wr.why==='bad'&&no.s===wr.s,'unknown name and wrong password look the same');ok(dob('acc|nobody99').st.m.size===0,'no storage for unknown name');
 r=await api({a:'login',n,k:K('a')});ok(r.ok&&r.t!==t,'login');const t2=r.t;
 ok((await api({a:'sync',n,t:'x',put:[],have:{}})).why==='auth'&&(await api({a:'sync',n,have:{},put:[]})).why==='auth','sync needs ticket');ok((await api({a:'sync',n:'nobody99',t,have:{},put:[]})).why==='auth','ticket is per account');
 r=await api({a:'sync',n,t,have:{},put:[{k:'dormcase2',v:'A',r:0},{k:'dormcase2_ends',v:'["best"]',r:0}]});ok(r.ok&&r.ok2.dormcase2===1&&!r.ch.length,'push');
 r=await api({a:'sync',n,t:t2,have:{},put:[]});ok(r.ch.length===2&&r.ch.find(x=>x.k==='dormcase2').v==='A','second device pulls');
 r=await api({a:'sync',n,t:t2,have:{dormcase2:1,dormcase2_ends:1},put:[{k:'dormcase2',v:'B',r:1}]});ok(r.ok2.dormcase2===2&&!r.ch.length,'second device pushes');
 r=await api({a:'sync',n,t,have:{dormcase2:1,dormcase2_ends:1},put:[{k:'dormcase2',v:'C',r:1}]});ok(!r.ok2.dormcase2&&r.ch.length===1&&r.ch[0].v==='B'&&box.m.get('d|dormcase2').v==='B','stale push does not overwrite');
 for(const k of ['evil','dormcase_acc','dormcase_accm','__proto__','dormcaseX'])ok(!(await api({a:'sync',n,t,have:{},put:[{k,v:'x',r:0}]})).ok,'key refused '+k);
 ok(!(await api({a:'sync',n,t,have:{},put:[{k:'dormcase_s3',v:{a:1},r:0}]})).ok,'non-string refused');ok((await api({a:'sync',n,t,have:{},put:[{k:'dormcase_s3',v:'x'.repeat(600001),r:0}]})).why==='full'&&!box.m.has('d|dormcase_s3'),'too big refused, nothing written');
 r=await api({a:'sync',n,t,have:{},put:[{k:'dormcase2',v:null,r:2}]});ok(r.ok2.dormcase2===3,'delete is synced');
 // เดารหัสผ่าน
 let last;for(let i=0;i<12;i++)last=await api({a:'login',n,k:K('c')});ok(last.why==='rate','password guessing is stopped');ok((await api({a:'login',n,k:K('a')})).why==='rate'&&(await api({a:'sync',n,t,have:{},put:[]})).ok,'locked for logins, existing device keeps syncing');
 skew+=16*60e3;const many=await Promise.all(Array.from({length:30},()=>api({a:'login',n,k:K('d')})));ok(many.filter(x=>x.why==='bad').length<=10,'parallel guesses stay under the cap');skew+=16*60e3;
 ok((await api({a:'recover',n,k:K('e'),rc:'GK-2222-2222-2222'})).why==='bad','wrong recovery code');r=await api({a:'recover',n,k:K('e'),rc:rc.toLowerCase()});ok(r.ok&&r.rc!==rc,'recover');ok((await api({a:'sync',n,t,have:{},put:[]})).why==='auth','recover signs out other devices');
 ok((await api({a:'recover',n,k:K('f'),rc})).why==='bad','old recovery code dead');ok((await api({a:'login',n,k:K('e')})).ok&&!(await api({a:'login',n,k:K('a')})).ok,'new password works, old does not');
 ok((await api({a:'del',n,t:r.t,k:K('a')})).why==='bad','delete needs password');ok((await api({a:'del',n,t:r.t,k:K('e')})).ok&&box.m.size===0,'delete wipes everything');
 let c=0;for(let i=0;i<25;i++)if((await api({a:'reg',n:'spam'+i,k:K('a')},'203.0.113.9')).ok)c++;ok(c===20,'sign-ups per IP capped '+c);
 const h=await (await W.default.fetch(new Request('https://x.workers.dev/stats?k=k-test'),env)).text();ok(/บัญชีผู้เล่น<b>20<\/b>/.test(h),'stats show account count');}
// ---------- เบราว์เซอร์ ----------
let down=false;const srv=http.createServer((q,s)=>{const bs=[];q.on('data',d=>bs.push(d));q.on('end',async()=>{try{if(down&&q.url.startsWith('/api'))return q.socket.destroy();const r=await W.default.fetch(new Request('http://127.0.0.1'+q.url,{method:q.method,headers:{'cf-connecting-ip':'10.0.0.'+(++ipn%250)},body:q.method==='POST'?Buffer.concat(bs):undefined}),env);s.writeHead(r.status,Object.fromEntries(r.headers));s.end(Buffer.from(await r.arrayBuffer()))}catch(e){s.writeHead(500);s.end()}})});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U='http://127.0.0.1:'+srv.address().port+'/?fbtest=1&norand=1&nobg=1',b=await chromium.launch(),errs=[];
const dev=async(o={})=>{const c=await b.newContext({viewport:{width:o.w||390,height:780}}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));if(o.blocked)await p.addInitScript(()=>{if(!window.__b){window.__b=1;Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('denied','SecurityError')}})}});await p.addInitScript(()=>{window.__noTut=1});await p.goto(U);await p.waitForTimeout(300);return p};
const shot=async(p,n)=>{if(SHOTS)await p.screenshot({path:path.join(SHOTS,n+'.png')})};
const play=async(p,d,nc)=>p.evaluate(([d,nc])=>{const S=__game.S;S.phase='play';S.day=d;S.clues=Object.keys(CASE.C).slice(0,nc);S.lp=Date.now();localStorage.setItem(CASE.save,JSON.stringify(S))},[d,nc]);
const st=p=>p.evaluate(()=>[__game.S.phase,__game.S.day,__game.S.clues.length]);
const form=async(p,v,n,pw,rc)=>{if(!await p.locator('#accbox').count())await p.click('#acct');await p.click('#accbox [data-acct='+v+']');await p.fill('#acc_n',n);if(rc)await p.fill('#acc_rc',rc);await p.fill('#acc_p',pw);await p.click('#accbox button[type=submit]')};
const settled=async p=>{await p.waitForFunction(()=>!document.querySelector('#accbox'),null,{timeout:8000});await p.waitForTimeout(500);await p.waitForFunction(()=>window.__game&&!document.querySelector('#accbox'))};
const A=await dev();ok(await A.locator('#main button').first().getAttribute('data-a')==='start','start stays the first button');ok(await A.locator('#main [data-acct=open]').count()===1,'login offered on first page');await shot(A,'1_first');
await play(A,4,9);await A.evaluate(()=>localStorage.setItem('dormcase2_ends','["quiet"]'));
await A.click('#acct');await shot(A,'2_reg');await A.fill('#acc_n','Ton.99');await A.fill('#acc_p','123456');await A.click('#accbox button[type=submit]');ok(/เดาง่าย/.test(await A.textContent('.accerr')),'weak password refused');ok(await A.inputValue('#acc_n')==='ton.99','name kept after an error');
await A.fill('#acc_p','moonlight7');await A.click('#accbox button[type=submit]');await A.waitForSelector('.acccode');const RC=await A.textContent('.acccode');await shot(A,'3_code');await A.click('[data-acct=codeok]');await settled(A);
ok((await A.textContent('#acct'))==='บัญชี','header shows account');ok(dob('acc|ton.99').st.m.has('d|dormcase2'),'save is on the account');
await A.reload();await settled(A);ok((await st(A)).join()==='play,4,9'&&await A.locator('[data-a=resume]').count()===1,'reload: progress still there');
const uidA=await A.evaluate(()=>localStorage.getItem('dormcase_uid'));
// เครื่องใหม่ว่าง
const B=await dev();await form(B,'login','ton.99','wrongpass1');await B.waitForFunction(()=>/ไม่ถูกต้อง/.test(document.querySelector('.accerr')?.textContent||''));ok(true,'wrong password message');await form(B,'login','TON.99','moonlight7');await settled(B);
ok((await st(B)).join()==='play,4,9','new device gets the save');ok(await B.evaluate(()=>localStorage.getItem('dormcase_uid'))===uidA,'same player id on both');ok(await B.evaluate(()=>localStorage.getItem('dormcase2_ends'))==='["quiet"]','endings moved');
// B เล่นต่อ A กลับมา
await play(B,5,12);ok((await B.evaluate(()=>ACC.sync({push:1}))).ok,'push');await A.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await A.waitForTimeout(1200);await settled(A);ok((await st(A)).join()==='play,5,12','returning to the first device loads the newer save');
// ชนกัน
await play(A,6,20);await play(B,3,2);await A.evaluate(()=>localStorage.setItem('dormcase2_ends','["quiet","ran"]'));await B.evaluate(()=>localStorage.setItem('dormcase2_ends','["quiet","best"]'));await A.evaluate(()=>ACC.sync({push:1}));B.evaluate(()=>{ACC.sync({})});await B.waitForSelector('[data-acct=pickacc]');
ok(/วันที่ 6/.test(await B.textContent('[data-acct=pickacc]'))&&/วันที่ 3/.test(await B.textContent('[data-acct=picklocal]')),'conflict asks with both saves described');await shot(B,'4_pick');
await B.reload();await B.waitForSelector('[data-acct=pickacc]');ok(true,'closing the question without answering asks again');await B.click('[data-acct=pickacc]');await settled(B);ok((await st(B)).join()==='play,6,20','picked account save');
ok((await B.evaluate(()=>JSON.parse(localStorage.getItem('dormcase2_ends')).sort().join()))==='best,quiet,ran','endings merged');await B.waitForTimeout(300);ok(JSON.parse(dob('acc|ton.99').st.m.get('d|dormcase2_ends').v).length===3,'merged endings pushed');
await play(A,7,21);await play(B,2,3);await A.evaluate(()=>ACC.sync({push:1}));B.evaluate(()=>{ACC.sync({})});await B.click('[data-acct=picklocal]');await settled(B);await B.waitForTimeout(400);ok((await st(B)).join()==='play,2,3'&&JSON.parse(dob('acc|ton.99').st.m.get('d|dormcase2').v).day===2,'picked local save wins on the account too');
// ออฟไลน์
down=true;await play(B,3,4);ok(!(await B.evaluate(()=>ACC.sync({push:1}))).ok&&(await st(B)).join()==='play,3,4','offline: game goes on');await B.click('#acct');await shot(B,'5_offline');await B.click('[data-acct=out]');await B.waitForSelector('#accbox [data-acct=out]');ok(/ไม่ครบ/.test(await B.textContent('.accerr'))&&await B.evaluate(()=>!!localStorage.getItem('dormcase2')),'offline logout refused, nothing lost');await B.click('.accx');
down=false;ok((await B.evaluate(()=>ACC.sync({push:1}))).ok&&JSON.parse(dob('acc|ton.99').st.m.get('d|dormcase2').v).day===3,'back online: pushed');
ok(!/dormcase_acc/.test(await B.evaluate(async()=>{const k=[];for(let i=0;i<localStorage.length;i++)k.push(localStorage.key(i));document.querySelector('[data-a=menu]')?.click();document.querySelector('[data-a=port]')?.click();await new Promise(r=>setTimeout(r,400));const c=document.querySelector('#pcode').value.split('.')[1],u=Uint8Array.from(atob(c.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()})),'exported save code does not carry the login');
// ออกจากระบบ แล้วคนอื่นใช้เครื่องนี้
await B.reload();await settled(B);await B.click('#acct');await shot(B,'6_me');await B.click('[data-acct=out]');await B.waitForFunction(()=>document.querySelector('#acct')?.textContent==='เข้าสู่ระบบ'&&!document.querySelector('#accbox')&&window.__game&&__game.S.phase==='intro',null,{timeout:8000});ok(await B.evaluate(()=>!localStorage.getItem('dormcase2')&&!localStorage.getItem('dormcase2_ends')),'logout clears this device');
await form(B,'reg','noon22','rainyday9');await B.waitForSelector('.acccode');await B.click('[data-acct=codeok]');await settled(B);ok(!dob('acc|noon22').st.m.has('d|dormcase2_ends'),'next person on this device gets nothing of the first');
// กู้บัญชี
const C=await dev();await C.click('#acct');await C.click('#accbox [data-acct=login]');await C.click('[data-acct=forgot]');await C.fill('#acc_n','ton.99');await C.fill('#acc_rc',RC);await C.fill('#acc_p','newmoon88');await C.click('#accbox button[type=submit]');await C.waitForSelector('.acccode');await C.click('[data-acct=codeok]');await settled(C);ok((await st(C)).join()==='play,3,4','recovery code restores the save');
await A.evaluate(()=>ACC.sync({}));ok((await A.textContent('#acct'))==='เข้าสู่ระบบ'&&await A.evaluate(()=>!!localStorage.getItem('dormcase2')),'old device signed out, save stays local');
// เบราว์เซอร์ไม่ให้เก็บ
const D=await dev({blocked:1});ok(await D.evaluate(()=>window.NOSTORE===true)&&await D.locator('.accwarn').count()===1&&!/เซฟให้อัตโนมัติ/.test(await D.textContent('[data-a=start]')),'blocked storage: player is told');await shot(D,'7_blocked');
await form(D,'login','ton.99','newmoon88');await settled(D);ok((await st(D)).join()==='play,3,4','blocked storage: login loads the save without reload');await play(D,4,6);await D.evaluate(()=>ACC.sync({push:1}));await D.reload();await D.waitForTimeout(500);ok((await st(D)).join()==='play,4,6','blocked storage: refresh keeps progress in this tab');
ok(!(await D.evaluate(()=>window.name)).includes('"t\\"'),'ticket not written to window.name');
// จอแคบ
const F=await dev({w:320});for(const v of ['reg','login','forgot']){if(!await F.locator('#accbox').count())await F.click('#acct');if(v==='forgot')await F.click('#accbox [data-acct=login]');await F.click('#accbox [data-acct='+v+']');ok(await F.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.accin').getBoundingClientRect().right<=innerWidth),'320px fits '+v);ok(await F.evaluate(()=>[...document.querySelectorAll('#accbox button')].every(x=>x.getBoundingClientRect().height>=44)),'buttons 44px '+v)}await shot(F,'8_320');
ok(!errs.length,'page errors '+errs.slice(0,3));console.log('account: pass',pass,'fail',fail);await b.close();srv.close();process.exit(fail?1:0)})().catch(e=>{console.log('FAIL crash',e);process.exit(1)});
