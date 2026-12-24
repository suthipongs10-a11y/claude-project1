// node tests/sf2.js [a|b|c|d]  แฟ้มลับที่ 2: เนื้อหา เส้นทางทุกตอนจบผ่านปุ่มจริง เล่นสุ่ม และนาฬิกาเดินจริง (SHOTS=<โฟลเดอร์> เก็บภาพ)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),vm=require('vm');
const R=path.join(__dirname,'..'),MT={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'},ONLY=process.argv[2],SHOTS=process.env.SHOTS;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};const arr=x=>[].concat(x||[]);
const ctx={window:{},localStorage:{getItem(){return null},setItem(){}}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(R,'sf2.js'),'utf8'),ctx);const F=ctx.window.SFILES.f2;

if(!ONLY||ONLY==='a'){// ---------- เนื้อหา ----------
 const got=new Set(),used=new Set(),flags=new Set(),reach=new Set(F.events.map(e=>e.node));
 const fx=(f,w)=>{if(!f)return;arr(f.clue).forEach(c=>{ok(F.C[c],w+' หลักฐาน '+c);got.add(c)});arr(f.flag).forEach(k=>flags.add(k));if(f.go)reach.add(f.go);if(f.end)ok(F.ENDS[f.end],w+' ตอนจบ '+f.end)};
 const need=(x,w)=>[...arr(x.need),...arr(x.any)].forEach(c=>{ok(F.C[c],w+' ต้องใช้ '+c);used.add(c)});
 for(const p in F.P){const P=F.P[p];(P.topics||[]).forEach(t=>{need(t,p+t.id);fx(t.fx,p+'.'+t.id);ok(t.min>=0&&t.q&&t.a,p+'.'+t.id)});Object.keys(P.show||{}).forEach(c=>{ok(F.C[c],p+' ยื่น '+c);fx(P.show[c].fx,p+'#'+c)});ok(P.showNo||!P.show,p+' showNo');if(P.img)ok(fs.existsSync(path.join(R,'img',P.img+'.png')),'ภาพ '+P.img)}
 F.places.forEach(p=>p.steps.forEach((s,i)=>{need(s,p.id+i);fx(s.fx,p.id+i)}));
 const go=(c,w)=>{if(typeof c.go==='function'){const m=String(c.go).match(/'([A-Za-z0-9]+)'/g).map(x=>x.slice(1,-1)).filter(x=>F.N[x]);ok(m.length===2,w+' go');m.forEach(x=>reach.add(x))}else if(c.go){ok(F.N[c.go],w+' go '+c.go);reach.add(c.go)}if(c.end)ok(F.ENDS[c.end],w+' end')};
 fx(F.board.fx,'กระดาน');
 for(const k in F.N){const N=F.N[k];(N.choices||[]).forEach((c,i)=>{fx(c.fx,k+i);go(c,k+i)});if(N.sec)ok(N.choices[N.to||0],k+' ตัวเลือกหมดเวลา');if(N.mg)['win','fail','skip'].forEach(r=>{ok(N.mg[r],k+' '+r);fx(N.mg[r].fx,k+r);go(N.mg[r],k+r)});ok(N.title&&(N.mg||N.text),k)}
 Object.keys(F.N).forEach(k=>ok(reach.has(k)||k==='gate',k+' ไม่มีทางไปถึง'));Object.keys(F.C).forEach(c=>ok(got.has(c),'เก็บไม่ได้ '+c));
 F.board.rows.forEach(r=>{ok(F.P[r.who]&&F.board.cols.some(c=>c.id===r.ans),'กระดาน '+r.who);r.proof.forEach(c=>ok(got.has(c),'กระดาน '+c))});
 F.concl.slots.forEach(s=>{ok(s.opts.some(o=>o.v===s.ans),s.id);s.opts.forEach(o=>arr(o.from).forEach(c=>ok(got.has(c),s.id+' '+c)))});
 const src=fs.readFileSync(path.join(R,'sf2.js'),'utf8');ok(!/\p{Extended_Pictographic}/u.test(src),'ไม่มีอีโมจิ');
 [...src.matchAll(/f\(S,'(\w+)'\)/g)].forEach(m=>ok(flags.has(m[1]),'ธงที่ไม่มีใครตั้ง '+m[1]));ok(Object.keys(F.ENDS).every(k=>F.hints[k]&&/^[a-z0-9]{1,16}$/.test(k)),'รหัสตอนจบและคำใบ้');
 for(const k in F.N)ok(fs.existsSync(path.join(R,'bg',F.N[k].scene+'.png')),'ฉาก '+F.N[k].scene)}

const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html');fs.readFile(path.join(R,u),(e,b)=>{r.writeHead(e?404:200,{'content-type':MT[path.extname(u)]||'text/plain'});r.end(b||'')})}).listen(0);
(async()=>{const b=await chromium.launch(),U='http://localhost:'+srv.address().port+'/?nobg=1&nostat=1&noprog=1',errs=[];
const mk=async(o={})=>{const c=await b.newContext({viewport:{width:390,height:780},reducedMotion:o.calm?'reduce':undefined});
 await c.addInitScript(([lock,sp])=>{window.__noTut=1;window.__noWelcome=1;window.__sfT=sp;window.__st=[];window.dcStat=(e,d)=>window.__st.push(e+':'+d);if(!localStorage.getItem('dormcase2_ends'))localStorage.setItem('dormcase2_ends','["x"]');
  window.__sup=!lock;const s={on:true,has:()=>window.__sup,badge:()=>false,sync(){},onChange:null,lockHtml:f=>'<div class="card" data-supcard="'+f+'">ปลดล็อก</div>'};Object.defineProperty(window,'SUP',{get:()=>s,set(){}})},[!!o.lock,o.speed||1]);
 const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_/.test(m.text()))errs.push(m.text())});await p.goto(U);
 await p.evaluate(()=>SF.open('f2'));await p.waitForSelector('[data-sf=begin]');return p};
const S=p=>p.evaluate(()=>JSON.parse(JSON.stringify(SF.S)));const text=p=>p.evaluate(()=>document.querySelector('#main').innerText);
// คำสั่งเดินเกมในหน้าเว็บ: กดปุ่มจริงทีละปุ่ม
const PLAY=()=>{const q=(sf,a)=>[...document.querySelectorAll(`[data-sf="${sf}"]${a||''}`)].find(b=>!b.disabled);const hit=(sf,a)=>{const e=q(sf,a);if(!e)throw new Error('กดไม่ได้ '+sf+(a||'')+' @'+SF.S.ph+' '+SF.S.node+' '+SF.S.m);e.click()};
 window.G={pick(i,node){if(node&&SF.S.node!==node)throw new Error('คาด '+node+' ได้ '+SF.S.node+' '+SF.S.ph+' '+SF.S.m);hit('pick',`[data-i="${i}"]`)},
  mg(r='win',node){if(node&&SF.S.node!==node)throw new Error('คาด '+node+' ได้ '+SF.S.node);if(r==='win')SF.mg.solve();else if(r==='fail')SF.mg.fail();else SF.mg.skip()},
  tab(k){hit('tab',`[data-k=${k}]`)},go(id){this.ev();this.tab('places');hit('look',`[data-id=${id}]`)},
  ask(w,t){this.ev();this.tab('people');hit('who',`[data-p=${w}]`);hit('ask',`[data-t=${t}]`)},show(w,c){this.ev();this.tab('people');hit('who',`[data-p=${w}]`);hit('showlist');hit('show',`[data-c=${c}]`)},
  // เหตุการณ์ที่แทรก: ตอบตาม EV
  EV:{homCome:0,viral:1,knock:0,engine:0,bus:0,logBack:0,nameBack:0,polArr:1},ev(){for(let i=0;i<9&&SF.S.ph==='node';i++){const k=this.EV[SF.S.node];if(k==null)throw new Error('ฉากแทรก '+SF.S.node+' '+SF.S.m);this.pick(k)}},
  board(m){this.ev();this.tab('board');for(const w in m){hit('col',`[data-w=${w}][data-c=${m[w][0]}]`);hit('proofs',`[data-w=${w}]`);hit('proof',`[data-w=${w}][data-c=${m[w][1]}]`)}hit('check')},
  concl(a,id){this.ev();if(SF.S.ph==='play')this.tab('concl');for(const k in a){hit('slot',`[data-k=${k}]`);hit('opt',`[data-v="${a[k]}"]`)}hit('submit',`[data-id=${id}]`)},
  free(o={}){hit(o.rt?'begin':'begincalm');this.pick(0,'n1');this.mg(o.r,'mFeed1');this.pick(o.n2||0,'n2');this.pick(o.n3||0,'n3');this.pick(o.n4||0,'n4');this.mg(o.r,'mSync');this.pick(o.gate||0,'gate')},
  // ไปให้ถึงลานรถและเปิดตู้
  lot(r){this.go('alley');this.mg(r,'mRun');this.go('p191');this.go('post');this.ask('soem','live');this.go('lot')},open(r){this.go('truck');this.pick(0,'pick');if(SF.S.node==='mLock')this.mg(r,'mLock')}}};
const run=async(name,want,f,o)=>{const p=await mk({calm:1});try{await p.evaluate(PLAY);await p.evaluate(f);const s=await S(p);ok(s.end===want,name+': ได้ '+s.end+' คาด '+want);if(o)await o(p,s);if(SHOTS)await p.screenshot({path:SHOTS+'/sf2_'+want+'.png',fullPage:true})}catch(e){ok(false,name+': '+e.message.split('\n')[0])}await p.context().close()};
if(!ONLY||ONLY==='b'){// ---------- ตอนจบทุกแบบ ----------
 const right="{who:'hom',how:'msg',why:'money',prove:'slipc'}";
 await Promise.all([
 run('ดีที่สุด','dawn',()=>{G.free();G.lot();G.ask('mon','msg');G.ask('mon','money');G.ask('mon','admin');G.ask('wawa','log');G.ask('wawa','watch');G.open();G.pick(0,'save');G.go('backlog');G.mg('win','mFeed2');G.go('lot');G.ask('chok','job');G.board({soem:['sleep','book'],chok:['wheel','job'],meng:['tea','pickup'],hom:['shop','pagelog']});window.__m=SF.S.m;G.concl({who:'hom',how:'msg',why:'money',prove:'slipc'},'police')},
  async(p,s)=>{const m=await p.evaluate(()=>window.__m);console.log('ทางที่ดีที่สุดใช้ถึง',Math.floor(m/60)%24+':'+String(m%60).padStart(2,'0'),'แบต',s.trust);ok(m<=1650-12,'ทางดีที่สุดเหลือเวลาคิดน้อยไป '+m);ok((await text(p)).includes('หม่อนออกจากตู้ตอน'),'บอกเวลาที่ช่วยได้');ok((await p.evaluate(()=>window.__st)).includes('sf:end.f2.dawn'),'สถิติตอนจบ')}),
 run('รู้ตัวก่อน','gone',()=>{G.free();G.lot();G.ask('mon','msg');G.ask('mon','money');G.open();G.pick(1,'save');G.go('backlog');G.mg('win');G.go('lot');G.concl({who:'hom',how:'msg',why:'money',prove:'slipc'},'meng')}),
 run('ออกไลฟ์ถูกคน','views',()=>{G.free();G.lot();G.ask('mon','msg');G.ask('mon','money');G.open('fail');G.pick(0);G.go('backlog');G.mg('fail');G.concl({who:'hom',how:'msg',why:'money',prove:'slipc'},'live')}),
 ...['meng','soem','chok'].map((w,i)=>run('ผิดคน '+w,'mob',`(()=>{G.free();G.lot('skip');G.ask('mon','msg');G.ask('mon','money');G.ask('mon','hear');G.ask('chok','check');G.open('skip');G.pick(0);G.go('backlog');G.mg('skip');G.concl({who:'${w}',how:'msg',why:'money',prove:'slipc'},'live')})()`,async(p)=>ok((await text(p)).includes(F.P[w].name),'ชื่อคนที่ชี้ผิด'))),
 run('ผิดคนไม่ออกไลฟ์','home',()=>{G.free();G.lot();G.ask('mon','msg');G.ask('mon','money');G.open();G.pick(0);G.go('backlog');G.mg();G.go('lot');G.concl({who:'meng',how:'msg',why:'money',prove:'slipc'},'meng')}),
 run('ช่วยแล้วไม่สรุป','home',()=>{G.free();G.lot();G.open();G.pick(0);SF.S.m=1649;Object.assign(SF.S.seen,{homCome:1,viral:1,bus:1,pol:1});SF.render();G.go('p191'in SF.S.step&&SF.S.step.p191?'pole':'p191');if(SF.S.ph!=='last')throw new Error('ไม่ถึงรอบสุดท้าย '+SF.S.ph);document.querySelector('[data-sf=timeout]').click()}),
 run('ฝากคนใจดี','kind',()=>{G.free();G.lot();SF.S.m=1605;G.go('pole');G.ask('mon','see');G.ask('hom','tell')}),
 run('ไม่ทันรถ','tail',()=>{G.free();G.lot();SF.S.m=1649;Object.assign(SF.S.seen,{homCome:1,viral:1,knock:1,engine:1,pol:1});G.go('pole');G.pick(0,'depart');G.mg('fail','mChase')}),
 run('ไล่ทันแล้วสรุปรอบสุดท้าย','gone',()=>{G.free();G.lot();G.ask('mon','msg');G.ask('mon','money');G.go('backlog');G.mg();SF.S.m=1649;SF.S.flags.chokHelp=1;Object.assign(SF.S.seen,{homCome:1,viral:1,knock:1,engine:1,pol:1});SF.S.flags.mengMet=1;G.go('pole');G.pick(0,'depart');G.mg('win','mChase0');G.pick(0,'savedLate');if(SF.S.node==='bus')G.pick(0);if(SF.S.ph!=='last')throw new Error('คาด last '+SF.S.ph+SF.S.node);G.concl({who:'hom',how:'msg',why:'money',prove:'slipc'},'meng')}),
 run('หลุดที่อยู่ รถออกก่อนเวลา','tail',()=>{G.free({n2:2,n4:1});G.lot();SF.S.m=1634;Object.assign(SF.S.seen,{homCome:1,viral:1,knock:1,pol:1});G.go('pole');G.pick(0,'depart');if(SF.S.m>1640)throw new Error('ไม่ได้ออกก่อน '+SF.S.m);G.mg('fail','mChase')}),
 run('ตำรวจช่วยเปิด','views',()=>{G.free();G.lot();G.ask('mon','msg');G.ask('mon','money');SF.S.m=1622;Object.assign(SF.S.seen,{homCome:1,viral:1,knock:1});G.go('pole');G.pick(0,'polArr');G.pick(1,'pick');G.pick(0,'pick');G.pick(0,'save');G.go('backlog');G.mg();G.concl({who:'hom',how:'msg',why:'money',prove:'slipc'},'live')}),
 ])}

if(!ONLY||ONLY==='c'){// ---------- เล่นสุ่มไม่ค้าง ----------
 await Promise.all([1,2,3].map(async seed=>{const p=await mk({calm:1});const r=await p.evaluate(seed=>{let s=seed*7919;const rnd=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff,out={},t0=Date.now();let runs=0,stuck='';
  while(runs<25&&Date.now()-t0<40000&&!stuck){let k=0;while(SF.S.ph!=='end'&&k++<700){if(SF.mg&&document.querySelector('#sfmg .mg')){const x=rnd();x<.5?SF.mg.solve():x<.8?SF.mg.fail():SF.mg.skip();continue}
    const B=[...document.querySelectorAll('#main [data-sf],#nav [data-sf]')].filter(b=>!b.disabled&&!['close','timeout','again','reread'].includes(b.dataset.sf)&&!(b.dataset.sf==='ask'&&b.dataset.t==='tell'&&rnd()<.9));if(!B.length){const t=document.querySelector('[data-sf=timeout]');if(t){t.click();continue}stuck=SF.S.ph+' '+SF.S.node;break}B[rnd()*B.length|0].click();const lk=document.body.innerText.match(/.{0,30}(=>|undefined|NaN|\[object).{0,30}/);if(lk){stuck='โค้ดหลุดบนจอ '+lk[0];break}if(SF.S.ph==='last'&&rnd()<.1)document.querySelector('[data-sf=timeout]').click()}
   if(SF.S.ph!=='end'){stuck=stuck||'วนเกิน '+SF.S.ph+' '+SF.S.node+' '+SF.S.m;break}if(!SF.S.end||SF.S.m>1650||SF.S.trust<0)stuck='สถานะเพี้ยน';out[SF.S.end]=(out[SF.S.end]||0)+1;runs++;document.querySelector('[data-sf=replay]').click();document.querySelector('[data-sf=begincalm]').click()}
  return{runs,stuck,out}},seed);ok(!r.stuck&&r.runs>=5,'สุ่ม '+seed+': '+r.stuck+' '+r.runs);console.log('สุ่ม',seed,r.runs,'รอบ',JSON.stringify(r.out));await p.context().close()}))}

if(!ONLY||ONLY==='d'){// ---------- นาฬิกาเดินจริง ----------
 const p=await mk({lock:1,speed:40});await p.evaluate(PLAY);await p.click('[data-sf=begin]');await p.waitForTimeout(900);let s=await S(p);ok(s.rt===1&&s.m===1580&&s.node==='n1','โหนดไม่จับเวลา นาฬิกาไม่เดิน');
 await p.evaluate(()=>G.pick(0,'n1'));await p.waitForTimeout(300);ok((await S(p)).m===1580,'มินิเกมหยุดนาฬิกา');
 await p.evaluate(()=>{SF.mg.solve()});ok(await p.$('.sftimer'),'มีนาฬิกาตัดสินใจ');ok(await p.$('.sflive'),'แชตไลฟ์อยู่บนภาพ');
 await p.waitForFunction(()=>SF.S.node!=='n2',null,{timeout:8000}).then(()=>ok(true),()=>ok(false,'หมดเวลาแล้วไม่เลือกให้'));s=await S(p);ok(s.node==='n3'&&s.m===1583,'หมดเวลาแล้วเลือกข้อที่กำหนด '+s.node+s.m);
 ok(!await p.evaluate(()=>{document.querySelector('[data-sf=pick]').click();return SF.S.node!=='n3'}),'เพิ่งเปลี่ยนหน้าเอง ไม่รับการแตะเดิม');await p.waitForTimeout(500);
 await p.evaluate(()=>{window.__sfT=.001;G.pick(1,'n3');G.pick(0,'n4');G.mg('win','mSync');G.pick(0,'gate')});ok(await p.$('[data-supcard=f2]')&&!await p.$('.sfclk'),'ประตูขึ้นการ์ดปลดล็อก');ok((await p.evaluate(()=>window.__st)).includes('sf:gate.f2'),'gate.f2');
 s=await S(p);await p.evaluate(()=>window.__sfT=60);await p.waitForTimeout(700);ok((await S(p)).m===s.m,'อยู่หน้าประตู นาฬิกาหยุด');
 await p.evaluate(()=>{window.__sfT=1;window.__sup=true;SUP.onChange&&SUP.onChange()});ok(await p.$('[data-sf=look]')&&await p.$('.sfclk'),'ปลดแล้วเล่นต่อ มีแถบเวลา');
 ok((await p.textContent('.sfclk')).includes('หยุดให้อ่าน'),'หยุดให้อ่านก่อน');s=await S(p);await p.waitForTimeout(600);ok((await S(p)).m===s.m,'ช่วงอ่านนาฬิกาไม่เดิน');
 await p.evaluate(()=>window.__sfT=60);await p.waitForFunction(m=>SF.S.m>=m+2,s.m,{timeout:8000}).then(()=>ok(true),()=>ok(false,'นาฬิกาไม่เดิน'));const s2=await S(p);ok(s2.trust<=s.trust,'แบตลด');
 ok(await p.evaluate(()=>{const c=document.querySelector('#chip').textContent,m=SF.S.m;return c===String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}),'เวลาบนภาพตรงกัน');
 // เดินเองจนเหตุการณ์ขึ้น
 await p.evaluate(()=>{SF.S.m=1604});await p.waitForFunction(()=>SF.S.node==='homCome',null,{timeout:9000}).then(()=>ok(true),()=>ok(false,'เหตุการณ์ไม่ขึ้นเอง'));
 await p.evaluate(()=>window.__sfT=.001);await p.waitForTimeout(500);await p.evaluate(()=>G.pick(0,'homCome'));
 // เปิดแผ่นทับ: หยุด
 await p.evaluate(()=>{Object.assign(SF.S.seen,{viral:1,knock:1,engine:1});SF.S.m=1640;SF.S.tab='clues';SF.render()});ok(await p.evaluate(()=>document.body.classList.contains('sf-hot')),'ใกล้หมดเวลา ขอบแดง');if(SHOTS)await p.screenshot({path:SHOTS+'/sf2_hot.png'});
 // โหลดใหม่: นาฬิกาอยู่ที่เดิม
 s=await S(p);await p.reload();await p.waitForFunction(()=>window.SF&&SF.on&&SF.S);await p.evaluate(()=>{window.__sfT=.001;window.__sup=true;SF.render()});ok(Math.abs((await S(p)).m-s.m)<=2,'โหลดใหม่เวลาเดิม');await p.evaluate(PLAY);
 await p.evaluate(()=>{window.__sfT=60});await p.waitForFunction(()=>SF.S.node==='depart',null,{timeout:15000}).then(()=>ok(true),()=>ok(false,'ตีสามครึ่งรถไม่ออก'));
 await p.waitForTimeout(500);await p.evaluate(()=>{G.pick(0);});ok(await p.$('.mgrun'),'ไล่ไฟท้าย');await p.evaluate(()=>SF.mg.fail());ok((await S(p)).end==='tail','จบไฟท้าย');
 await p.evaluate(()=>document.querySelector('[data-sf=close]').click());ok(await p.evaluate(()=>!document.querySelector('.sflive,.sfclk')&&!document.body.classList.contains('sf-hot')),'ออกแล้วไม่มีของค้าง');await p.context().close();
 // โหมดไม่จับเวลา
 const c=await mk({speed:60});await c.evaluate(PLAY);await c.evaluate(()=>{window.__sfT=60;G.free()});const m=(await S(c)).m;await c.waitForTimeout(1500);ok((await S(c)).m===m,'โหมดไม่จับเวลา นาฬิกาไม่เดินเอง');
 // ขนาดจอ และเล่นมินิเกมด้วยปุ่มจริง
 const nodes=['n1','n4','save','pick','viral','bus','mFeed2','mSync','mRun','mTear','mCam','mLock','mChase'];
 for(const w of [320,360,390,480]){await c.setViewportSize({width:w,height:740});for(const k of [...nodes,'people','places','board','concl']){const r=await c.evaluate(k=>{const S=SF.S;Object.assign(S.flags,{alley:1,lotok:1,homMet:1,mengMet:1,saved:k==='concl'?1:0});Object.keys(SFILES.f2.C).forEach(x=>S.clues.includes(x)||S.clues.push(x));S.last=[];if(SFILES.f2.N[k]){S.ph='node';S.node=k}else{S.ph='play';S.node=null;S.tab=k}SF.render();
   const e=document.documentElement;return{sw:e.scrollWidth,low:[...document.querySelectorAll('#main button,nav button')].filter(b=>b.offsetParent||b.closest('nav')).filter(b=>{const r=b.getBoundingClientRect();return r.height&&r.height<43.5}).length}},k);ok(r.sw<=w,k+' ล้นที่ '+w+' '+r.sw);ok(!r.low,k+' ปุ่มเตี้ยที่ '+w+' '+r.low)}}
 await c.setViewportSize({width:390,height:780});await c.evaluate(()=>{window.__sfT=.001});
 const play=async(k,f,ms)=>{await c.evaluate(k=>{SF.S.ph='node';SF.S.node=k;SF.S.last=[];SF.render()},k);const r=await c.evaluate(f,ms);ok(r==='win',k+' เล่นด้วยปุ่มจริงแล้ว '+r)};
 const botF=ms=>new Promise(res=>{const t0=Date.now(),t=setInterval(()=>{const g=SF.mg;if(!g)return;const s=g.state();if(s.over||Date.now()-t0>ms){clearInterval(t);res(s.over)}if(s.hot.length)document.querySelector(`[data-m=${s.hot[0]}]`).click()},300)});
 const botS=ms=>new Promise(res=>{const t0=Date.now(),t=setInterval(()=>{const s=SF.mg.state();if(s.over||Date.now()-t0>ms){clearInterval(t);return res(s.over)}document.querySelector(`[data-m=o${s.ans}]`).click()},400)});
 const botR=ms=>new Promise(res=>{const t0=Date.now(),t=setInterval(()=>{const s=SF.mg.state();if(s.over||Date.now()-t0>ms){clearInterval(t);return res(s.over)}if(s.next.length&&s.next.includes(s.lane)){const f=[0,1,2].filter(l=>!s.next.includes(l)).sort((a,b)=>Math.abs(a-s.lane)-Math.abs(b-s.lane))[0];document.querySelector(`.mgrun [data-m=${f<s.lane?'l':'r'}]`).click()}},110)});
 await play('mSync',botS,20000);await play('mFeed1',botF,60000);await play('mRun',botR,40000);await play('mChase',botR,40000);await c.context().close()}
errs.forEach(e=>ok(false,'console '+e));await b.close();srv.close();console.log(bad?`${bad}/${n} FAIL`:`ok ${n}`);process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e);process.exit(1)});
