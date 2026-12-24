// node tests/alive.js — ฉากมีชีวิต ภาพกลางวัน/กลางคืน โหลดภาพทีละฉาก รูปตัวละครกะพริบตา เสียงทุกตัวเรนเดอร์ได้จริง และคำตอบขึ้นในแท็บที่กดคุย
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
const srv=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(q.url.includes('/bg/')&&srv.block){r.writeHead(500);return r.end()}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
(async()=>{const b=await chromium.launch(),U='http://localhost:'+srv.address().port+'/?nostat=1&noprog=1';
const mk=async o=>{const p=await (await b.newContext({viewport:{width:360,height:740},...o})).newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.message));return p};
const begin=async p=>{await p.click('button.act');await p.waitForTimeout(400);for(let i=0;i<3&&await p.evaluate(()=>/^op\d$/.test(__game.S.node||''));i++)await p.locator('[data-a=pick]').first().click();await p.evaluate(()=>document.querySelector('#tut.one [data-a=tutskip]')?.click());for(let i=0;i<8;i++){const t=await p.$('text=ข้าม');if(!t)break;await t.click().catch(()=>{});await p.waitForTimeout(120)}};
{const p=await mk();await p.goto(U);await p.waitForTimeout(900);
 {const r=await p.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name).filter(x=>/\/bg\//.test(x)));ok(r.filter(x=>!/cover/.test(x)).length<=1&&r.filter(x=>/cover/.test(x)).length<=1,'หน้าแรกโหลดฉากเดียวและแผ่นภาพปกของซีซั่นที่เปิดอยู่แผ่นเดียว '+r)}
 const ids=await p.evaluate(()=>ALIVE.ids),bg=fs.readdirSync(path.join(R,'bg')).map(f=>f.slice(0,-4)).filter(f=>!/_(d|a|d_a)$/.test(f)&&!/^cover\d$/.test(f));
 ok(!bg.filter(x=>!ids.includes(x)).length,'ทุกฉากมีชีวิต ขาด '+bg.filter(x=>!ids.includes(x)));
 const au=await p.evaluate(()=>SFX.scenes);ok(!bg.filter(x=>!au.includes(x)).length,'ทุกฉากมีเสียงพื้น');
 // ฉากซีซั่น 2 (u_*) ที่ภาพยังไม่มา: ยังไม่มีภาพให้ตรวจเอฟเฟกต์ (tests/season2.js ตรวจฉากวาดแทน) ฉากอื่นทุกฉากต้องมีภาพเหมือนเดิม
 // PART=1/3 ตรวจฉากหนึ่งในสามส่วนแล้วหยุด · PART=rest ข้ามฉาก ตรวจเสียงและหน้าจอที่เหลือ · ไม่ตั้ง = ทั้งหมด (รันสี่ส่วนพร้อมกันได้)
 const PT=process.env.PART||'',[pi,pn]=PT.split('/').map(Number),withPic=ids.filter(k=>!/^u_/.test(k)||bg.includes(k)).filter((k,i)=>PT==='rest'?false:pn?i%pn===pi-1:true);
 const res=await p.evaluate(async ids=>{const c=document.createElement('canvas');c.id='cv';c.width=320;c.height=192;const g=c.getContext('2d');g.setTransform(2,0,0,2,0,0);const out={};
  const px=()=>{const d=g.getImageData(0,0,320,192).data;let h=0,l=0;for(let i=0;i<d.length;i+=4){h=(h*31+d[i]*3+d[i+1]*5+d[i+2])|0;l+=d[i]+d[i+1]+d[i+2]}return [h,l/61440/3]};
  for(const k of ids){const im=new Image();im.src='bg/'+k+'.png';await im.decode();const e=[];try{for(let t=0;t<1300;t+=7)for(const n of [true,false])ALIVE.scene(g,k,im,t,n)}catch(x){e.push(x.message)}
   for(const f of [k,k+'_d']){const z=new Image();z.src='bg/'+f+'.png';await z.decode().catch(()=>{})}
   const go=async(n,s)=>{for(let i=0;i<14;i++){drawScene(g,k,34+i,n,s);await new Promise(r=>setTimeout(r,8))}};await go(true,2);const a=px();drawScene(g,k,61,true,2);const a2=px();await go(false,0);const d=px();out[k]={e,move:a[0]!==a2[0],night:a[1],day:d[1]}}return out},withPic);
 for(const k of withPic){ok(!res[k].e.length,k+' วาดพลาด '+res[k].e);ok(res[k].move,k+' ไม่ขยับ');ok(res[k].day>=res[k].night*(/^u_(rare|nook|radio|cerem|burn)$/.test(k)?.8:1)/* ห้องไม่มีหน้าต่าง กลางคืนมีแสงโคมเพิ่ม */,k+' กลางวันมืดกว่ากลางคืน '+res[k].day.toFixed(1)+'/'+res[k].night.toFixed(1))}
 for(const k of ['ext','park','roof','market','lot','tank'].filter(k=>res[k]))ok(res[k].day>res[k].night*1.5,k+' กลางวันต้องสว่างชัด '+res[k].day.toFixed(0)+'/'+res[k].night.toFixed(0));
 if(pn){console.log(bad?`พลาด ${bad} จาก ${n}`:`ผ่านทั้งหมด ${n} ข้อ (ส่วน ${PT} ${withPic.length} ฉาก)`);await b.close();srv.close();process.exit(bad?1:0)}
 // แฟ้มลับ: ฉากครบ ภาพกับฉากสำรองวาดได้ รูปคนมีเปลือกตาในกรอบ และหน้าแรกไม่โหลดภาพของแฟ้ม
 const HS=['ward','desk','med','room7','stair','lobby','park','linen','doc'].map(x=>'h_'+x),HP=['tai','da','phop','piak','nid','chuen'];
 ok(HS.every(k=>bg.includes(k)&&ids.includes(k)&&au.includes(k)),'ฉากแฟ้มลับครบทั้งภาพ ชีวิต และเสียง');
 const sf=await p.evaluate(async([HS,HP])=>{const o={early:performance.getEntriesByType('resource').map(e=>e.name).filter(n=>HP.some(w=>n.endsWith('/img/'+w+'.png'))).length,p:{}};for(const w of HP){const im=new Image();im.src='img/'+w+'.png';await im.decode();o.p[w]=[im.width,im.height,ALIVE.eyes(w)]}return o},[HS,HP]);
 ok(!sf.early,'หน้าแรกไม่โหลดรูปคนของแฟ้มลับ');
 for(const w of HP){const [x,y,E]=sf.p[w];ok(x===96&&y===96&&E&&E.length===8&&[2,5].every(i=>E[i]>0&&E[i]+E[0]<96&&E[i+1]>0&&E[i+1]+E[1]<96),w+' รูป 96x96 และตำแหน่งเปลือกตา')}
 {const q=await mk();await q.goto(U+'&nobg=1');await q.waitForTimeout(500);const r=await q.evaluate(HS=>{const c=document.createElement('canvas');c.width=160;c.height=96;const g=c.getContext('2d');return HS.map(k=>{drawScene(g,k,5,true,2);const d=g.getImageData(0,0,160,96).data,s=new Set();for(let i=0;i<d.length;i+=4)s.add(d[i]<<16|d[i+1]<<8|d[i+2]);return c.toDataURL()+'|'+s.size})},HS);
  ok(new Set(r.map(x=>x.split('|')[0])).size===HS.length&&r.every(x=>+x.split('|')[1]>6),'?nobg=1 ฉากแฟ้มลับมีฉากวาดของตัวเอง');ok(!q.err.length,'error '+q.err);await q.context().close()}
 // เสียง: เรนเดอร์จริงใน OfflineAudioContext ต้องไม่พัง ไม่เงียบ ไม่แตก
 const snd=await p.evaluate(async()=>{const src=await (await fetch('sfx.js')).text(),o={};for(const nm of SFX.names){const ac=new OfflineAudioContext(1,22050*4,22050);const w={AudioContext:function(){return ac},SFX:0};
   const f=new Function('window','localStorage','setInterval',src.replace('try{FX[n](ac.currentTime+.02)}catch(e){}','FX[n](ac.currentTime+.02)'));f(w,{getItem:()=>null,setItem(){}},()=>0);let e='';try{w.SFX.unlock();w.SFX.play(nm)}catch(x){e=x.message}const d=(await ac.startRendering()).getChannelData(0);let m=0;for(const v of d)m=Math.max(m,Math.abs(v));o[nm]=[e,m]}
  for(const sc of SFX.scenes){const ac=new OfflineAudioContext(1,22050*3,22050),w={AudioContext:function(){return ac}};new Function('window','localStorage','setInterval',src)(w,{getItem:()=>null},()=>0);let e='';try{w.SFX.unlock();w.SFX.ambient({on:true,scene:sc,night:true,open:true,heat:40})}catch(x){e=x.message}const d=(await ac.startRendering()).getChannelData(0);let m=0;for(const v of d)m=Math.max(m,Math.abs(v));o['ฉาก '+sc]=[e,m]}return o});
 for(const k in snd){ok(!snd[k][0],'เสียง '+k+': '+snd[k][0]);ok(snd[k][1]>.001,'เสียง '+k+' เงียบ');ok(snd[k][1]<.95,'เสียง '+k+' ดังแตก '+snd[k][1].toFixed(2))}
 if(process.env.V)console.log(Object.entries(snd).map(([k,v])=>k+' '+v[1].toFixed(3)).join(' · '));
 await begin(p);await p.click('nav button[data-tab=people]');
 ok(await p.evaluate(()=>[...document.querySelectorAll('.person .face')].every(f=>{const r=f.getBoundingClientRect(),i=f.querySelector('img').getBoundingClientRect();return Math.abs(r.width-76)<1&&i.width>=71})&&document.querySelectorAll('.face .lids i').length>=2),'รูปตัวละครขนาดถูกและมีเปลือกตา');
 for(const k of ['g','p']){await p.click('nav button[data-tab=people]');await p.evaluate(()=>document.querySelector('.person button:not([disabled])').click());
  await p.evaluate(k=>{(document.querySelector(`[data-a=ans][data-k=${k}]:not([disabled])`)||document.querySelector('[data-a=ans]:not([disabled])')).click()},k);await p.waitForTimeout(80);
  const s=await p.evaluate(()=>({mg:__game.S.phase,t:__game.S.last&&__game.S.last.text,h:document.querySelector('#main').innerText,face:!!document.querySelector('.talk.res .face'),w:document.documentElement.scrollWidth}));
  if(s.mg==='play'){ok(s.h.includes(s.t.replace(/<[^>]+>/g,'').slice(0,18)),'คำตอบขึ้นในแท็บผู้คนทันที');ok(s.face,'หน้าคนตอบอยู่ข้างคำตอบ');ok(s.w<=360,'ไม่ล้นจอ')}}
 ok(await p.evaluate(()=>!!document.querySelector('.stat[data-d]')),'ค่าที่เปลี่ยนมีตัวเลขลอย');ok(!p.err.length,'error '+p.err);await p.context().close()}
{const p=await mk({reducedMotion:'reduce'});await p.goto(U);await p.waitForTimeout(700);const f=()=>p.evaluate(()=>document.getElementById('cv').toDataURL().length+document.getElementById('cv').toDataURL().slice(-200));const a=await f();await p.waitForTimeout(500);ok(a===await f(),'โหมดลดการเคลื่อนไหว: ฉากนิ่ง');ok(await p.evaluate(()=>{const d=document.getElementById('cv').getContext('2d').getImageData(0,0,320,192).data;let l=0;for(let i=0;i<d.length;i+=4)l+=d[i+2];return l/61440>30}),'โหมดลดการเคลื่อนไหว: ฉากขึ้นหลังโหลด');ok(!p.err.length,'error '+p.err);await p.context().close()}
{srv.block=1;const p=await mk();await p.goto(U);await p.waitForTimeout(800);ok(await p.evaluate(()=>{const d=document.getElementById('cv').getContext('2d').getImageData(0,0,320,192).data;const s=new Set();for(let i=0;i<d.length;i+=400)s.add(d[i]+','+d[i+1]);return s.size>5}),'โหลดภาพไม่ได้: ใช้ฉากวาดด้วยโค้ด');await begin(p);ok(!p.err.length,'error '+p.err);await p.context().close()}
console.log(bad?`พลาด ${bad} จาก ${n}`:`ผ่านทั้งหมด ${n} ข้อ`);await b.close();srv.close();process.exit(bad?1:0)})();
