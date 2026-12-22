// node tests/sf1.js  ตรวจเนื้อแฟ้มลับที่ 1: รูปแบบข้อมูล เส้นทางทุกตอนจบ หลักฐานเก็บได้ครบ เล่นสุ่มไม่ค้าง และคำต้องห้าม
const fs=require('fs'),path=require('path'),vm=require('vm');
const DIR=path.join(__dirname,'..'),SRC=fs.readFileSync(path.join(DIR,'sf1.js'),'utf8');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(SRC,ctx,{filename:'sf1.js'});
const F=ctx.window.SFILES.f1;
let bad=0;const t=(name,cond,info)=>{if(!cond)bad++;console.log((cond?'ok   ':'FAIL ')+name+(info?'  '+info:''))};
const arr=x=>[].concat(x||[]),clock=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');

// ---------- ตัวจำลองตามสัญญาใน FILES.md ----------
const fresh=()=>({m:F.clock.start,trust:F.start.trust,clues:[],flags:{},asked:{},step:{},node:null,seen:{},board:{},brdN:0,brdOk:0,concl:{},end:null,ph:'intro',g:0});
const has=(S,c)=>S.clues.includes(c),need=(S,x)=>arr(x.need).every(c=>has(S,c))&&(!x.any||arr(x.any).some(c=>has(S,c))),when=(S,f)=>!f||!!f(S);
function apply(S,fx){if(!fx)return;if(fx.trust)S.trust=Math.max(0,Math.min(100,S.trust+fx.trust));arr(fx.clue).forEach(c=>{if(!has(S,c))S.clues.push(c)});arr(fx.flag).forEach(k=>S.flags[k]=1);if(fx.end)S.end=fx.end}
const finish=(S,e)=>{S.end=e;S.ph='end';S.node=null};
function advance(S){if(S.end)return finish(S,S.end);
  const e=F.events.map((e,i)=>({e,i,at:e.at!=null?e.at:S.m})).filter(x=>!S.seen[x.e.id]&&(x.e.at==null||S.m>=x.e.at)&&when(S,x.e.when)).sort((a,b)=>a.at-b.at||a.i-b.i)[0];
  if(e){S.seen[e.e.id]=1;S.node=e.e.node;S.ph='node';return}S.node=null;S.ph=S.m>=F.clock.end?'last':'play'}
const pass=(S,m)=>S.m=Math.min(F.clock.end,S.m+(m||0));
const act=(S,min,fx)=>{pass(S,min);apply(S,fx);advance(S)};
const must=(c,m)=>{if(!c)throw new Error(m)};
const person=(S,p)=>{must(S.ph==='play','ไม่ได้อยู่ช่วงเล่นอิสระ ('+S.ph+' '+S.node+') ตอนคุย '+p);must(!F.P[p].avail||F.P[p].avail(S),'ยังคุยกับ '+p+' ไม่ได้')};
const showCost=p=>Math.max(0,...Object.values(F.P[p].show||{}).map(x=>x.min||0))||10;
const DO={
  begin:S=>{must(S.ph==='intro','begin');advance(S)},
  pick:(S,i,node)=>{must(S.ph==='node','ไม่มีฉาก (คาดว่า '+node+') ที่ '+clock(S.m));must(!node||S.node===node,'คาดฉาก '+node+' ได้ '+S.node);
    const c=F.N[S.node].choices[i];must(c&&!(c.off&&c.off(S)),'ตัวเลือกใช้ไม่ได้');pass(S,c.min);apply(S,c.fx);if(c.end||S.end)return finish(S,c.end||S.end);if(c.go){S.node=c.go;return}advance(S)},
  ask:(S,p,id)=>{person(S,p);const q=F.P[p].topics.find(x=>x.id===id);must(q&&need(S,q)&&when(S,q.when),'คำถามไม่เปิด '+p+'.'+id);must(!S.asked[p+'.'+id],'ถามซ้ำ '+p+'.'+id);S.asked[p+'.'+id]=1;act(S,q.min,q.fx)},
  show:(S,p,c)=>{person(S,p);must(has(S,c),'ไม่มีหลักฐาน '+c);must(!S.asked[p+'#'+c],'ยื่นซ้ำ');S.asked[p+'#'+c]=1;const x=(F.P[p].show||{})[c];act(S,showCost(p),x&&x.fx)},
  go:(S,id)=>{must(S.ph==='play','ไม่ได้อยู่ช่วงเล่นอิสระ ('+S.node+') ตอนไป '+id);const p=F.places.find(x=>x.id===id),i=S.step[id]||0,s=p.steps[i];must(when(S,p.when)&&s&&need(S,s),'ไป '+id+' ไม่ได้');S.step[id]=i+1;act(S,s.min,s.fx)},
  board:(S,map)=>{const B=F.board;must(S.ph==='play'&&!S.brdOk&&when(S,B.when),'กระดานยังใช้ไม่ได้');B.rows.forEach(r=>must(map[r.who]&&has(S,map[r.who][1]),'กระดานไม่ครบ '+r.who));
    pass(S,B.min);S.brdN++;S.board=map;if(B.rows.every(r=>map[r.who][0]===r.ans&&arr(r.proof).includes(map[r.who][1]))){S.brdOk=1;apply(S,B.fx)}advance(S)},
  concl:(S,ans,cid)=>{must(S.ph==='last'||(S.ph==='play'&&when(S,F.concl.when)),'สรุปไม่ได้ ('+S.ph+')');const c=F.concl.choices.find(x=>x.id===cid);must(c&&when(S,c.when),'เลือก '+cid+' ไม่ได้');
    const sc={n:0,ok:{}};F.concl.slots.forEach(sl=>{const o=sl.opts.filter(o=>!o.from||o.from.some(x=>has(S,x))).find(o=>o.v===ans[sl.id]);must(o||S.ph==='last','ช่อง '+sl.id+' ไม่มีตัวเลือก '+ans[sl.id]);if(o)S.concl[sl.id]=o.v;const y=!!o&&o.v===sl.ans;sc.ok[sl.id]=y;if(y)sc.n++});finish(S,F.end(S,sc,cid))},
  timeout:S=>{must(S.ph==='last','ยังไม่หมดเวลา');finish(S,F.timeout)}
};
function run(steps){const S=fresh(),log=[];for(const [a,...x] of steps){const m=S.m;DO[a](S,...x);log.push({a,x,from:m,to:S.m})}return{S,log}}

// ---------- รูปแบบและการอ้างอิง ----------
const scenes=['h_ward','h_desk','h_med','h_room7','h_stair','h_lobby','h_park','h_linen','h_doc'],ports=['tai','da','phop','piak','nid','chuen','mint'];
const errs=[],C=F.C,clueRef=(c,w)=>{if(!C[c])errs.push(w+': ไม่มีหลักฐาน '+c)},fxRef=(fx,w)=>{if(!fx)return;Object.keys(fx).forEach(k=>{if(!['trust','clue','flag','end'].includes(k))errs.push(w+': fx '+k)});arr(fx.clue).forEach(c=>clueRef(c,w));if(fx.end&&!F.ENDS[fx.end])errs.push(w+': end '+fx.end)};
const sc=(s,w)=>{if(!scenes.includes(s))errs.push(w+': ฉาก '+s)},mins=(m,w)=>{if(m!=null&&!(m>=0&&m<=60))errs.push(w+': min '+m)};
const uniq=(a,w)=>{if(new Set(a).size!==a.length)errs.push('id ซ้ำ '+w)};
if(F.id!=='f1'||!F.v||!F.title||!F.blurb||!F.hook||F.who!=='mint'||F.clock.start!==1380||F.clock.end!==1800||!F.intro.length)errs.push('หัวแฟ้ม');
for(const [k,p] of Object.entries(F.P)){if(!ports.includes(p.img))errs.push('รูป '+k);sc(p.scene,k);uniq(p.topics.map(x=>x.id),k);
  p.topics.forEach(q=>{const w=k+'.'+q.id;if(!q.q||!q.a)errs.push(w+' ว่าง');arr(q.need).concat(arr(q.any)).forEach(c=>clueRef(c,w));fxRef(q.fx,w);mins(q.min,w)});
  Object.entries(p.show||{}).forEach(([c,x])=>{clueRef(c,k+' show');fxRef(x.fx,k);mins(x.min,k);if(!x.a)errs.push(k+' show ว่าง')});if(!p.showNo)errs.push(k+' showNo')}
for(const [k,c] of Object.entries(C)){if(!['obj','doc','say'].includes(c.k)||!c.t||!c.d)errs.push('หลักฐาน '+k);
  if(c.doc&&!['slip','bill','notice','receipt','note','news'].includes(c.doc.tpl))errs.push('doc tpl '+k)}
uniq(F.places.map(p=>p.id),'places');F.places.forEach(p=>{sc(p.scene,p.id);p.steps.forEach(s=>{arr(s.need).concat(arr(s.any)).forEach(c=>clueRef(c,p.id));fxRef(s.fx,p.id);mins(s.min,p.id);if(!s.text)errs.push(p.id+' text')})});
uniq(F.events.map(e=>e.id),'events');F.events.forEach(e=>{if(!F.N[e.node])errs.push('event '+e.id)});
for(const [k,n] of Object.entries(F.N)){sc(n.scene,k);if(n.who&&!F.P[n.who])errs.push(k+' who');if(!n.title||!n.choices.length)errs.push(k+' ว่าง');if(!n.choices.some(c=>!c.off))errs.push(k+' ไม่มีตัวเลือกเปิดเสมอ');
  n.choices.forEach(c=>{fxRef(c.fx,k);mins(c.min,k);if(c.go&&!F.N[c.go])errs.push(k+' go '+c.go);if(c.end&&!F.ENDS[c.end])errs.push(k+' end '+c.end)})}
if(!F.N[F.gate.node]||F.gate.node!=='forged'||F.N.forged.choices.some(c=>c.end))errs.push('gate');
F.board.rows.forEach(r=>{if(!F.P[r.who]||!F.board.cols.some(c=>c.id===r.ans)||!r.proof.length)errs.push('board '+r.who);r.proof.forEach(c=>clueRef(c,'board'))});fxRef(F.board.fx,'board');
F.concl.slots.forEach(sl=>{if(!sl.opts.some(o=>o.v===sl.ans))errs.push('slot '+sl.id);if(!F.concl.sent.includes('{'+sl.id+'}'))errs.push('sent '+sl.id);if(!sl.opts.some(o=>!o.from))errs.push('slot ไม่มีตัวเลือกเปิดเสมอ '+sl.id);sl.opts.forEach(o=>arr(o.from).forEach(c=>clueRef(c,sl.id)))});
if(!F.concl.choices.some(c=>!c.when))errs.push('choices ต้องมีทางที่เปิดเสมอ');
const ENDIDS=['best','quiet','hand','goat','cover','late'];
ENDIDS.forEach(e=>{const x=F.ENDS[e];if(!x||!x[0]){errs.push('end '+e);return}(typeof x[1]==='function'?['nid','tai','phop','piak'].map(d=>x[1]({concl:{doer:d},clues:[],flags:{}})):[x[1]]).forEach(tx=>{const n=tx.split('<br><br>').length;if(n<2||n>4)errs.push(e+' ย่อหน้า '+n)});if(!F.hints[e])errs.push('hint '+e)});
t('รูปแบบข้อมูลและการอ้างอิง',!errs.length,errs.slice(0,8).join(' | '));
const nT=Object.values(F.P).map(p=>p.topics.length),nS=F.places.reduce((a,p)=>a+p.steps.length,0);
t('จำนวนตามข้อกำหนด',Object.keys(C).length>=16&&Object.keys(C).length<=22&&F.places.length===9&&F.places.every(p=>p.steps.length>=1&&p.steps.length<=3)&&Object.keys(F.P).length===6&&nT.every(n=>n>=4&&n<=7)&&Object.keys(F.N).length>=9&&Object.keys(F.N).length<=13&&Object.values(C).filter(c=>c.doc).length>=4,
  `หลักฐาน ${Object.keys(C).length} ที่ ${F.places.length} (${nS} ขั้น) หัวข้อ ${nT.join('/')} ฉาก ${Object.keys(F.N).length} เอกสาร ${Object.values(C).filter(c=>c.doc).length}`);
const sum=nS&&F.places.flatMap(p=>p.steps).reduce((a,s)=>a+s.min,0)+Object.values(F.P).flatMap(p=>p.topics).reduce((a,q)=>a+q.min,0)+F.board.min,free=135;
t('เวลารวมของทุกอย่างเกินเวลาที่มี 1.3-1.7 เท่า',(sum+free)/420>=1.3&&(sum+free)/420<=1.7,`ช่วงต้น ${free} + สืบ ${sum} = ${sum+free} นาที = ${((sum+free)/420).toFixed(2)} เท่า (ไม่นับการยื่นหลักฐาน)`);

// ---------- เส้นทางของตอนจบ ----------
// pref: ตัวเลือกที่กดเมื่อมีฉากคั่น (ฉากขึ้นเองตามเวลา ลำดับจึงไม่ต้องเขียนในเส้นทาง)
const PREF={shift:0,bye:0,rounds:0,tea:0,count:0,forged:0,breath:0,fix:2,group:1,bell:0,nidcome:1,daback:0,dawn:0};
function play(steps,pref={}){const S=fresh(),log=[],P={...PREF,...pref};
  const step=(a,x)=>{const m=S.m,node=S.node;DO[a](S,...x);log.push({a,x,node,from:m,to:S.m})};
  const nodes=()=>{while(S.ph==='node'&&!S.end)step('pick',[P[S.node],S.node])};
  step('begin',[]);nodes();
  for(const [a,...x] of steps){if(S.end)break;step(a,x);nodes()}return{S,log}}
const core=[['go','r7'],['go','r7'],['go','ward'],['go','desk'],['go','desk'],['go','med'],['go','med'],['ask','tai','confess'],['ask','phop','er'],['go','linen'],['ask','piak','son']];
const map={tai:['bed9','bp'],phop:['drroom','phopSleep'],piak:['linen','son'],nid:['lobby','receipt'],da:['med','smudge']};
const truth={doer:'da',how:'coat',why:'lawyer',boss:'nid'};
const solve=[...core,['board',map]];
const skip=[...core.slice(0,5),['ask','chuen','sorry'],['ask','chuen','saw'],...core.slice(5),['board',map]];
const routes={
  best:[[...solve,['concl',truth,'chief']]],
  quiet:[[...solve,['concl',truth,'quietda']]],
  hand:[[...solve,['concl',{...truth,boss:'self'},'chief']]],
  goat:[[...solve,['concl',{...truth,doer:'piak'},'chief']]],
  cover:[core.slice(0,2),{fix:0}],
  late:[[['concl',{doer:'none',how:'open',why:'frame',boss:'self'},'chief']]]
};
let bestLog;
for(const [e,r] of Object.entries(routes)){try{const {S,log}=play(...r);if(e==='best')bestLog=log;t('ถึงตอนจบ '+e,S.end===e,`ได้ ${S.end} ที่ ${clock(S.m)} ใช้ ${S.m-F.clock.start} นาที`)}catch(x){t('ถึงตอนจบ '+e,false,x.message)}}
const g=fresh();{DO.begin(g);for(let i=0;i<5;i++)DO.pick(g,0)}t('ด่าน forged ตอน 01:00',g.node==='forged'&&g.m===1500,g.node+' '+clock(g.m));
{const {S}=play(...routes.best);t('เส้นทางดีที่สุดเหลือเวลาอย่างน้อย 45 นาที',F.clock.end-S.m>=45,`เหลือ ${F.clock.end-S.m} นาที`)}
const extra=(name,want,steps,pref)=>{try{const {S}=play(steps,pref);t(name,S.end===want,`ได้ ${S.end} ที่ ${clock(S.m)}`)}catch(x){t(name,false,x.message)}};
extra('ปล่อยกริ่งแล้วยังจบดีที่สุดได้','best',[...skip,['concl',truth,'chief']],{bell:1});
extra('เขียนดินสอไว้: ได้แค่ quiet','quiet',[...solve,['concl',truth,'chief']],{fix:1});
extra('เรียกหมอช้า: ได้แค่ quiet','quiet',[...solve,['concl',truth,'chief']],{breath:1});
{const S=play([]).S;let guard=0;while(S.ph!=='last'&&!S.end&&guard++<80){if(S.ph==='node')DO.pick(S,F.N[S.node].choices.findIndex(c=>!c.end));else{const p=F.places.find(p=>{const s=p.steps[S.step[p.id]||0];return s&&need(S,s)});if(p)DO.go(S,p.id);else{const q=Object.entries(F.P).flatMap(([k,p])=>(!p.avail||p.avail(S))?p.topics.filter(q=>!S.asked[k+'.'+q.id]&&need(S,q)&&when(S,q.when)).map(q=>[k,q.id]):[])[0];DO.ask(S,...q)}}}
  const was=S.ph;if(was==='last')DO.timeout(S);t('ปล่อยจนหกโมงได้ late',was==='last'&&S.end==='late',was+' '+S.end)}

// ---------- เล่นสุ่ม ----------
let seed=12345;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return Math.floor(seed/65536)%n},pickOne=a=>a[rnd(a.length)];
const got=new Set(),ends={};let stuck=0,boom='';const N=4000;
for(let g=0;g<N;g++){const S=fresh();try{DO.begin(S);let n=0;const eager=g%2;
  while(!S.end&&n++<400){
    if(S.ph==='node'){const l=F.N[S.node].choices.map((c,i)=>[c,i]).filter(([c])=>!(c.off&&c.off(S))&&!(c.end&&rnd(10)));if(!l.length){stuck++;break}DO.pick(S,pickOne(l)[1]);}
    else{const acts=[];
      F.places.forEach(p=>{const s=p.steps[S.step[p.id]||0];if(s&&when(S,p.when)&&need(S,s))acts.push(['go',p.id])});
      for(const [k,p] of Object.entries(F.P))if(!p.avail||p.avail(S)){p.topics.forEach(q=>{if(!S.asked[k+'.'+q.id]&&need(S,q)&&when(S,q.when))acts.push(['ask',k,q.id])});if(S.clues.length&&!rnd(4)){const c=pickOne(S.clues);if(!S.asked[k+'#'+c])acts.push(['show',k,c])}}
      if(!S.brdOk&&S.clues.length&&when(S,F.board.when)&&!rnd(12)){const m={};F.board.rows.forEach(r=>{const good=rnd(2)&&r.proof.find(c=>has(S,c));m[r.who]=good?[r.ans,good]:[pickOne(F.board.cols).id,pickOne(S.clues)]});acts.push(['board',m])}
      const last=S.ph==='last';
      if(last||(when(S,F.concl.when)&&!rnd(eager?15:80))){const ans={};F.concl.slots.forEach(sl=>ans[sl.id]=pickOne(sl.opts.filter(o=>!o.from||o.from.some(c=>has(S,c)))).v);
        const ch=pickOne(F.concl.choices.filter(c=>when(S,c.when)));const submit=['concl',ans,ch.id];if(last){acts.length=0;acts.push(submit,['timeout'])}else acts.push(submit,submit)}
      if(!acts.length){stuck++;break}const [a,...x]=pickOne(acts);DO[a](S,...x)}
    S.clues.forEach(c=>got.add(c))}
  if(!S.end)stuck++;else ends[S.end]=(ends[S.end]||0)+1}catch(x){boom=x.message;stuck++}}
t(`เล่นสุ่ม ${N} รอบ จบทุกรอบ ไม่ค้าง ไม่ล้ม`,!stuck&&!boom&&Object.keys(ends).every(e=>F.ENDS[e]),JSON.stringify(ends)+(boom?' '+boom:''));
// หลักฐานทุกชิ้น: ทำทุกอย่างที่ทำได้โดยหยุดนาฬิกา ทั้งทางที่ไปตามกริ่งและไม่ไป
for(const bell of [0,1]){const S=play([],{bell}).S;for(let n=0;n<300;n++){S.m=1700;if(S.ph==='node'){DO.pick(S,S.node==='bell'?bell:S.node==='fix'?2:0);continue}
  const p=F.places.find(p=>{const s=p.steps[S.step[p.id]||0];return s&&need(S,s)});if(p){DO.go(S,p.id);S.clues.forEach(c=>got.add(c));continue}
  const q=Object.entries(F.P).flatMap(([k,p])=>(!p.avail||p.avail(S))?p.topics.filter(q=>!S.asked[k+'.'+q.id]&&need(S,q)&&when(S,q.when)).map(q=>[k,q.id]):[])[0];if(!q)break;DO.ask(S,...q);S.clues.forEach(c=>got.add(c))}}
t('เก็บหลักฐานได้ครบทุกชิ้น',Object.keys(C).every(c=>got.has(c)),Object.keys(C).filter(c=>!got.has(c)).join(','));
t('ทุกแถวกระดานมีหลักฐานที่เก็บได้',F.board.rows.every(r=>r.proof.some(c=>got.has(c))));

// ---------- ของต้องห้าม ----------
const all=SRC;
t('ไม่มีอีโมจิ',!/\p{Extended_Pictographic}/u.test(all));
const drugs=/(morphine|fentanyl|pethidine|meperidine|tramadol|oxycodone|codeine|methadone|hydromorphone|ketamine|midazolam|diazepam|paracetamol|ibuprofen|propofol|มอร์ฟีน|เฟนทานิล|เพทิดีน|ทรามาดอล|โคเดอีน|เมทาโดน|คีตามีน|มิดาโซแลม|ไดอะซีแพม|พาราเซตามอล|ไอบูโพรเฟน|\d+\s*(mg|ml|มก\.|มิลลิกรัม|ซีซี))/i;
t('ไม่มีชื่อยาหรือขนาดยา',!drugs.test(all),(all.match(drugs)||[])[0]);
t('ไม่พูดถึงคนร้ายตอน 1',!/วิทย์|วิทยา(?!ลัย)/.test(all)&&(all.match(/ลุงชม/g)||[]).length===1&&F.N.shift.text.includes('ลุงชม'));
t('ไม่สัญญาแฟ้มต่อไป',!/แฟ้มที่ [2-9]|แฟ้มหน้า|ตอนต่อไป|เร็ว ๆ นี้|เร็วๆ นี้/.test(all));

console.log('\nเส้นทางดีที่สุด:');
(bestLog||[]).forEach(s=>console.log('  '+clock(s.from)+' > '+clock(s.to)+'  '+s.a+' '+(s.a==='concl'?s.x[1]:s.a==='board'?'':s.a==='pick'?s.x[1]+' ['+s.x[0]+']':s.x.join('.'))));
if(bad)process.exitCode=1;console.log(bad?'\nFAIL '+bad:'\nok ทั้งหมด');
