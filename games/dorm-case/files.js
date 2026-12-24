// แฟ้มลับหอจันทร์แรม: เอนจินเล็กของตอนพิเศษ (window.SF) สัญญาและรูปแบบเนื้อหาอยู่ใน FILES.md
// ไม่แตะ S เซฟ หรือแต้มของตอนหลัก · เนื้อแฟ้ม (sf1.js) โหลดเมื่อเปิดแฟ้มเท่านั้น · ปลดล็อกถามจาก window.SUP (support.js)
// เซฟ: dormcase_sf1 สถานะ · dormcase_sf1_ends ตอนจบที่เคยได้ · การ์ดผลเก็บเป็นตัวอ้างอิงถึงเนื้อหา ไม่เก็บ HTML
(function(){
// ข้อมูลบนชั้นแฟ้ม (ต้องรู้ก่อนโหลด sf1.js) ถ้าเนื้อแฟ้มโหลดแล้วใช้ title blurb hook จากไฟล์
const META={f1:{src:'sf1.js',no:'แฟ้มลับที่ 1',title:'เวรดึก',who:'mint',
  blurb:'คืนที่เงินหอหาย มิ้นท์ห้อง 201 ขึ้นเวรดึกอยู่ชั้น 4 ของโรงพยาบาล ตีหนึ่งนับยา แล้วตัวเลขไม่ตรง',
  hook:'คืนนั้นมิ้นท์ห้อง 201 ไม่ได้อยู่หอ และที่โรงพยาบาลมีเรื่องที่เธอยังไม่ได้เล่าให้ใครฟัง'},
 f2:{src:'sf2.js',no:'แฟ้มลับที่ 2',title:'คนดูคนที่ 14',who:'tonlive',tag:'แข่งกับเวลาจริง',cover:'u_live',
  blurb:'ต้นห้อง 202 ไลฟ์อยู่ตอนตีสอง มีคนดูเพิ่มมาหนึ่งคน เธอพิมพ์ว่าถูกขังอยู่ในตู้เหล็ก และขอว่าอย่าอ่านออกเสียง เพราะคนที่ขังเธอกำลังดูไลฟ์นี้อยู่ด้วย',
  hook:'สองเดือนก่อนเงินหอหาย ต้นห้อง 202 มีเวลาเจ็ดสิบนาทีหาคนที่เขาไม่เคยเห็นหน้า นาฬิกาเดินจริงระหว่างที่คุณคิด'}};
const PRICE='เริ่มเล่นฟรี · ส่วนที่เหลือ 49 บาท จ่ายครั้งเดียว';
const TABS=[['places','สถานที่'],['people','ผู้คน'],['clues','หลักฐาน'],['board','กระดาน'],['concl','สรุป']];
const KN={obj:'วัตถุพยาน',doc:'เอกสาร',say:'คำให้การ'},CL={obj:'',doc:'hand',say:'boss'};
const SHOWMIN=10,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const $=id=>document.getElementById(id);
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const stat=d=>{try{window.dcStat&&window.dcStat('sf',d)}catch(e){}};
const sfx=n=>{try{window.SFX&&SFX.play(n)}catch(e){}};
const safe=(f,d)=>{try{return f()}catch(e){return d}};
let on=false,id=null,F=null,S=null,loadErr=false,tries=0,UI={},ST0=null,SCR='',VK='',VT=0,back={y:0},fresh_=false,endStat='',mgC=null,mgNode='';

const unlocked=()=>!!(window.SUP&&SUP.has&&safe(()=>SUP.has(),false));
const file=i=>window.SFILES&&window.SFILES[i];
const skey=()=>'dormcase_s'+id;
function endsOf(i){const a=LS.get('dormcase_s'+i+'_ends');return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]}
// เปิดหลังจบตอนที่ 1 อย่างน้อยหนึ่งแบบ (คนที่ปลดล็อกแล้วเปิดได้เลย เช่นกรอกรหัสในเครื่องใหม่)
function available(){const c=window.CASES&&CASES.s1,a=LS.get(((c&&c.save)||'dormcase2')+'_ends');return (Array.isArray(a)&&a.length>0)||unlocked()}
// เปิดแฟ้มได้: ตามเงื่อนไขข้างบน หรือมีเซฟของแฟ้มอยู่แล้ว (สถานะผู้สนับสนุนถูกยกเลิกก็ยังกลับมาที่ประตูได้ ไม่เสียเซฟ)
const canOpen=i=>available()||!!LS.get('dormcase_s'+i);
const meta=i=>{const f=file(i)||{},m=META[i];return{no:f.no||m.no,title:f.title||m.title,who:f.who||m.who,blurb:f.blurb||m.blurb,hook:f.hook||m.hook}};

// ---------- สถานะ ----------
const freshS=()=>({v:F.v,m:F.clock.start,trust:(F.start&&F.start.trust)!=null?F.start.trust:50,clues:[],flags:{},asked:{},step:{},node:null,seen:{},board:{},brdN:0,brdOk:0,concl:{},end:null,
  ph:'intro',g:0,rt:F.rt?1:0,mf:0,ft:{},sd:Math.random()*1e9|0,tab:'places',sel:null,scene:null,last:[],seenC:0});
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?{...o}:{};
// เซฟเสียหรือรุ่นไม่ตรง: เริ่มใหม่ ค่าที่ชี้ไปหาเนื้อหาที่ไม่มีแล้วถูกตัดทิ้ง
function revive(s){const f=freshS();if(!s||typeof s!=='object'||s.v!==F.v)return f;const o={...f,...s};
  o.m=Number.isFinite(+s.m)?Math.max(F.clock.start,Math.min(F.clock.end,+s.m)):f.m;o.trust=Number.isFinite(+s.trust)?clamp(+s.trust):f.trust;
  o.clues=Array.isArray(s.clues)?s.clues.filter(c=>F.C[c]):[];['flags','asked','step','seen','board','concl','ft'].forEach(k=>o[k]=obj(s[k]));o.rt=F.rt&&s.rt?1:0;o.mf=+s.mf||0;o.sd=+s.sd||1;
  o.last=Array.isArray(s.last)?s.last.filter(c=>c&&typeof c==='object'):[];o.brdN=+s.brdN||0;o.seenC=+s.seenC||0;
  if(!TABS.some(t=>t[0]===o.tab))o.tab='places';if(!F.P[o.sel])o.sel=null;
  if(!F.ENDS[o.end])o.end=null;if(!F.N[o.node])o.node=null;
  if(!['intro','play','node','last','end'].includes(o.ph))o.ph='intro';
  if(o.end)o.ph='end';else if(o.ph==='end'||(o.ph==='node'&&!o.node)){o.ph='play';o.node=null}
  // เลยโหนดของประตูไปแล้วแต่ธงหาย (เซฟถูกแก้): กลับไปถือว่าผ่านประตู จะได้ถูกถามสิทธิ์
  const G=F.gate&&F.gate.node;if(G&&!o.g&&(F.events||[]).some(e=>e.node===G&&o.seen[e.id])&&!(o.ph==='node'&&o.node===G))o.g=1;
  return o}
const save=()=>LS.set(skey(),S);
const clamp=v=>Math.max(0,Math.min(100,Math.round(v)));
const held=c=>S.clues.includes(c);
// เนื้อหาคั่นย่อหน้าด้วยบรรทัดว่าง
const para=t=>String(t==null?'':t).split(/\n\s*\n/).filter(x=>x.trim()).map(x=>`<p>${x}</p>`).join('');
const val=x=>typeof x==='function'?safe(()=>x(S),''):x;
const ok=f=>!f||safe(()=>!!f(S),false);
const needOk=x=>(!x.need||[].concat(x.need).every(held))&&(!x.any||[].concat(x.any).some(held));
const clock=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const dur=min=>min>0?'ใช้ '+min+' นาที'+(S.m+min>=F.clock.end?' · จะถึง '+clock(F.clock.end):''):'ไม่ใช้เวลา';
// เวลาเดิน: มาตรวัดของแฟ้ม (F.meter) ลดตามเวลาได้ เช่นแบตเตอรี่
const MET=()=>F.meter||{name:'ความเชื่อใจของวอร์ด'};
const pass=min=>{const a=S.m;S.m=Math.min(F.clock.end,S.m+(min||0));const p=MET().per;if(p&&S.trust>0&&!(MET().stop&&ok(MET().stop))){S.mf+=(S.m-a)*p;const k=Math.floor(S.mf);if(k){S.mf-=k;S.trust=clamp(S.trust-k)}}};
const W=(k,d)=>(F.words&&F.words[k])||d;
const TO=()=>typeof F.timeout==='function'?safe(()=>F.timeout(S),Object.keys(F.ENDS)[0]):F.timeout;

// ---------- ผลและลำดับ ----------
// ใช้ fx หนึ่งครั้ง คืน {d:ความเชื่อใจที่เปลี่ยน, got:[หลักฐานใหม่]}
function apply(fx){const r={d:0,got:[]};if(!fx)return r;
  if(fx.trust){const b=S.trust;S.trust=clamp(S.trust+fx.trust);r.d=S.trust-b;if(r.d<=-4)sfx('bad')}
  [].concat(fx.clue||[]).forEach(c=>{if(F.C[c]&&!held(c)){S.clues.push(c);r.got.push(c)}});if(r.got.length)sfx('clue');
  [].concat(fx.flag||[]).forEach(k=>{if(!S.flags[k]){S.flags[k]=1;S.ft[k]=S.m}});
  if(fx.end&&F.ENDS[fx.end])S.end=fx.end;return r}
function finish(e){S.end=F.ENDS[e]?e:TO();S.ph='end';S.node=null;const m=F.ENDS[S.end][2];sfx(m&&m.good?'win':'lose')}
// เหตุการณ์ที่ถึงเวลา: เรียงตามเวลา ขึ้นครั้งเดียว ทีละฉาก
function dueEvent(){return (F.events||[]).map((e,i)=>({e,i,t:e.at!=null?e.at:e.after?(S.ft[e.after]||0)+(e.delay||0):S.m})).filter(x=>{const e=x.e;return !S.seen[e.id]&&F.N[e.node]&&(e.at!=null||e.when||e.after)&&(e.at==null||S.m>=e.at)&&(!e.after||(S.flags[e.after]&&S.m>=(S.ft[e.after]||0)+(e.delay||0)))&&ok(e.when)})
  .sort((a,b)=>a.t-b.t||a.i-b.i).map(x=>x.e)[0]}
function advance(){if(S.end)return finish(S.end);
  const e=dueEvent();if(e){S.seen[e.id]=1;S.node=e.node;S.ph='node';return}
  S.node=null;S.ph=S.m>=F.clock.end?'last':'play'}
// การกระทำของผู้เล่นหนึ่งครั้ง: ล้างการ์ดผลเก่า เดินเวลา ใช้ผล แล้วดูเหตุการณ์
function act(min,card,fx){S.last=[];pass(min);const r=apply(fx);S.last.push({...card,d:r.d,got:r.got});fresh_=true;if(fx&&fx.go&&F.N[fx.go]&&!S.end){S.node=fx.go;S.ph='node';return}advance()}
function pickNode(i){const n=F.N[S.node],c=n&&n.choices[i];if(!c||(c.off&&val(c.off)))return;
  const nid=S.node,isGate=F.gate&&nid===F.gate.node;S.scene=n.scene||S.scene;
  // เก็บคำตอบของฉากแค่ใบล่าสุด (สายโหนดยาวจะไม่กองทับกัน) ผลของการกระทำก่อนหน้ายังอยู่ในแท็บเดิม แต่ไม่ตามไปฉากถัดไป
  S.last=S.last.filter(x=>x.where!=='top');S.last.forEach(x=>x.old=1);
  pass(c.min);const r=apply(c.fx);if(c.a||r.d||r.got.length){S.last.push({k:'n',node:nid,i,d:r.d,got:r.got,where:'top'});fresh_=true}
  if(isGate)S.g=1;
  if(c.end||S.end)return finish(c.end||S.end);
  {const g=val(c.go);if(g&&F.N[g]&&!S.end){S.node=g;return}}
  advance()}
// มินิเกมในโหนด (n.mg): ผลมีสามแบบ win fail skip แต่ละแบบเป็น {a,min,fx,go,c}
function mgDone(r){const nid=S.node,n=F.N[nid],o=n&&n.mg&&n.mg[r];if(!o)return;mgC=null;S.last=[];pass(o.min);const x=apply(o.fx);if(o.a||x.d||x.got.length)S.last.push({k:'m',node:nid,r,d:x.d,got:x.got,where:'top'});fresh_=true;
  if(o.end||S.end)finish(o.end||S.end);else if(o.go&&F.N[val(o.go)])S.node=val(o.go);else advance();save();render()}
function mountMg(n){const g=n.mg,box=$('sfmg'),cost=o=>o.c||dur(o.min);if(!window.MG||!box)return mgDone('skip');mgNode=S.node;
  mgC=MG.mount(box,{type:g.type,title:g.title,intro:g.intro,cfg:val(g.cfg)||{},seed:(S.sd+S.node.length*7919+S.m)>>>0,lvl:g.lvl==null?1:g.lvl,risk:g.risk||'นาฬิกาของคืนนี้หยุดรอระหว่างมินิเกม',skip:{l:g.skip.l,c:cost(g.skip)},win:{c:cost(g.win)},fail:{c:cost(g.fail)}},
    {done:mgDone,sfx,scene:(c,i,t,ni)=>window.drawScene(c,i,t,ni,2)})}
function topics(p){return (p.topics||[]).filter(t=>needOk(t)&&ok(t.when))}
const showCost=p=>Math.max(0,...Object.values(p.show||{}).map(x=>x.min||0))||SHOWMIN;// ราคาเท่ากันทุกชิ้น ปุ่มจึงไม่ใบ้ว่าชิ้นไหนเกี่ยว
const why=p=>p.avail&&!safe(()=>p.avail(S),true)?(val(p.why)||'ตอนนี้ยังคุยไม่ได้'):'';

// ---------- การสรุป ----------
const opts=sl=>sl.opts.filter(o=>!o.from||[].concat(o.from).some(held));
const slotOk=sl=>opts(sl).find(o=>o.v===S.concl[sl.id]);
function canSubmit(){const sl=F.concl.slots,last=S.ph==='last';
  // รอบสุดท้าย: ช่องที่ยังไม่มีคำให้เลือกปล่อยว่างได้ (นับว่าผิด) แต่ต้องมีอย่างน้อยหนึ่งช่องที่เลือกได้
  return last?sl.some(x=>slotOk(x))&&sl.every(x=>!opts(x).length||slotOk(x)):sl.every(x=>slotOk(x))}
function submit(cid){const c=F.concl.choices.find(x=>x.id===cid);if(!c||!ok(c.when)||!canSubmit()||!(S.ph==='last'||(S.ph==='play'&&ok(F.concl.when))))return;
  const sc={n:0,ok:{}};F.concl.slots.forEach(x=>{const y=!!slotOk(x)&&S.concl[x.id]===x.ans;sc.ok[x.id]=y;if(y)sc.n++});
  S.last=[];finish(safe(()=>F.end(S,sc,cid),TO()))}
function checkBoard(){const B=F.board;if(S.brdOk||!ok(B.when)||!B.rows.every(r=>rowFull(r.who)))return;
  pass(B.min);const n=B.rows.filter(r=>{const x=S.board[r.who];return x.c===r.ans&&[].concat(r.proof).includes(x.p)}).length,all=n===B.rows.length;
  let r={d:0,got:[]};S.brdN++;if(all){S.brdOk=1;r=apply(B.fx);sfx('win')}
  S.last=[{k:'b',n,of:B.rows.length,all:all?1:0,d:r.d,got:r.got,where:'board'}];fresh_=true;advance()}
const rowFull=w=>{const x=S.board[w];return !!(x&&F.board.cols.some(c=>c.id===x.c)&&held(x.p))};

// ---------- วาด: ชิ้นส่วน ----------
const pc=v=>(v/.96).toFixed(2)+'%';
function face(pid,size,mood){const p=F.P[pid],w=p&&p.img;if(!w)return p&&p.ini?`<span class="sfini" style="width:${size}px;height:${size}px" aria-hidden="true">${esc(p.ini)}</span>`:'';
  if((window.UFA||[]).includes(w)){const h=[...w].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)>>>0;return `<span class="face fa ${mood||''}" style="width:${size}px;height:${size}px"><span class="fin"><img src="${src('img/'+w+'.png')}" alt="${esc(p.name)}" width="${size}" height="${size}" onerror="this.parentNode.style.visibility='hidden'"><i class="stp" style="background-image:url(${src('img/'+w+'_a.png')});--bl:${(6.4+h%27/10).toFixed(1)}s;--bd:-${(Date.now()/1000%60+h%50/10).toFixed(1)}s;--sd:-9s"></i></span></span>`}
  const E=window.ALIVE&&ALIVE.eyes&&ALIVE.eyes(w),h=[...w].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)>>>0;
  const lid=i=>`<i style="left:${pc(E[i])};top:${pc(E[i+1])};width:${pc(E[0])};height:${pc(E[1])};background:#${E[i+2]}"></i>`;
  return `<span class="face ${mood||''}" style="width:${size}px;height:${size}px;--bl:${(3.6+h%27/10).toFixed(1)}s;--bd:-${(Date.now()/1000%60+h%50/10).toFixed(1)}s"><span class="fin"><img src="img/${esc(w)}.png" alt="${esc(p.name)}" width="${size}" height="${size}" onerror="this.parentNode.style.visibility='hidden'">${E?`<span class="lids">${lid(2)}${lid(5)}</span>`:''}</span></span>`}
const src=u=>(window.XIMG&&XIMG[u])||u;
const btn=(sf,label,small,attr,cls,dis)=>`<button type="button" class="act ${cls||''}" data-sf="${sf}" ${attr||''} ${dis?'disabled':''}>${label}${small?`<small${/primary/.test(cls||'')?'':' class="fx"'}>${small}</small>`:''}</button>`;
const data=o=>Object.keys(o).map(k=>`data-${k}="${esc(o[k])}"`).join(' ');
function clueHtml(c,isNew){const x=F.C[c];if(!x)return '';const doc=x.doc&&window.DOCS?DOCS.render(x.doc):'';
  return `<div class="clue ${CL[x.k]||''} ${isNew?'new':''}"><b>${x.t}</b><span class="delta">${KN[x.k]||''}</span><div>${para(x.d)}</div>${doc}</div>`}
// เนื้อหาของการ์ดผลหนึ่งใบ: {who, head, text}
function cardData(c){const P=F.P[c.p];
  if(c.k==='t'){const t=P&&(P.topics||[]).find(x=>x.id===c.t);return t&&{who:c.p,head:t.q,text:val(t.a)}}
  if(c.k==='s'){if(!P||!F.C[c.c])return null;const x=(P.show||{})[c.c];return{who:c.p,head:'ยื่นให้ดู: '+F.C[c.c].t,text:x?val(x.a):val(P.showNo)||'เขาดูแล้วส่ายหน้า'}}
  if(c.k==='pl'){const p=F.places.find(x=>x.id===c.id),s=p&&p.steps[c.i];return s&&{head:p.name,text:val(s.text)}}
  if(c.k==='n'){const n=F.N[c.node],x=n&&n.choices[c.i];return x&&{who:n.who,head:x.l,text:val(x.a)||''}}
  if(c.k==='m'){const n=F.N[c.node],o=n&&n.mg&&n.mg[c.r];return o&&{who:n.who,head:n.mg.title,text:val(o.a)||''}}
  if(c.k==='b')return{head:'ตรวจกระดาน',text:c.all?val(F.board.ok):`ถูก ${+c.n} คน จาก ${+c.of} คน`};
  return null}
function cardHtml(c,noFace,tag){const x=cardData(c);if(!x)return '';const got=(c.got||[]).filter(g=>F.C[g]);
  const body=`<div class="card sfres" ${tag?'data-sfres':''}>${x.who&&F.P[x.who]?`<p class="delta">${F.P[x.who].name}</p>`:''}<h2>${x.head}</h2>${para(x.text)}${c.d?`<p class="delta">${val(MET().name)} ${c.d>0?'+':'−'}${Math.abs(+c.d)}${MET().unit||''}</p>`:''}</div>`+
    got.map(g=>`<h3>ได้หลักฐานใหม่</h3>${clueHtml(g,1)}`).join('');
  return x.who&&!noFace&&face(x.who,72)?`<div class="talk res">${face(x.who,72,c.d>0?'up':c.d<0?'down':'')}<div style="flex:1;min-width:0">${body}</div></div>`:body}
const cards=where=>S.last.filter(c=>c.where===where).map(c=>cardHtml(c,0,1)).join('');

// ---------- วาด: แท็บ ----------
// ที่ที่พาเข้ามินิเกม: บอกช่วงเวลาที่จะเสียก่อนกด
const mgCost=s=>{const g=s.fx&&s.fx.go&&F.N[s.fx.go]&&F.N[s.fx.go].mg;if(!g)return '';const a=['win','fail','skip'].map(k=>(s.min||0)+(g[k].min||0));return `มินิเกม · ใช้ ${Math.min(...a)} ถึง ${Math.max(...a)} นาที`};
function vPlaces(){return `<p class="empty">${W('places','เลือกที่จะตรวจ')}</p>`+F.places.filter(p=>!p.hide||ok(p.hide)).map(p=>{
  const closed=!ok(p.when),i=S.step[p.id]||0,s=p.steps[i],lock=s&&!(needOk(s)&&ok(s.when));
  const small=closed?val(p.why)||'ยังไปไม่ได้':!s?'ตรวจหมดแล้ว':lock?s.hint||'ตอนนี้ยังไม่มีอะไรให้ดูเพิ่ม':mgCost(s)||dur(s.min);
  return cards('pl:'+p.id)+`<div class="btns sfrow">${btn('look',`<span>${p.name}${i?` <span class="sfn">ตรวจแล้ว ${i}</span>`:''}</span>`,small,data({id:p.id}),'',closed||!s||lock)}</div>`+
    // อ่านผลที่เคยตรวจซ้ำได้โดยไม่เสียเวลา
    (i?`<div class="btns sfrow">${btn('reread',UI.open==='pl:'+p.id?'ซ่อนที่เคยเจอ':'อ่านที่เคยเจอใน'+p.name,'ไม่ใช้เวลา',data({k:'pl:'+p.id}),'memo')}</div>`+
      (UI.open==='pl:'+p.id?p.steps.slice(0,i).map(x=>`<div class="card">${para(val(x.text))}</div>`).join(''):''):'')}).join('')+(F.rt?`<div class="btns sfrow">${btn('wait','หยุดรอ ดูสถานการณ์',dur(3),'','memo')}</div>`:'')}
function vPeople(){const sel=F.P[S.sel]?S.sel:null;
  if(!sel)return Object.keys(F.P).filter(k=>!F.P[k].hide||ok(F.P[k].hide)).map(k=>{const p=F.P[k],w=why(p);
    return `<div class="person">${face(k,72)}<div class="info"><b>${p.name}</b><span>${p.role||''}${p.bed?' · '+p.bed:''}</span>${w?`<span>${w}</span>`:''}</div><button type="button" data-sf="who" data-p="${esc(k)}" ${w?'disabled':''}>คุย</button></div>`}).join('');
  const p=F.P[sel],w=why(p),mine=S.last.filter(c=>c.where==='p:'+sel),T=topics(p),a=k=>S.asked[sel+'.'+k];
  const head=mine.length?mine.map(c=>`<div class="talk res">${face(sel,72,c.d>0?'up':c.d<0?'down':'')}<div style="flex:1;min-width:0">${cardHtml(c,1,1)}</div></div>`).join('')
    :`<div class="talk">${face(sel,72)}<div class="card" style="flex:1;margin:0"><h2>${p.name}</h2><p>${p.role||''}${p.bed?' · '+p.bed:''}</p></div></div>`;
  const open=T.filter(t=>!a(t.id)),done=T.filter(t=>a(t.id)),cost=showCost(p);
  let h=head+`<div class="btns sfrow">${btn('whoback','กลับไปรายชื่อ','ไม่ใช้เวลา')}</div>`;
  if(w)return h+`<p class="empty">${w}</p>`;
  h+=`<h3>ถาม</h3><div class="btns">${open.map(t=>btn('ask',t.q,dur(t.min),data({p:sel,t:t.id}))).join('')||'<p class="empty">ตอนนี้ไม่มีคำถามใหม่</p>'}</div>`;
  if(S.clues.length)h+=`<div class="btns" style="margin-top:8px">${btn('showlist',UI.open==='show'?'เก็บหลักฐาน':'ยื่นหลักฐานให้ดู',UI.open==='show'?'':'เลือกก่อน ยังไม่ใช้เวลา')}</div>`;
  if(UI.open==='show')h+=`<div class="btns" style="margin-top:8px">${S.clues.map(c=>{const seen=S.asked[sel+'#'+c];return btn('show',F.C[c].t,seen?'ให้ดูแล้ว · ไม่ใช้เวลา':dur(cost),data({p:sel,c}))}).join('')}</div>`;
  if(done.length)h+=`<h3>ถามไปแล้ว</h3><div class="btns">${done.map(t=>btn('again',t.q,'อ่านอีกครั้ง · ไม่ใช้เวลา',data({p:sel,t:t.id}),'memo')).join('')}</div>`;
  return h}
function vClues(){return S.clues.length?S.clues.map((c,i)=>clueHtml(c,i>=S.seenC)).join(''):'<p class="empty">ยังไม่มีหลักฐาน ลองตรวจสถานที่หรือคุยกับใครสักคน</p>'}
function vBoard(){const B=F.board;if(!B)return '';if(!ok(B.when))return `<div class="card"><h2>${B.title}</h2><p>ยังไม่ถึงเวลาใช้กระดาน เก็บข้อมูลเพิ่มก่อน</p></div>`;
  const full=B.rows.every(r=>rowFull(r.who));
  return `<div class="card"><h2>${B.title}</h2><p>${B.ask}</p></div>`+B.rows.map(r=>{const p=F.P[r.who],x=S.board[r.who]||{},op=UI.open==='pr:'+r.who;
    return `<div class="sfbrow"><div class="sfbh">${face(r.who,44)}<b>${p?p.name:''}</b></div><div class="sfcols">${B.cols.map(c=>`<button type="button" class="sfchip ${x.c===c.id?'on':''}" aria-pressed="${x.c===c.id}" data-sf="col" ${data({w:r.who,c:c.id})} ${S.brdOk?'disabled':''}>${c.t}</button>`).join('')}</div>
    <div class="btns">${btn('proofs',held(x.p)?'หลักฐาน: '+F.C[x.p].t:'แนบหลักฐาน',S.brdOk?'':'ไม่ใช้เวลา',data({w:r.who}),held(x.p)?'on':'',S.brdOk||!S.clues.length)}${op?`<div class="sfpick">${S.clues.map(c=>btn('proof',F.C[c].t,KN[F.C[c].k],data({w:r.who,c}))).join('')}</div>`:''}</div></div>`}).join('')+
   cards('board')+(S.brdOk?`<p class="empty">กระดานครบแล้ว</p>`:`<div class="btns">${btn('check','ตรวจกระดาน',full?dur(B.min)+' · บอกแค่ว่าถูกกี่คน':S.clues.length?'ต้องวางทุกคนและแนบหลักฐานก่อน':'ยังไม่มีหลักฐาน','', '',!full)}</div>`)+
   (S.brdN?`<p class="empty">ตรวจไปแล้ว ${S.brdN} ครั้ง</p>`:'')}
function vConcl(){const C=F.concl,last=S.ph==='last';if(!last&&!ok(C.when))return `<div class="card"><h2>สรุป</h2><p>${C.why||'ยังสรุปไม่ได้'}</p></div>`;
  const slot=k=>{const sl=C.slots.find(x=>x.id===k);if(!sl)return '';const o=slotOk(sl);return `<button type="button" class="slotb ${o?'':'blank'}" data-sf="slot" data-k="${esc(k)}">${o?o.t:sl.t}</button>`};
  let h=`<div class="card concl"><p class="sent">${String(C.sent).replace(/\{(\w+)\}/g,(m,k)=>slot(k))}</p></div>`;
  const sl=C.slots.find(x=>'sl:'+x.id===UI.open);
  if(sl){const o=opts(sl);h+=`<div class="sfpick"><h3>${sl.t}</h3><div class="btns">${o.map(x=>btn('opt',x.t,'',data({k:sl.id,v:x.v}),S.concl[sl.id]===x.v?'on':'')).join('')||'<p class="empty">ยังไม่มีหลักฐานที่พูดถึงเรื่องนี้</p>'}${o.length&&o.length<sl.opts.length?'<p class="empty">ยังมีคำที่ไม่มีหลักฐานในมือพูดถึง</p>':''}</div></div>`}
  const can=canSubmit();
  return h+`<h3>${W('give','จะเอาความจริงไปให้ใคร')}</h3><div class="btns">${C.choices.map(c=>{const w=!ok(c.when);return btn('submit',c.l,w?val(c.why)||'ตอนนี้เลือกไม่ได้':!can?'เติมประโยคให้ครบก่อน':(c.s?val(c.s)+' · ':'')+'จบแฟ้มคืนนี้',data({id:c.id}),'',w||!can)}).join('')}</div>`}

// ---------- วาด: หน้าจอ ----------
const leave=()=>`<div class="btns" style="margin-top:14px">${btn('close','ออกจากแฟ้ม','เซฟไว้แล้ว')}</div>`;
function chatHtml(c){return `<div class="chat"><div class="chathead"><b>${c.group}</b></div><div class="msgs">${c.ms.map(m=>`<div class="msg"><i class="ini">${esc([...String(m[0])][0])}</i><div><b>${m[0]}</b><p>${m[1]}</p></div><time>${m[2]||''}</time></div>`).join('')}</div></div>`}
function vNode(){const n=F.N[S.node],who=n.who&&F.P[n.who]?n.who:null;if(n.mg)return S.last.filter(c=>!c.old).map(c=>cardHtml(c)).join('')+'<div id="sfmg"></div>';
  const tm=n.sec&&S.rt?`<div class="sftimer" role="timer"><b>${n.sec}</b><span>วินาที ตัดสินใจ</span><div class="mgtime"><i style="width:100%"></i></div></div>`:'';
  const body=`<span class="stampmark">${n.stamp||clock(S.m)}</span><h2>${n.title}</h2>${para(val(n.text))}`;
  const free=n.choices.some(c=>!(c.off&&val(c.off)));
  return S.last.filter(c=>!c.old).map(c=>cardHtml(c)).join('')+(who?`<div class="talk">${face(who,96)}<div class="card" style="flex:1;margin:0">${body}</div></div>`:`<div class="card">${body}</div>`)+(n.chat?chatHtml(typeof n.chat==='function'?safe(()=>n.chat(S),{group:'',ms:[]}):n.chat):'')+tm+
    `<div class="btns">${n.choices.map((c,i)=>{const off=c.off&&val(c.off);return btn('pick',c.l,off||((c.s?val(c.s)+' · ':'')+dur(c.min)),data({i}),'',!!off)}).join('')}${free?'':btn('skip','ไปต่อ','ไม่ใช้เวลา')}</div>`}
function vIntro(){const m=meta(id);return `<div class="card hook"><span class="stampmark">${m.no}</span><h2>${m.title}</h2>${(F.intro||[]).map(p=>`<p>${p}</p>`).join('')}</div>
  ${F.rt?`<div class="card sfrule"><h2>คืนนี้นาฬิกาเดินจริง</h2><p>เวลาในเรื่องเดินไปเองระหว่างที่คุณคิด ทุกปุ่มบอกว่าจะเสียอีกกี่นาที ตอนมีข้อความใหม่ นาฬิกาหยุดให้อ่านก่อนครู่หนึ่ง และหยุดเมื่อพับจอหรือออกจากแฟ้ม</p></div>`:''}
  <div class="btns">${btn('begin',W('begin','เข้าเวร'),clock(F.clock.start)+(unlocked()?'':' · '+PRICE),'','primary big')}${F.rt?btn('begincalm','เล่นแบบไม่จับเวลา','เวลาเดินเฉพาะตอนกดปุ่ม · ตอนจบได้ครบเหมือนกัน'):''}</div>`}
function vGate(){const lock=window.SUP&&SUP.lockHtml?safe(()=>SUP.lockHtml(id),''):'';
  return `<div class="card dark"><h2>เล่นฟรีถึงตรงนี้</h2><p>เซฟไว้แล้ว ปลดล็อกแล้วเล่นต่อจากตรงนี้ได้ทันที</p></div>`+
    (lock||`<div class="card"><p>ระบบปลดล็อกโหลดไม่สำเร็จ ลองเปิดหน้านี้ใหม่อีกครั้ง เซฟของคุณยังอยู่</p></div>`)}
function vLast(){return S.last.map(c=>cardHtml(c)).join('')+`<div class="card dark"><span class="stampmark">${clock(S.m)}</span><h2>${W('last','หมดเวร')}</h2><p>${W('lastText','เวลาหมดแล้ว สรุปได้อีกครั้งเดียวด้วยสิ่งที่มีอยู่ในมือ หรือส่งเวรไปโดยไม่พูดอะไร')}</p></div>`+
  vConcl()+`<div class="btns" style="margin-top:8px">${btn('timeout',W('timeout','ส่งเวรโดยไม่สรุป'),'จบแฟ้มคืนนี้')}</div><h3>หลักฐานในมือ</h3>${vClues()}`}
function vEnd(){const E=F.ENDS[S.end],keys=Object.keys(F.ENDS),got=endsOf(id);
  return S.last.map(c=>cardHtml(c)).join('')+`<div class="card"><span class="stampmark">ปิดแฟ้ม</span><p class="delta">ตอนจบของคุณ</p><p class="endtitle">${E[0]}</p>${para(val(E[1]))}</div>${F.after?safe(()=>F.after(S),''):''}
  <h3>ตอนจบที่เจอแล้ว ${keys.filter(k=>got.includes(k)).length}/${keys.length}</h3><div class="ends">${keys.map(k=>{const f=got.includes(k);return `<div class="endc ${f?'on':''}"><b>${f?F.ENDS[k][0]:'???'}</b><span>${f?'เจอแล้ว':(F.hints||{})[k]||'ยังไม่เคยเจอ'}</span></div>`}).join('')}</div>
  <div class="btns" style="margin-top:12px">${btn('replay','เล่นแฟ้มนี้อีกรอบ','ตอนจบที่เจอแล้วยังอยู่','','primary')}${btn('close','ออกจากแฟ้ม','กลับไปที่เดิม')}</div>${window.GRP&&GRP.on&&GRP.endCard?safe(()=>GRP.endCard('low'),''):''}`}
// การ์ดของ support.js บนชั้น: ผู้สนับสนุนเห็นรหัสของตัวเองเสมอ คนที่ยังไม่ถึงเงื่อนไขมีช่อง "มีรหัสแล้ว"
const supCard=()=>window.SUP&&SUP.lockHtml?safe(()=>SUP.lockHtml('f1'),''):'';
function vShelf(){const av=available();return Object.keys(META).map(i=>{const m=meta(i),s=LS.get('dormcase_s'+i),n=endsOf(i).length,can=canOpen(i);
  const cv=META[i].cover;return `<div class="card ${cv?'sfcov':''}">${cv?`<div class="sfimg" style="background-image:url(${src('bg/'+cv+'.png')})"><b>${m.no} · ${META[i].tag}</b></div>`:`<span class="stampmark">${m.no}</span>`}<h2>${m.title}</h2><p>${m.blurb}</p><p class="delta">${can?(unlocked()?'ปลดล็อกแล้ว':PRICE):'เปิดหลังเล่นตอนที่ 1 จบ'}${n?' · ตอนจบที่เจอแล้ว '+n+' แบบ':''}</p></div>`+
    (can?`<div class="btns" style="margin-bottom:14px">${btn('file',s&&s.end?'ดูตอนจบ':s?'เล่นต่อ':'เปิดแฟ้ม','',data({id:i}),'primary')}</div>`:'')}).join('')+
  (unlocked()||!av?supCard():'')+`<div class="btns">${btn('close','กลับ','')}</div>`}

function nav(show){const el=$('nav');let d=el.querySelector('.sfnav');if(!d){d=document.createElement('div');d.className='sfnav';el.appendChild(d)}
  el.style.display=show?'':'none';if(!show){d.innerHTML='';return}
  const nu=S.clues.length-S.seenC;d.innerHTML=(F.rt?'<div class="sfclk"></div>':'')+TABS.map(([k,l])=>`<button type="button" data-sf="tab" data-k="${k}" aria-current="${S.tab===k}">${l}${k==='clues'&&nu>0?`<span class="badge">${nu}</span>`:''}</button>`).join('')}
function statsHtml(){return `<div class="stat"><span>เวลา</span><b>${clock(S.m)}</b></div><div class="stat"><span>${val(MET().name)}</span><b>${S.trust}${MET().unit||''}</b><div class="bar ${S.trust<(MET().low||25)?'low':''}"><i style="width:${S.trust}%"></i></div></div>`}
function statFx(){const el=document.querySelectorAll('#stats .stat')[1];if(el&&ST0!=null&&S.trust!==ST0){const d=S.trust-ST0;el.dataset.d=(d>0?'+':'−')+Math.abs(d);el.classList.add(d>0?'gup':'gdn')}ST0=el?S.trust:null}
function sceneNow(){if(!F||!S)return{id:'ward',night:true};const home=(F.places&&F.places[0]&&F.places[0].scene)||'ward';let s=S.scene||home;
  if(S.ph==='node'&&F.N[S.node]&&!gated())s=F.N[S.node].scene||s;if(S.ph==='intro'||S.ph==='end')s=(S.ph==='end'&&F.ENDS[S.end]&&(F.ENDS[S.end][2]||{}).scene)||home;
  const h=S.m%1440;return{id:s,night:h<360||h>=1080}}
const gated=()=>!!(S&&S.g&&!unlocked());
function ambient(sc,inGame){safe(()=>window.SFX&&SFX.ambient({scene:sc.id,night:sc.night,open:false,on:inGame,heat:0,tense:inGame&&(S.ph==='node'||hot())}))}

function render(){if(!on)return;
  if(mgC&&S&&S.ph==='node'&&S.node===mgNode&&$('sfmg')&&$('sfmg').firstChild&&!gated())return;mgC=null;
  [...document.body.classList].forEach(c=>{if(c==='phone'||c.startsWith('skin-'))document.body.classList.remove(c)});document.body.classList.add('sf-on');
  // แผ่นด้านล่าง (#sheet) เป็นของ game.js เช่นปุ่มติดต่อทีมงานบนการ์ดปลดล็อก ไม่ลบที่นี่
  if(window.__game&&__game.head)__game.head('แฟ้มลับ');else document.querySelector('h1').textContent='แฟ้มลับ';
  let html='',chip='แฟ้มลับ',pips='',stats='',tabs=false,scr='shelf';
  if(id&&!F){scr='load';const m=meta(id);chip=loadErr?'เปิดแฟ้มไม่ได้':'กำลังเปิดแฟ้ม';
    html=`<div class="card"><span class="stampmark">${m.no}</span><h2>${m.title}</h2><p>${loadErr?'โหลดแฟ้มไม่สำเร็จ สัญญาณอาจหลุดไปชั่วครู่ เซฟของคุณยังอยู่':'กำลังเปิดแฟ้ม…'}</p></div>`+(loadErr?`<div class="btns">${btn('retry','ลองใหม่','โหลดแฟ้มอีกครั้ง','','primary')}</div>`:'')+leave()}
  else if(!id)html=vShelf();
  else{const g=gated();scr=g?'gate':S.ph+':'+(S.node||'');
    chip=S.ph==='intro'?meta(id).title:clock(S.m);
    if(S.ph!=='intro'&&S.ph!=='end'&&!g){stats=statsHtml();pips=pipsHtml()}
    if(g){html=vGate()+leave();stat('gate.'+id)}
    else if(S.ph==='intro')html=vIntro()+leave();
    else if(S.ph==='node')html=vNode()+leave();
    else if(S.ph==='last')html=vLast()+leave();
    else if(S.ph==='end'){// บันทึกตอนจบเมื่อผู้เล่นได้เห็นจริง (หลังประตู)
      const a=endsOf(id);if(!a.includes(S.end)){a.push(S.end);LS.set(skey()+'_ends',a)}
      if(endStat!==id+S.end){endStat=id+S.end;stat('end.'+id+'.'+S.end)}html=vEnd()}
    else{tabs=true;html=(S.last.some(c=>c.where==='top')?cards('top'):'')+({places:vPlaces,people:vPeople,clues:vClues,board:vBoard,concl:vConcl}[S.tab])()+leave();
      if(S.tab==='clues'&&S.seenC!==S.clues.length){S.seenC=S.clues.length;save()}}}
  $('chip').textContent=chip;$('pips').innerHTML=pips;$('stats').innerHTML=stats;if(stats)statFx();else ST0=null;
  nav(tabs);const m=$('main');m.innerHTML=html;grace(scr);live();clk();
  if(S&&S.ph==='node'&&!gated()&&F.N[S.node].mg&&$('sfmg'))mountMg(F.N[S.node]);
  const vk=scr+'|'+(S?S.tab+S.sel:''),same=vk===VK,first=!VK;VK=vk;clearTimeout(VT);m.classList.remove('enter');
  if(!same&&!first&&!CALM){void m.offsetWidth;m.classList.add('enter');VT=setTimeout(()=>m.classList.remove('enter'),420)}
  // เปลี่ยนหน้าจอ (ฉากเหตุการณ์ ประตู ตอนจบ) เริ่มจากบนสุด นอกนั้นตำแหน่งเลื่อนอยู่ที่เดิม เลื่อนแค่พอให้เห็นผลที่เพิ่งได้
  if(scr!==SCR){SCR=scr;scrollTo(0,0)}else if(fresh_){const r=m.querySelector('[data-sfres]');if(r)r.scrollIntoView({block:'nearest'})}
  fresh_=false;
  document.body.classList.toggle('sf-hot',hot());const sc=sceneNow();safe(()=>window.drawScene($('cv').getContext('2d'),sc.id,0,sc.night,2));ambient(sc,!!(F&&S&&!['intro','end'].includes(S.ph)))}

// ---------- เวลาเดินจริง (F.rt = {ms ต่อนาทีในเรื่อง}) ----------
// หยุดเมื่อ: พับจอ ออกจากแฟ้ม เปิดแผ่นอื่นทับ อยู่ในมินิเกม หรือยังอยู่ในช่วงเวลาอ่าน (ตามความยาวข้อความใหม่) · ทดสอบเร่งด้วย window.__sfT
const pipsHtml=()=>{const left=F.clock.end-S.m;return `<span class="cd">เหลือ ${F.rt?left+' นาที':Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' ชม.'}</span>`};
const hot=()=>!!(F&&F.rt&&S&&S.ph!=='end'&&S.ph!=='intro'&&F.clock.end-S.m<=(F.rt.hot||10)&&!(F.rt.cool&&ok(F.rt.cool)));
let acc=0,rd=0,tLast=0,nLeft=0,nNode='',auto=-1e9,seenTxt='',lvN=0,lvT=0;
const covered=()=>{const s=$('sheet');return !!(s&&s.innerHTML&&s.getClientRects().length)||!!document.querySelector('#accbox,#supmodal')};
// ให้เวลาอ่านเฉพาะข้อความที่เพิ่งขึ้น: โหนดใหม่ หรือการ์ดผลใหม่
function grace(scr){if(!F||!F.rt||!S)return;const n=S.ph==='node'?F.N[S.node]:null,k=scr+'|'+JSON.stringify(S.last.map(c=>[c.k,c.p,c.t,c.id,c.i,c.c,c.node]));
  if(!n)nNode='';else if(nNode!==S.node){nNode=S.node;nLeft=n.sec||0}
  if(k===seenTxt)return;seenTxt=k;const len=x=>String((cardData(x)||{}).text||'').length+(x.got||[]).reduce((q,g)=>q+(F.C[g]?String(F.C[g].d).length:0),0);
  let c=S.last.filter(x=>!n||!x.old).reduce((a,x)=>a+len(x),0);if(n)c+=String(val(n.text)||'').length+(n.chat?120:0);
  rd=c?Math.min(45,1.2+c/15):0}
function clk(){const el=document.querySelector('.sfclk');if(!el||!S)return;const T=F.clock.end-F.clock.start,l=F.clock.end-S.m;
  el.innerHTML=`<i style="width:${(l/T*100).toFixed(1)}%"></i><b>${clock(S.m)}</b><span>${rd>0&&S.rt?'นาฬิกาหยุดให้อ่าน':'เหลือ '+l+' นาที'}</span>`;el.classList.toggle('rd',rd>0&&!!S.rt)}
function tick(){const t=performance.now(),dt=Math.min(1000,t-tLast)/1000*(+window.__sfT||1);tLast=t;if(!on||!F||!S||document.hidden)return;lvTick(dt);
  if(!F.rt||!S.rt||gated()||mgC||covered()||(S.ph!=='play'&&S.ph!=='node'))return;
  if(rd>0){rd-=dt;if(rd<=0){rd=0;clk()}return}
  if(S.ph==='node'){const n=F.N[S.node];if(!n||!n.sec)return;nLeft-=dt;const e=document.querySelector('.sftimer');
    if(e){e.querySelector('b').textContent=Math.max(0,Math.ceil(nLeft));e.querySelector('i').style.width=Math.max(0,nLeft/n.sec*100).toFixed(1)+'%';e.classList.toggle('low',nLeft<n.sec*.4)}
    if(nLeft<=0){auto=performance.now();sfx('bad');pickNode(n.to||0);save();render()}return}
  acc+=dt*1000;if(acc<F.rt.ms)return;acc=0;pass(1);
  if(dueEvent()||S.m>=F.clock.end){auto=performance.now();S.last=[];UI={};sfx('ring');advance();save();render();return}
  save();$('chip').textContent=clock(S.m);$('pips').innerHTML=pipsHtml();$('stats').innerHTML=statsHtml();ST0=S.trust;clk();document.body.classList.toggle('sf-hot',hot());if(hot())sfx('tick')}
setInterval(tick,200);
// แชตไลฟ์ลอยบนภาพ (F.live = {on,viewers,lines,fast}) เป็นบรรยากาศล้วน ไม่มีหลักฐานที่หาที่อื่นไม่ได้
const lvOn=()=>!!(on&&F&&F.live&&S&&!gated()&&!['intro','end'].includes(S.ph)&&ok(F.live.on));
function live(){const sc=$('scene');if(!sc)return;let d=sc.querySelector('.sflive');if(!lvOn()){if(d)d.remove();return}
  if(!d){d=document.createElement('div');d.className='sflive';d.setAttribute('aria-hidden','true');d.innerHTML='<p class="lvh"><b>LIVE</b><span></span></p><div></div>';sc.appendChild(d);for(let i=0;i<3;i++)lvAdd(d)}
  d.querySelector('span').textContent=(+val(F.live.viewers)||0).toLocaleString()+' คนดู'}
function lvAdd(d){const L=safe(()=>F.live.lines(S),[]);if(!L.length)return;const x=L[(lvN++*7+S.sd%5)%L.length],b=d.lastChild,p=document.createElement('p');p.innerHTML=`<b>${esc(x[0])}</b> ${esc(x[1])}`;b.appendChild(p);while(b.children.length>4)b.firstChild.remove()}
function lvTick(dt){const d=document.querySelector('.sflive');if(!d)return;lvT-=dt;if(lvT>0)return;lvT=(CALM?4:1.3+Math.random()*1.7)/(F.live.fast&&ok(F.live.fast)?2.4:1);lvAdd(d)}

// ---------- เปิด ปิด โหลด ----------
function remember(){try{if(on)sessionStorage.setItem('dormcase_sfon',id||'shelf');else sessionStorage.removeItem('dormcase_sfon')}catch(e){}}
function boot(){sync();F=file(id);S=revive(LS.get(skey()));UI={};ST0=null;mgC=null;acc=0;rd=0;seenTxt='';nNode='';
  if(window.preScenes)safe(()=>preScenes([...new Set([...(F.places||[]).map(p=>p.scene),...Object.values(F.N||{}).map(n=>n.scene)].filter(Boolean))]));
  save();stat('open.'+id);render()}
function load(){loadErr=false;const want=id;if(file(want))return boot();render();
  // หน้าสำรองรวมภาพของแฟ้มไว้ในไฟล์เดียว (window.XSRC จาก build_artifact.py) โหลดก่อน พลาดก็เล่นต่อได้
  const x=window.XSRC&&XSRC[want];if(x&&!(window.XGOT||{})[want]){const e=document.createElement('script');e.src=x;e.onload=e.onerror=()=>{(window.XGOT=window.XGOT||{})[want]=1;if(on&&id===want&&!F)load()};document.body.appendChild(e);return}
  const el=document.createElement('script');el.src=META[want].src+(tries?'?r='+tries:'');
  el.onload=()=>{if(!on||id!==want||F)return;if(file(want))boot();else{loadErr=true;tries++;render()}};
  el.onerror=()=>{el.remove();if(!on||id!==want||F)return;loadErr=true;tries++;render()};document.body.appendChild(el)}
function sync(){if(window.SUP){SUP.onChange=()=>{if(on)render()};safe(()=>SUP.sync&&SUP.sync())}}
// ชั้นแฟ้มเปิดได้เสมอ (ไว้กรอกรหัส) ตัวแฟ้มเปิดได้เมื่อ canOpen
function open(i){if(!on)back={y:scrollY}
  mgC=null;on=true;F=null;S=null;id=META[i]&&canOpen(i)?i:null;VK='';SCR='';loadErr=false;sync();remember();if(id)load();else render()}
function close(){if(!on)return;on=false;F=null;S=null;id=null;remember();
  document.body.classList.remove('sf-on','sf-hot');{const l=document.querySelector('.sflive');if(l)l.remove()}mgC=null;const d=$('nav').querySelector('.sfnav');if(d)d.remove();$('main').classList.remove('enter');
  safe(()=>window.SFX&&SFX.ambient({on:false}));
  if(window.__game)__game.render();scrollTo(0,back.y)}
function menuBtn(){if(!available())return `<button type="button" class="sfteaser" data-sf="shelf">แฟ้มลับ: เรื่องของคนในหอ เปิดหลังเล่นตอนที่ 1 จบ<small>มีรหัสแล้ว แตะตรงนี้</small></button>`;
  stat('see.menu');return `<div class="btns" style="margin-bottom:12px">${btn('shelf','แฟ้มลับหอจันทร์แรม',unlocked()?'ปลดล็อกแล้ว':PRICE)}</div>`}
// แฟ้มที่ชวนเปิด: แฟ้มแรกที่ยังไม่เคยจบ (เล่นครบแล้วกลับไปแฟ้มแรก)
const nextFile=()=>Object.keys(META).find(i=>!endsOf(i).length)||'f1';
function endCard(ep){if(!available())return '';stat('see.end');const i=nextFile(),m=meta(i),O=Object.keys(META).filter(x=>x!==i);
  if(ep!=='s1')return `<div class="btns" style="margin-bottom:12px">${btn('open','แฟ้มลับ: '+m.title,unlocked()?'เปิดแฟ้ม':PRICE,data({id:i}))}</div>`;
  return `<div class="card dark"><h2>${m.no}: ${m.title}</h2><p>${m.hook}</p><p class="delta">${unlocked()?'ปลดล็อกแล้ว':PRICE}</p></div><div class="btns" style="margin-bottom:12px">${btn('open','เปิด'+m.no,'',data({id:i}),'primary')}${O.map(x=>btn('open',meta(x).no+': '+meta(x).title,META[x].tag||'',data({id:x}))).join('')}</div>`}

// ---------- คลิก ----------
const DO={
  shelf:()=>open(),open:d=>open(d.id),file:d=>{if(META[d.id]&&canOpen(d.id)){id=d.id;F=null;remember();load()}},close,retry:()=>load(),
  begin:()=>{if(S.ph!=='intro')return;S.last=[];S.rt=F.rt?1:0;advance()},
  begincalm:()=>{if(S.ph!=='intro')return;S.last=[];S.rt=0;advance()},
  replay:()=>{if(S.ph!=='end')return;S=freshS();seenTxt='';UI={};ST0=null;endStat=''},
  tab:d=>{if(S.ph!=='play')return;S.tab=d.k;UI={};S.last=S.last.filter(c=>c.where!=='top');if(d.k==='people')S.sel=null},
  look:d=>{const p=F.places.find(x=>x.id===d.id);if(S.ph!=='play'||!p||!ok(p.when))return;const i=S.step[p.id]||0,s=p.steps[i];if(!s||!needOk(s)||!ok(s.when)||(p.hide&&!ok(p.hide)))return;
    UI={};S.step[p.id]=i+(s.again?0:1);S.scene=p.scene;act(s.min,{k:'pl',id:p.id,i,where:'pl:'+p.id},s.fx)},
  wait:()=>{if(S.ph!=='play'||!F.rt)return;UI={};S.last=[];pass(3);advance()},
  reread:d=>{UI.open=UI.open===d.k?null:d.k},
  who:d=>{const p=F.P[d.p];if(!p||why(p))return;S.sel=d.p;S.scene=p.scene||S.scene;UI={};S.last=S.last.filter(c=>c.where!=='top')},
  whoback:()=>{S.sel=null;UI={}},
  ask:d=>{const p=F.P[d.p];if(S.ph!=='play'||!p||why(p))return;const t=topics(p).find(x=>x.id===d.t);if(!t||S.asked[d.p+'.'+t.id])return;
    S.asked[d.p+'.'+t.id]=1;UI={};S.scene=p.scene||S.scene;act(t.min,{k:'t',p:d.p,t:t.id,where:'p:'+d.p},t.fx)},
  again:d=>{if(S.asked[d.p+'.'+d.t]){S.last=[{k:'t',p:d.p,t:d.t,where:'p:'+d.p}];fresh_=true}},
  showlist:()=>{UI.open=UI.open==='show'?null:'show'},
  show:d=>{const p=F.P[d.p];if(S.ph!=='play'||!p||why(p)||!held(d.c))return;const x=(p.show||{})[d.c],key=d.p+'#'+d.c,card={k:'s',p:d.p,c:d.c,where:'p:'+d.p};UI={};
    if(S.asked[key]){S.last=[card];fresh_=true;return}S.asked[key]=1;act(showCost(p),card,x&&x.fx)},
  pick:d=>{if(S.ph==='node'&&!gated()){UI={};pickNode(+d.i)}},
  skip:()=>{if(S.ph==='node'&&!gated()){if(F.gate&&S.node===F.gate.node)S.g=1;advance()}},
  col:d=>{if(!S.brdOk){S.board[d.w]={...S.board[d.w],c:d.c};S.last=S.last.filter(c=>c.where!=='board')}},
  proofs:d=>{UI.open=UI.open==='pr:'+d.w?null:'pr:'+d.w},
  proof:d=>{if(!S.brdOk&&held(d.c)){S.board[d.w]={...S.board[d.w],p:d.c};UI={};S.last=S.last.filter(c=>c.where!=='board')}},
  check:()=>{if(S.ph==='play'){UI={};checkBoard()}},
  slot:d=>{UI.open=UI.open==='sl:'+d.k?null:'sl:'+d.k},
  opt:d=>{S.concl[d.k]=d.v;UI={}},
  submit:d=>{if(!gated())submit(d.id)},
  timeout:()=>{if(S.ph==='last'&&!gated()){S.last=[];finish(TO())}}
};
const OUT=new Set(['shelf','open','file','close','retry']);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-sf]');if(!b||b.disabled)return;const d=b.dataset,f=DO[d.sf];if(!f)return;
  ev.preventDefault();safe(()=>{SFX.unlock();SFX.play('click')});
  if(OUT.has(d.sf))return f(d);if(!on||!F||!S)return;
  // หน้าเพิ่งเปลี่ยนเองเพราะเวลา: ไม่นับการแตะที่ตั้งใจกดปุ่มเดิม
  if(performance.now()-auto<450)return;f(d);save();render()});
// กลับมาที่หน้านี้ระหว่างอ่านแฟ้ม: เช็กสถานะผู้สนับสนุนอีกครั้ง (support.js เว้นช่วงเอง)
document.addEventListener('visibilitychange',()=>{if(on&&F&&!document.hidden)sync()});
// โหลดหน้าใหม่ระหว่างเปิดแฟ้ม (เช่นสลับไปแอปธนาคารแล้วกลับมา): กลับเข้าแฟ้มที่เดิม
document.addEventListener('DOMContentLoaded',()=>{let v=null;try{v=sessionStorage.getItem('dormcase_sfon')}catch(e){}if(v)open(v)});
if(window.SUP)SUP.onChange=()=>{if(on)render()};

window.SF={get on(){return on},get S(){return S},get mg(){return mgC},get clock(){return{rd,acc,left:nLeft}},menuBtn,endCard,open,close,render,scene:sceneNow};
})();
