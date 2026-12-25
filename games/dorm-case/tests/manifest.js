// node tests/manifest.js [--write]  สร้างหรือตรวจ episodes.js (สารบัญตอนที่โหลดตอนเปิดหน้า)
// อ่าน caseN.js + lifeN.js ทุกตอนใน node แล้วเก็บเฉพาะที่หน้าเลือกตอน สมุดคดี และความสำเร็จต้องใช้ ไม่มีเนื้อคดี
// ไม่ใส่ --write: เทียบกับ episodes.js ที่มีอยู่ ถ้าไม่ตรงให้รันใหม่พร้อม --write
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.join(__dirname,'..');
// ซีซั่น 1 = case1.js เรียงต่อกัน · ซีซั่น 2 = case11.js–case16.js (มีตอนไหนก็เก็บตอนนั้น ต่อกันจาก 11)
const EPS=[];for(let n=1;fs.existsSync(path.join(dir,'case'+n+'.js'));n++)EPS.push(n);
if(EPS.length<11)for(let n=11;n<=16&&fs.existsSync(path.join(dir,'case'+n+'.js'));n++)EPS.push(n);
const ctx={window:{CASES:{}}};vm.createContext(ctx);
const files={};
for(const n of EPS){const fs2=['case'+n+'.js','life'+n+'.js'].filter(f=>fs.existsSync(path.join(dir,f)));
  fs2.forEach(f=>vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx,{filename:f}));files['s'+n]=fs2}
const C=ctx.window.CASES,out={};
for(const id of Object.keys(C)){const c=C[id];
  out[id]={id:c.id,save:c.save,title:c.title,season:c.season,blurb:c.blurb,standalone:c.standalone||0,good:c.good,
    ENDS:Object.fromEntries(Object.keys(c.ENDS).map(k=>[k,[c.ENDS[k][0]]])),endHints:c.endHints||{},
    GOAT:Object.fromEntries(Object.keys(c.GOAT||{}).map(k=>[k,1])),
    ach:(c.ach||[]).map(a=>({id:a.id,t:a.t,d:a.d})),
    arcs:c.arcs?Object.fromEntries(Object.keys(c.arcs).map(w=>[w,{t:c.arcs[w].t,beats:c.arcs[w].beats.map(()=>0)}])):null,
    P:c.arcs?Object.fromEntries(Object.keys(c.arcs).map(w=>[w,{name:c.P[w].name}])):{},
    chat:c.chat?{group:c.chat.group}:null,files:files[id]}}
// แต้มทำเนียบนักสืบ (leaderboard.js และ Worker ใน build_worker.py อ่านตารางนี้ที่เดียว): ตอนหลักเท่านั้น คือซีซั่น 1 (s1–s10) และซีซั่น 2 (s11–s16) ซีซั่น 3 (s17) ไม่รวมตอนพิเศษ
// ตอนจบดีที่สุด (best หรือ good[0]) 50 · ตอนจบอื่นในรายการ good 25 · ตอนจบอื่น 10
const LBPTS={};
for(const id of Object.keys(out)){const n=+id.slice(1);if(!/^s\d+$/.test(id)||n<1)continue;const e=out[id],best=e.ENDS.best?'best':e.good[0];
  LBPTS[id]=Object.fromEntries(Object.keys(e.ENDS).map(k=>[k,k===best?50:e.good.includes(k)?25:10]))}
// ภาพฉากซีซั่น 2 ที่มีจริง (bg/u_*.png): scenes.js ใช้ภาพเมื่อชื่ออยู่ในนี้ ไม่อยู่ก็วาดด้วยโค้ดโดยไม่ขอไฟล์ · เพิ่มภาพแล้วรัน --write ใหม่
const UBG=fs.existsSync(path.join(dir,'bg'))?fs.readdirSync(path.join(dir,'bg')).filter(f=>/^u_[a-z0-9_]+\.png$/.test(f)).map(f=>f.slice(0,-4)).sort():[];
// ตัวละครที่มีแถบท่าขยับแปดเฟรม (img/<คีย์>_a.png กว้าง 1536 สูง 192): face() ใน game.js ใช้เล่นท่า
const UFA=fs.readdirSync(path.join(dir,'img')).filter(f=>/^[a-z0-9_]+_a\.png$/.test(f)).map(f=>f.slice(0,-6)).sort();
const txt=`// สารบัญตอน: สร้างจาก caseN.js + lifeN.js ด้วย node tests/manifest.js --write ห้ามแก้มือ
// หน้าเว็บโหลดเฉพาะตอนที่เล่นอยู่ (dormcase_cur) ตอนอื่นเป็นแค่ข้อมูลหน้าปกนี้ จนกว่าผู้เล่นจะเลือก เอนจินโหลดต่อเองด้วย ensure() ใน game.js
window.CASES=window.CASES||{};
window.EPMAN=${JSON.stringify(out)};
window.LBPTS=${JSON.stringify(LBPTS)};
${UBG.length?'window.UBG='+JSON.stringify(UBG)+';\n':''}${UFA.length?'window.UFA='+JSON.stringify(UFA)+';\n':''}(function(){const M=window.EPMAN;Object.keys(M).forEach(id=>{window.CASES[id]=Object.assign({_stub:1},M[id])});
  // ลิงก์ของตอน: /s17 (Worker ส่งหน้าเดียวกัน) หรือ ?ep=s17 เลือกตอนนั้นก่อนโหลดไฟล์ · game.js อ่าน EPLINK
  const l=(location.pathname.match(/\\/(s\\d+)$/)||location.search.match(/[?&]ep=(s\\d+)(?:&|$)/)||[])[1]||'';window.EPLINK=M[l]?l:'';
  let cur=Object.keys(M)[0];try{if(window.EPLINK)localStorage.setItem('dormcase_cur',l);const c=localStorage.getItem('dormcase_cur');if(c&&M[c])cur=c}catch(e){}if(window.EPLINK)cur=l;
  // โหลดตอนปัจจุบันแบบต่อคิว (ก่อนสคริปต์ถัดไป) เกมจึงเปิดได้ทันทีเหมือนเดิม ถ้าไฟล์โหลดไม่ได้ เอนจินจะขึ้นปุ่มลองใหม่
  // ไฟล์ไหนโหลดไม่ขึ้นจด EPFAIL[ตอน] ไว้ เอนจินจะถือว่าตอนนี้ยังไม่พร้อม (แม้ไฟล์คดีจะขึ้นแล้วแต่ไฟล์ชีวิตในหอไม่ขึ้น)
  document.write(M[cur].files.map(f=>'<script src="'+f+'" onerror="(window.EPFAIL=window.EPFAIL||{})[\\''+cur+'\\']=1"><\\/script>').join(''))})();
`;
const f=path.join(dir,'episodes.js');
if(process.argv.includes('--write')){fs.writeFileSync(f,txt);console.log('wrote episodes.js',txt.length,'bytes',Object.keys(out).join(' '))}
else{const cur=fs.existsSync(f)?fs.readFileSync(f,'utf8'):'';if(cur===txt)console.log('ok   episodes.js ตรงกับไฟล์ตอน ('+Object.keys(out).join(' ')+')');else{console.log('FAIL episodes.js ไม่ตรงกับไฟล์ตอน รัน node tests/manifest.js --write');process.exitCode=1}}
