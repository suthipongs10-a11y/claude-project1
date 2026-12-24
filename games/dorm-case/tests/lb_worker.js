// node tests/lb_worker.js  (STATS_HTML=<ไฟล์> เขียนหน้าสถิติที่มีส่วนทำเนียบนักสืบจากข้อมูลตัวอย่างไว้ถ่ายภาพ)
// ตรวจฝั่ง Worker ของทำเนียบนักสืบ: สร้าง Worker ด้วย build_worker.py แล้วโหลด main/index.js ใน Node พร้อม Durable Object ปลอมในหน่วยความจำ (แบบเดียวกับ tests/feedback_worker.js)
// ตารางแต้มใน Worker = window.LBPTS ใน episodes.js = กฎจาก good + ENDS · ชื่อตำแหน่งตรงกับ leaderboard.js · ตรวจชื่อ (กฎเดียวกับฝั่งเกม) คำต้องห้าม ชื่อเล่นทั่วไปผ่าน
// รวมแบบเพิ่มอย่างเดียว · เพดานตอนจบต่อครั้ง/ต่อวัน · จำกัดความถี่ · เปลี่ยนชื่อวันละ 3 · แต้มเท่ากันใครถึงก่อนขึ้นก่อน · ซ่อน ลบ คนแรกที่ได้ตอนจบดีที่สุด · หน้าสถิติ
const {execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm'),{pathToFileURL}=require('url');
const ROOT=path.join(__dirname,'..');let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
class Store{constructor(){this.m=new Map()}
  async get(k){return this.m.has(k)?structuredClone(this.m.get(k)):undefined}
  async put(k,v){this.m.set(k,structuredClone(v))}
  async delete(k){if(Array.isArray(k)){if(k.length>128)throw new Error('delete >128 keys');let n=0;for(const x of k)n+=this.m.delete(x)?1:0;return n}return this.m.delete(k)}
  async list(o={}){let ks=[...this.m.keys()].filter(k=>!o.prefix||k.startsWith(o.prefix)).sort();if(o.reverse)ks.reverse();if(o.limit)ks=ks.slice(0,o.limit);return new Map(ks.map(k=>[k,structuredClone(this.m.get(k))]))}}
(async()=>{
const out=fs.mkdtempSync(path.join(os.tmpdir(),'lbw-'));execFileSync('python3',[path.join(ROOT,'build_worker.py'),out]);
const src=fs.readFileSync(path.join(out,'main','index.js'),'utf8');
const mjs=path.join(out,'main','index.mjs');fs.writeFileSync(mjs,src+'\nexport {lbWhy as __lbWhy};\n');
const W=await import(pathToFileURL(mjs).href);
const st=new Store(),DO=new W.Stats({storage:st});
const env={STATS_KEY:'key-test-123',STATS:{idFromName:n=>n,get:()=>({fetch:(u,i)=>DO.fetch(new Request(u,i))})},IMG:{fetch:()=>new Response('img')},BG:{fetch:()=>new Response('bg')}};
let NOW=Date.parse('2026-12-20T03:00:00Z');const realNow=Date.now;Date.now=()=>NOW;
const call=(p,o={})=>W.default.fetch(new Request('https://dorm-case.test.workers.dev'+p,o),env);
let ipn=0;const nip=()=>'198.51.100.'+(++ipn%250);
const lb=async(b,ip,raw)=>{const r=await call('/api/lb',{method:'POST',headers:{'content-type':'application/json','cf-connecting-ip':ip||nip()},body:raw!=null?raw:JSON.stringify(b)});let j=null;try{j=await r.json()}catch(e){}return {s:r.status,j}};
const get=async u=>{const r=await call('/api/lb'+(u?'?u='+encodeURIComponent(u):''));return {s:r.status,j:await r.json()}};
const K='key-test-123',form=(p,o)=>call(p,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(o).toString()});
const clearLb=()=>{for(const k of [...st.m.keys()])if(/^(lb|lbf|l)\|/.test(k)||k.startsWith('c|'))st.m.delete(k);DO.lbc=null};
const tick=(ms=60e3)=>{NOW+=ms};

// ---------- 1. ตารางแต้มเดียวกันทุกฝั่ง ----------
// มีตอนที่พักไว้ (release.json) = เทียบกับต้นฉบับที่ตัดแล้วใน <out>/src
const SRC=fs.existsSync(path.join(out,'src'))?path.join(out,'src'):ROOT,EPS=fs.readFileSync(path.join(SRC,'episodes.js'),'utf8');
const EPMAN=JSON.parse(EPS.match(/window\.EPMAN=(\{.*?\});\n/)[1]),CLIENT=JSON.parse(EPS.match(/window\.LBPTS=(\{.*?\});\n/)[1]);
const WP=JSON.parse(src.match(/const LBP=(\{.*?\}),LBT=/)[1]),WT=JSON.parse(src.match(/,LBT=(\[.*?\]);/)[1]);
const RULES={};for(const id of Object.keys(EPMAN)){const n=+id.slice(1);if(!(n>=1))continue;const e=EPMAN[id];RULES[id]={};for(const k of Object.keys(e.ENDS))RULES[id][k]=k==='best'?50:e.good.includes(k)?25:10}
ok(JSON.stringify(WP)===JSON.stringify(CLIENT),'worker table equals window.LBPTS in episodes.js');
ok(JSON.stringify(CLIENT)===JSON.stringify(RULES),'LBPTS equals the rules applied to EPMAN good + ENDS');
// ตอนหลักเท่านั้น: s1–s10 ครบ และตอนของซีซั่น 2 ที่มีไฟล์แล้ว (s11–s16) และซีซั่นถัดไปเท่าที่ปล่อย ไม่มีตอนพิเศษ
const S2=Array.from({length:60},(_,i)=>i+11).filter(n=>fs.existsSync(path.join(SRC,'case'+n+'.js'))).map(n=>'s'+n),MAIN=['s1','s2','s3','s4','s5','s6','s7','s8','s9','s10',...S2];
ok(Object.keys(CLIENT).join()===MAIN.join(),'main episodes only');
ok(Object.values(CLIENT).every(P=>Object.values(P).filter(v=>v===50).length===1&&P.best===50),'exactly one 50 per episode and it is best');
const lbsrc=fs.readFileSync(path.join(ROOT,'leaderboard.js'),'utf8'),CT=JSON.parse(lbsrc.match(/var TITLES=(\[.*?\]);/)[1]);
ok(JSON.stringify(WT)===JSON.stringify(CT)&&CT.map(x=>x[0]).join()==='0,40,120,250,450,700'&&CT[5][1]==='ตำนานหอจันทร์แรม'&&CT[0][1]==='ผู้ดูแลหอมือใหม่','titles identical in worker and leaderboard.js');
ok(!/LBBLOCK|เหี้ย|บาคาร่า/.test(lbsrc)&&!/LBBLOCK|เหี้ย|บาคาร่า/.test(EPS),'blocked words are not in the client bundle');
const MAX=Object.values(CLIENT).reduce((a,P)=>a+Object.values(P).reduce((x,y)=>x+y,0),0);ok(MAX>=700,'top title reachable (max '+MAX+')');
// ฝั่งเกมคิดแต้มเหมือนกัน: โหลด leaderboard.js ใน vm แล้วเทียบ mine() กับ lbScore ของ Worker
const ls={};const ctx={window:{location:{protocol:'https:',hostname:'x.workers.dev',search:''},EPMAN,LBPTS:CLIENT},document:{addEventListener(){}},navigator:{},localStorage:{getItem:k=>k in ls?ls[k]:null,setItem:(k,v)=>{ls[k]=String(v)},removeItem:k=>{delete ls[k]}}};
ctx.window.localStorage=ctx.localStorage;vm.createContext(ctx);vm.runInContext(lbsrc,ctx);const CL=ctx.window.RANK;

// ---------- 2. ลงชื่อ: แต้มคิดใหม่ที่ Worker ตอนจบที่ไม่รู้จักถูกทิ้ง ----------
const U1='uidplayer001';
{let r=await lb({v:1,u:U1,n:'นักสืบหอ',e:{s1:['best','reach']}});ok(r.s===404&&r.j.why==='gone'&&!st.m.has('lb|'+U1),'update without sign for an unknown uid is refused (gone), nothing stored');
 r=await lb({v:1,u:U1,n:'  นักสืบ   หอ ',s:9999,e:{s1:['best','reach','reach','nope'],s2:['quiet'],s99:['best'],__proto__:{s3:['best']},s4:'best',s5:[{}],s10:['best','goat']},sign:1});
 ok(r.s===200&&r.j.ok,'sign accepted '+JSON.stringify(r).slice(0,200));const v=st.m.get('lb|'+U1);
 ok(v&&v.n==='นักสืบ หอ'&&v.s===50+10+25+50+10&&JSON.stringify(v.e)==='{"s1":["best","reach"],"s2":["quiet"],"s10":["best","goat"]}','score recomputed, name trimmed and spaces collapsed, unknown episodes/ids dropped '+JSON.stringify(v));
 ok(v.h===0&&v.c===NOW&&v.t===NOW&&/^[0-9a-f]{4}$/.test(v.g)&&v.bt.s1===NOW&&v.bt.s10===NOW&&!v.bt.s2,'stored n,s,e,t,c,h,g,bt '+JSON.stringify(v));
 ok(r.j.me&&r.j.me.rank===1&&r.j.me.s===145&&r.j.me.ti==='นักสืบประจำซอย'&&r.j.me.k===5&&r.j.me.b===2&&r.j.me.h===0,'own line in reply '+JSON.stringify(r.j.me));
 ok(r.j.top.length===1&&r.j.top[0].me===1&&r.j.top[0].n==='นักสืบ หอ'&&r.j.top[0].g===''&&!('u' in r.j.top[0]),'top has own row flagged, no uid, no tag for a unique name');
 ok(JSON.stringify(st.m.get('lbf|s1'))===JSON.stringify({u:U1,n:'นักสืบ หอ',t:NOW})&&st.m.has('lbf|s10')&&!st.m.has('lbf|s2'),'first to best recorded for s1 and s10');
 ok(r.j.first.length===MAIN.length&&r.j.first[0].ep==='s1'&&r.j.first[0].n==='นักสืบ หอ'&&!r.j.first[1].n,'first list one row per episode');
 // ฝั่งเกมคิดแต้มเท่ากัน
 ls.dormcase2_ends=JSON.stringify(['best','reach','reach','nope']);ls.dormcase_s2_ends=JSON.stringify(['quiet']);ls.dormcase_s10_ends=JSON.stringify(['best','goat']);ls.dormcase_s4_ends='"best"';
 const m=CL.mine();ok(m.s===145&&m.k===5&&m.b===2&&JSON.stringify(m.e)===JSON.stringify(v.e),'client mine() equals server score '+JSON.stringify(m));
 ok(CL.titleOf(145).t==='นักสืบประจำซอย'&&CL.titleOf(145).need===105&&CL.titleOf(145).nx==='มือปราบจันทร์แรม'&&CL.titleOf(0).t==='ผู้ดูแลหอมือใหม่'&&CL.titleOf(39).need===1&&CL.titleOf(700).nx==='','client titles and points needed');
 const g=await get('');ok(g.s===200&&g.j.ok&&g.j.me===null&&g.j.top.length===1&&g.j.top[0].me===0,'GET without uid: no own line');
 const g2=await get(U1);ok(g2.j.me&&g2.j.me.rank===1&&g2.j.top[0].me===1,'GET with uid: own line')}

// ---------- 3. ตรวจค่าและกฎชื่อ ----------
{const bad=async(b,why,m,raw)=>{const r=await lb(b,null,raw);ok(r.j&&r.j.ok===false&&r.j.why===why&&r.s>=400,m+' -> '+JSON.stringify(r).slice(0,160))};
 await bad(null,'bad','broken JSON','{"v":1,');await bad(null,'bad','array body','[1]');await bad({v:1,u:'short',n:'ต้น',sign:1},'bad','short uid');await bad({u:'uidnover01',n:'ต้น',sign:1},'bad','missing v');
 let r=await lb(null,null,JSON.stringify({v:1,u:'uidbig0001',n:'ต้น',sign:1,e:{s1:['x'.repeat(4100)]}}));ok(r.s===413&&r.j.why==='big','body over 4KB 413');
 r=await call('/api/lb',{method:'PUT',body:'{}'});ok(r.status===405,'PUT is 405');
 const CASES=[['ก','len'],['a','len'],['   ก   ','len'],['ก'.repeat(21),'len'],['abcdefghijklmnopqrst','' ],['ต้น<b>','chars'],['ต้น!','chars'],['Ploy😀','chars'],['ต้น/แพร','chars'],
   ['0812345678','phone'],['ต้น 081 234 56','phone'],['๐๘๑๒๓๔๕๖','phone'],['Bank 99','' ],['ต้น12345','' ],['a@b.co','email'],['ploy@gmail.com','email'],['@ploy','at'],['ต้น@หอ','at'],
   ['www.abc','url'],['ploy.com','url'],['http:x','url'],['bit.ly','url'],['shop.co.th','url'],['Dr.Tom','' ],['Mr.Me','' ],['P.Ploy','' ]];
 for(const [n,w] of CASES){const sv=W.__lbWhy(n.replace(/\s+/g,' ').trim()),cv=CL.nameWhy(n);ok(sv===w&&cv===w,'name rule '+JSON.stringify(n)+' server '+sv+' client '+cv+' want '+w)}
 r=await lb({v:1,u:'uidname001',n:'0812345678',e:{},sign:1});ok(r.s===400&&r.j.why==='phone'&&!st.m.has('lb|uidname001'),'phone name refused, not stored');
 r=await lb({v:1,u:'uidname002',n:'ต้น\u200bแพร',e:{},sign:1});ok(r.j.ok&&st.m.get('lb|uidname002').n==='ต้นแพร','zero-width removed');
 r=await lb({v:1,u:'uidname003',n:'\u202Eต้น',e:{},sign:1});ok(r.j.ok&&st.m.get('lb|uidname003').n==='ต้น','bidi control removed')}

// ---------- 4. คำต้องห้าม (หยาบ สถาบัน การเมือง พนัน ยา ทางเพศ โฆษณาไลน์) และชื่อเล่นทั่วไปที่ต้องผ่าน ----------
{const BAD=['ค ว ย','ควยยย','f.u.c.k','FUUUCK','5hit','sh1t','เหี้ยยย','เ-ห-ี้-ย','ไอ้สัตว์','มึงอะ','ระยำ','b1tch','Kuy','xxx ploy',
   'ในหลวง','ร.10','ร.๑๐','ร 9','112','ม.112','เจ้าฟ้า','ราชวงศ์','กษัตริย์','พระราชา','ล้มเจ้า','ทรงพระเจริญ','Rama10','Monarchy',
   'เพื่อไทย','ก้าวไกล','พรรคประชาชน','ภูมิใจไทย','ลุงตู่','ทักษิณ','Thaksin','Pr4yut','พิธา','สลิ่ม','ควายแดง','สามกีบ','ด้อมส้ม','เสื้อแดง',
   'บาคาร่า','สล็อต','สล็อตเว็บตรง','PG Slot','s1ot','ufa168','UFABET','ufa','แทงบอล','เว็บพนัน','คาสิโน','sbobet',
   'ยาบ้า','ขายไอซ์','ไอซ์ขาย','กัญชาขาย','ขายกัญชา','ไซด์ไลน์','รับงาน','sideline','onlyfans',
   'แอดไลน์','ไอดีไลน์','add line','addl1ne','Line ID','id line','ทักไลน์'];
 for(const n of BAD){const w=W.__lbWhy(n.replace(/\s+/g,' ').trim());ok(w==='rude','blocked '+JSON.stringify(n)+' -> '+w);ok(CL.nameWhy(n)!=='rude','client never knows the list '+n)}
 const GOOD=['ต้น','แพร','มด','เก่ง','นักสืบหอ','Detective_Ploy','Bank','Kingkong','King','Queen B','Prince','เจ้าหญิงน้อย','ไอซ์','Ice','Nadine','Charlie','Mufasa','Betty','Albert','Cassie','Bass',
   'Methee','Fukuda','ร้านกาแฟ','ไอ้แมว','ส้มโอ','ป้อม','ตู่ตู่','นายกล้า','ทรงผมสวย','ฟ้าใส','พลอย','หมูเด้ง','เจ้านาย','Game','Momo','ป้าหอพัก','สนตะวัน','ลุงพล','Royal','ประชา','พรรคพวกหอ','Pita','แบงค์ 99','ซอยสาม','นัท_01','ploy.th'];
 for(const n of GOOD){const w=W.__lbWhy(n);ok(w==='','normal nickname passes '+JSON.stringify(n)+' -> '+w)}
 const r=await lb({v:1,u:'uidrude001',n:'บา-คา-ร่า',e:{},sign:1});ok(r.s===400&&r.j.why==='rude'&&!st.m.has('lb|uidrude001'),'rude name refused with neutral code rude');
 ok(!JSON.stringify(r.j).includes('บาคาร่า'),'reply does not say which word matched')}

// ---------- 5. เพิ่มอย่างเดียว ไม่ลบ · เวลาแต้มขึ้น ----------
{const t0=st.m.get('lb|'+U1).t;tick();let r=await lb({v:1,u:U1,n:'นักสืบ หอ',e:{}});
 ok(r.j.ok&&st.m.get('lb|'+U1).s===145&&st.m.get('lb|'+U1).t===t0,'empty update removes nothing, t unchanged');
 tick();r=await lb({v:1,u:U1,n:'ชื่ออื่นจากเครื่องเก่า',e:{s1:['best']}});const v=st.m.get('lb|'+U1);ok(r.j.ok&&v.n==='นักสืบ หอ'&&v.e.s1.join()==='best,reach'&&v.t===t0,'auto update cannot change the name, keeps reach');
 tick();r=await lb({v:1,u:U1,n:'นักสืบ หอ',e:{s3:['best','quiet']}});const v2=st.m.get('lb|'+U1);ok(v2.s===145+75&&v2.t===NOW&&v2.e.s1.length===2&&v2.bt.s3===NOW,'new endings add, t moves when score rises '+v2.s)}

// ---------- 6. เพดาน 25 ต่อครั้ง 60 ต่อวัน ----------
const ALL=Object.fromEntries(Object.keys(CLIENT).map(ep=>[ep,Object.keys(CLIENT[ep])]));const NALL=Object.values(ALL).reduce((a,x)=>a+x.length,0);
{const U='uidcapper01';let r=await lb({v:1,u:U,n:'คนเก็บครบ',e:ALL,sign:1});ok(r.j.ok&&r.j.added===25&&r.j.capped===1,'first update takes 25 of '+NALL+' '+JSON.stringify({a:r.j.added,c:r.j.capped}));
 const day='2026-12-20';ok(st.m.get('c|'+day+'|lb|capped')===1,'capped counter c|<day>|lb|capped');
 r=await lb({v:1,u:U,n:'คนเก็บครบ',e:ALL});ok(r.j.added===25,'second 25');r=await lb({v:1,u:U,n:'คนเก็บครบ',e:ALL});ok(r.j.added===10&&r.j.capped===1,'then 10 to reach 60 a day');
 r=await lb({v:1,u:U,n:'คนเก็บครบ',e:ALL});ok(r.j.added===0&&r.j.capped===1&&st.m.get('c|'+day+'|lb|capped')===4,'nothing more today');
 const v=st.m.get('lb|'+U),cnt=Object.values(v.e).reduce((a,x)=>a+x.length,0);ok(cnt===60,'60 endings stored ('+cnt+')');
 NOW=Date.parse('2026-12-20T17:30:00Z');r=await lb({v:1,u:U,n:'คนเก็บครบ',e:ALL});ok(r.j.added===25,'next Thai day 25 more');
 r=await lb({v:1,u:U,n:'คนเก็บครบ',e:ALL});r=await lb({v:1,u:U,n:'คนเก็บครบ',e:ALL});const v3=st.m.get('lb|'+U);
 ok(Object.values(v3.e).reduce((a,x)=>a+x.length,0)===Math.min(NALL,120)&&!r.j.capped===(NALL<=120),'second day reaches '+Math.min(NALL,120));
 // เพดาน 60 ต่อวัน: เดินวันจนครบ และต้องครบในจำนวนวันที่น้อยที่สุดพอดี
 let days=2;for(let k=0;k<6&&r.j.capped;k++){days++;NOW=Date.parse('2026-12-21T17:30:00Z')+k*864e5;r=await lb({v:1,u:U,n:'คนเก็บครบ',e:ALL});for(let i=0;i<2&&r.j.capped;i++)r=await lb({v:1,u:U,n:'คนเก็บครบ',e:ALL})}
 ok(days===Math.max(2,Math.ceil(NALL/60)),'days to finish '+days);const v4=st.m.get('lb|'+U);
 ok(Object.values(v4.e).reduce((a,x)=>a+x.length,0)===NALL&&v4.s===MAX&&r.j.me.ti==='ตำนานหอจันทร์แรม'&&!r.j.capped,'last day all '+NALL+' endings, score '+v4.s+' = max, top title')}

// ---------- 7. จำกัดความถี่ 20 ต่อชั่วโมง ต่อเครื่องและต่อไอพี ----------
{const U='uidrate0001';let r=await lb({v:1,u:U,n:'ถี่',e:{},sign:1});let n=1;for(let i=0;i<25;i++){tick(30e3);r=await lb({v:1,u:U,n:'ถี่',e:{}});if(r.j.ok)n++}
 ok(n===20&&r.s===429&&r.j.why==='rate','20 updates per hour per device, got '+n);
 tick(61*60e3);r=await lb({v:1,u:U,n:'ถี่',e:{}});ok(r.j.ok,'after an hour ok again');
 const ip='192.0.2.77';let m=0;for(let i=0;i<22;i++){tick(10e3);r=await lb({v:1,u:'uidipuser'+String(i).padStart(3,'0'),n:'ไอพีเดียว',e:{},sign:1},ip);if(r.j.ok)m++}
 ok(m===20&&r.j.why==='rate','20 per hour per ip, got '+m);
 ok(!JSON.stringify([...st.m]).includes('192.0.2.77'),'raw ip not stored');ok([...st.m.keys()].some(k=>/^l\|\d{4}-\d\d-\d\d\|li\|[0-9a-f]{20}$/.test(k)),'ip kept as hash key')}

// ---------- 8. เปลี่ยนชื่อวันละ 3 ครั้ง ----------
{const U='uidrename01';let r=await lb({v:1,u:U,n:'ชื่อแรก',e:{},sign:1});const res=[];
 for(const n of ['ชื่อสอง','ชื่อสอง','ชื่อสาม','ชื่อสี่','ชื่อห้า']){tick();r=await lb({v:1,u:U,n,e:{},sign:1});res.push(r.j.ok?'ok':r.j.why)}
 ok(res.join()==='ok,ok,ok,ok,rename','same name is not a change, 3 renames a day then rename '+res.join());ok(st.m.get('lb|'+U).n==='ชื่อสี่','name after limit unchanged');
 r=await lb({v:1,u:U,n:'ชื่อ@ผิด',e:{},sign:1});ok(r.j.why==='at','rename still checked by name rules')}

// ---------- 9. แต้มเท่ากัน: ใครถึงแต้มนั้นก่อนขึ้นก่อน ----------
clearLb();
{tick();await lb({v:1,u:'uidtieaaaa1',n:'มาก่อน',e:{s1:['reach']},sign:1});tick();await lb({v:1,u:'uidtiebbbb1',n:'ถึงก่อน',e:{s1:['best']},sign:1});
 tick();await lb({v:1,u:'uidtieaaaa1',n:'มาก่อน',e:{s1:['best']}});// มาก่อนได้ 60 แล้ว
 tick();await lb({v:1,u:'uidtiebbbb1',n:'ถึงก่อน',e:{s1:['ran']}});// 60 เหมือนกันแต่ถึงทีหลัง
 let g=await get('uidtiebbbb1');ok(g.j.top.map(x=>x.n).join()==='มาก่อน,ถึงก่อน'&&g.j.me.rank===2,'tie: earlier to reach 60 ranks first '+g.j.top.map(x=>x.n+':'+x.s).join());
 tick();await lb({v:1,u:'uidtiecccc1',n:'ทีหลัง',e:{s1:['best','reach']},sign:1});g=await get('uidtiecccc1');ok(g.j.top.map(x=>x.n).join()==='มาก่อน,ถึงก่อน,ทีหลัง','new entry with the same score ranks after')}

// ---------- 10. ชื่อซ้ำมีแท็ก · ซ่อน · คนแรกที่ได้ตอนจบดีที่สุดส่งต่อ · ลบ ----------
{tick();await lb({v:1,u:'uiddupname1',n:'Ploy',e:{s2:['reach']},sign:1});tick();await lb({v:1,u:'uiddupname2',n:'ploy',e:{s2:['led']},sign:1});
 let g=await get('');const ps=g.j.top.filter(x=>x.n.toLowerCase()==='ploy');ok(ps.length===2&&ps.every(x=>/^[0-9a-f]{4}$/.test(x.g))&&ps[0].g!==ps[1].g&&g.j.top.filter(x=>x.n.toLowerCase()!=='ploy').every(x=>x.g===''),'duplicate names (any case) get #tag, unique names none');
 ok(g.j.first[0].n==='ถึงก่อน','first best s1 = ถึงก่อน');
 let r=await form('/stats/lb-hide',{k:'wrong',id:'uidtiebbbb1',v:'1'});ok(r.status===404&&!st.m.get('lb|uidtiebbbb1').h,'hide with wrong key 404');
 r=await form('/stats/lb-hide',{k:K,id:'uidtiebbbb1',v:'1'});ok(r.status===303&&r.headers.get('location')==='/stats?k='+K+'#lb'&&st.m.get('lb|uidtiebbbb1').h===1,'hide stored, redirect to #lb');
 g=await get('uidtiebbbb1');ok(!g.j.top.some(x=>x.n==='ถึงก่อน')&&g.j.total===4,'hidden excluded from top and total');ok(g.j.me&&g.j.me.h===1&&g.j.me.rank===0&&g.j.me.s===60,'hidden player still sees own score with h');
 ok(g.j.first[0].n==='มาก่อน'&&st.m.get('lbf|s1').u==='uidtieaaaa1','first best passes to the next entry by time seen');
 g=await get('');ok(!JSON.stringify(g.j).includes('ถึงก่อน'),'hidden name in no public view');
 // อัปเดตของคนที่ถูกซ่อนยังรับ แต่ไม่ขึ้น
 tick();r=await lb({v:1,u:'uidtiebbbb1',n:'ถึงก่อน',e:{s2:['best']}});ok(r.j.ok&&r.j.me.h===1&&!st.m.get('lbf|s2'),'hidden entry updates but does not take first best');
 r=await form('/stats/lb-hide',{k:K,id:'uidtiebbbb1',v:'0'});g=await get('');ok(st.m.get('lb|uidtiebbbb1').h===0&&g.j.first[0].n==='ถึงก่อน'&&g.j.first[1].n==='ถึงก่อน','unhide restores rank and first best (s1 and s2)');
 // ลบ
 r=await form('/stats/lb-del',{k:K,id:'uidtiebbbb1'});ok(r.status===303&&!st.m.has('lb|uidtiebbbb1'),'delete removes the entry');
 g=await get('');ok(g.j.first[0].n==='มาก่อน'&&!g.j.first[1].n&&!st.m.has('lbf|s2'),'after delete: s1 passes on, s2 has nobody');
 r=await lb({v:1,u:'uidtiebbbb1',n:'ถึงก่อน',e:{s1:['best']}});ok(r.s===404&&r.j.why==='gone'&&!st.m.has('lb|uidtiebbbb1'),'auto update after delete is gone, not recreated');
 r=await form('/stats/lb-del',{k:K,id:'c|all|x'});ok(r.status===303,'delete of a non-uid is a no-op');
 // เปลี่ยนชื่อ: ชื่อในคนแรกตามด้วย
 tick();r=await lb({v:1,u:'uidtieaaaa1',n:'มาก่อนใหม่',e:{},sign:1});g=await get('');ok(r.j.ok&&g.j.first[0].n==='มาก่อนใหม่'&&st.m.get('lbf|s1').n==='มาก่อนใหม่','rename updates first-best name')}

// ---------- 11. หน้าสถิติ ----------
{ok((await call('/stats')).status===404,'/stats without key 404');ok((await call('/stats?k=nope')).status===404,'/stats wrong key 404');ok((await call('/stats/lb-del?k='+K)).status===405,'GET lb-del 405');
 for(const d of ['view','view','sign','rename']){const r=await call('/api/hit',{method:'POST',body:JSON.stringify({u:'hitlbuser1',e:'lb',d})});ok(r.status===200,'hit lb:'+d)}
 ok((await call('/api/hit',{method:'POST',body:JSON.stringify({u:'hitlbuser1',e:'fb',d:'stuck'})})).status===200,'old fb hit still accepted');
 // ชื่อที่หลุดกฎเข้ามาในที่เก็บ (เช่นข้อมูลเก่า) ยังต้องหนีอักขระ
 st.m.set('lb|uidxss00001',{n:'<script>alert(1)</script>"\'&',s:5,e:{},t:NOW,c:NOW,h:0,g:'abcd',bt:{}});DO.lbc=null;
 await call('/api/fb',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({u:'fbuser0001',t:'like',x:'ชอบมาก'})});
 const h=await (await call('/stats?k='+K)).text();ok(h.includes('<section class=pane id=lb><h2>ทำเนียบนักสืบ</h2>'),'stats page has the leaderboard section');
 ok(h.includes('<a href="#lb">ทำเนียบ</a>'),'leaderboard tab');
 ok(!h.includes('<script>alert')&&h.includes('&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;&amp;'),'names escaped');
 ok(/<div>ลงชื่อแล้ว \(เครื่อง\)<b>\d+<\/b><\/div><div>ซ่อนอยู่<b>0<\/b><\/div><div>เปิดดูทำเนียบ<b>2<\/b><\/div><div>เปลี่ยนชื่อ<b>1<\/b><\/div>/.test(h)&&h.includes('กดลงชื่อ 1 ครั้ง'),'count tiles');
 ok(h.includes('action="/stats/lb-hide"')&&h.includes('action="/stats/lb-del" onsubmit="return confirm(')&&h.includes('name=id value="uidtieaaaa1"'),'per-row hide and delete forms with uid');
 ok(h.includes('<div>ข้อความยังไม่อ่าน<b>1</b></div>')&&h.includes('<h2 id=grp>กลุ่มคนเล่น</h2>')&&h.includes('<h2>เลี้ยงกาแฟ</h2>')&&h.includes('<h2>รายวัน (เวลาไทย)</h2>'),'existing sections intact');
 st.m.delete('lb|uidxss00001');DO.lbc=null;
 // ตัวอย่างไว้ถ่ายภาพ
 if(process.env.STATS_HTML){const names=['ต้นซอยสาม','แพรว','นักสืบหอ','Detective_Ploy','มดแดง','เก่งกาจ','Bank','ป้าหอพัก'];
   for(let i=0;i<names.length;i++){tick();const e={};Object.keys(ALL).slice(0,8-i).forEach((ep,j)=>{e[ep]=ALL[ep].slice(0,(j+i)%4+1)});await lb({v:1,u:'uidsample'+String(i).padStart(3,'0'),n:names[i],e,sign:1})}
   await form('/stats/lb-hide',{k:K,id:'uidsample006',v:'1'});fs.writeFileSync(process.env.STATS_HTML,await (await call('/stats?k='+K)).text())}}
// ---------- 12. เส้นทางเดิม ----------
{ok((await call('/')).status===200,'game page served');ok((await call('/leaderboard.js')).status===200,'leaderboard.js bundled');ok((await call('/nope')).status===404,'unknown path 404')}
Date.now=realNow;fs.rmSync(out,{recursive:true,force:true});
console.log('pass',pass,'fail',fail);process.exit(fail?1:0)})().catch(e=>{console.log('ERROR',e);process.exit(1)});
