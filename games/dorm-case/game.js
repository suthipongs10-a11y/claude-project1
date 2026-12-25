// เอนจินเกม: อ่านเนื้อหาจาก window.CASES[id] (ไฟล์คดี caseN.js) ตอนใหม่ = ไฟล์คดีใหม่ ดู SEASONS.md
(function(){
const CASES=window.CASES,ORDER=Object.keys(CASES),SLOTS=['เช้า','บ่าย','ค่ำ'];
let K,P,C,T,PLACES,N,SAVE,TOTAL,menu=false,book=false,RN={};
const NODE=id=>N[id]||RN[id];
// ---------- ซีซั่นและคำของซีซั่น ----------
// ตอน s11-s16 (หรือคดีที่มี K.uni) คือซีซั่น 2 หอนักศึกษา · ที่เหลือคือซีซั่น 1 หอจันทร์แรม
// TX(key, vars): K.words ของคดีทับก่อน แล้วคำของซีซั่น 2 (WU) แล้วคำเดิมของซีซั่น 1 (W1) · ตัวแปรในข้อความเขียน {name} {n} {room}
const seasonOf=c=>{if(!c)return 1;if(c.uni)return 2;const m=/^ซีซั่น (\d+)/.exec(c.season||'');return m?+m[1]:1};
const SERIES={1:'คดีหอจันทร์แรม',2:'คดีลานจันทน์',3:'สายที่ไม่มีคนโทร',4:'น้ำลดที่บ้านเก่า',5:'คืนเดียวที่จันทร์แรม',6:'รถนอนเที่ยวสุดท้าย',7:'เทกสุดท้าย',8:'อำเภอที่ไม่มีใครตาย'};
const seShort=c=>c.season.replace(/^ซีซั่น \d+ · /,''),epNo=c=>(c.season.match(/(\d+)\s*$/)||[,''])[1];
// ---------- หน้าตา: สีประจำตอน (data-ep ใช้ชุดสีใน index.html) ลักษณะของซีซั่น (data-sea) และแถบหัว ----------
// COVER: ตอน → [แผ่นภาพปก, ลำดับในแผ่น, ฉากบนหน้าเปิดคดี, ประโยคเดียวใต้ชื่อบนหน้าแรก (ห้ามใบ้คนร้าย)] แผ่นภาพทำจาก art/covers.py (สองคอลัมน์)
const BRAND='คดีหอจันทร์แรม',COVER={
 s1:[1,0,'ext','เงินค่าเช่าหายจากตู้เซฟ'],s2:[1,1,'market','คนหายจากห้องที่คล้องโซ่'],s3:[1,2,'blackout','คืนไฟดับ ห้องล็อกจากข้างใน'],s4:[1,3,'gold','สายเรียกค่าไถ่ถึงคุณ'],s5:[1,4,'flood','น้ำตัดซอยขาด มีคนตายในหอ'],
 s6:[1,5,'roof','คุณรู้ว่าใคร และเขารู้ว่าคุณรู้'],s7:[1,6,'nuanh','ชิงบ้านคืนจากนายหน้า'],s8:[1,7,'ext06','คนตกบันไดเมื่อยี่สิบปีก่อน'],s9:[1,8,'mailrow','จดหมายบอกเหตุล่วงหน้า'],s10:[1,9,'court','ครั้งนี้คนที่ถูกจับคือคุณ'],
 s11:[2,0,'u_exam','คนตายที่ส่งข้อสอบแล้ว'],s12:[2,1,'u_camp','ขึ้นเขาสี่สิบ ลงมาสามสิบเก้า'],s13:[2,2,'u_anat','มีร่างเกินมาหนึ่งร่าง'],s14:[2,3,'u_lib','ติดในหอสมุดทั้งคืน'],s15:[2,4,'u_409','เพจที่โพสต์เรื่องร้ายก่อนเกิด'],s16:[2,5,'u_cerem','ผู้แทนบัณฑิตไม่ลุกจากเก้าอี้'],
 s17:[3,0,'u_desk','เสียงของคนที่ตายไปแล้วโทรหาแม่ทุกคืน'],s18:[3,1,'u_two','คนร้ายโทรมาขอความช่วยเหลือ'],s19:[3,2,'u_inter','สามคนที่คุณเคยรับสาย มีคนเอารูปมาวางบนโต๊ะคุณ'],s20:[3,3,'u_forty','เสียงที่หลอกคนสี่สิบคน คือเสียงของคุณ'],
 s21:[4,0,'u_muds','หมู่บ้านใต้น้ำโผล่ขึ้นมา พร้อมรถหนึ่งคันที่มีคนนั่งอยู่'],
 s22:[4,1,'u_dlost','คืนไฟดับ พยานสามคน กับกระเป๋าหนังที่ของข้างในหายไป'],
 s23:[4,2,'u_r12','แขกที่ใช้ชื่อคนตาย กับห้องที่ไม่มีอยู่ในผัง'],
 s24:[4,3,'u_dpiern','คืนสุดท้ายก่อนหมู่บ้านจมอีกครั้ง กับช่องว่างช่องเดียวในสำนวน'],
 s25:[5,0,'u_pseat','คนสองร้อยคนนั่งอยู่กับคนตายโดยไม่มีใครรู้'],
 s26:[5,1,'u_wdesk','สายกลุ่มมีสามคน แต่มีคนโทรเข้ามาแค่สองคน'],
 s30:[6,0,'u_tsleep','เตียงที่มีคนซื้อทุกศุกร์ แต่ไม่เคยมีใครมานอน'],s31:[6,1,'u_tplat','หายไปหนึ่งคน เกินมาหนึ่งคน รวมแล้วไม่มีใครกล้านับ'],s32:[6,2,'u_ttun','ไฟดับสี่นาที พยานสองคนเห็นไม่เหมือนกัน คนที่จดทุกอย่างก็หายไป'],s33:[6,3,'u_tend','เที่ยวสุดท้าย คนเต็มทุกตู้ แต่ไม่มีใครยอมบอกชื่อตัวเอง'],
 s34:[7,0,'u_fmorgue','ผู้กำกับสั่งคัต ศพสิบสองคนลุกขึ้นสิบเอ็ด'],
 s35:[7,1,'u_flift','บทเขียนว่า ลิฟต์ไม่อยู่ตรงนั้น แล้วมันก็ไม่อยู่จริง ๆ'],
 s36:[7,2,'u_fset','สี่สิบคนเห็นเงาเธอยืนอยู่ ไม่มีใครเห็นเธอเดินออกมา'],
 s37:[7,3,'u_fburnset','ฟ้าสางจะเผาตึก คุณต้องเซ็นว่าไม่มีใครอยู่ข้างใน'],
 s38:[8,0,'u_ahall','เมื่อวานเขามาแจ้งตายตัวเอง ทั้งช่องหัวเราะกัน'],
 s39:[8,1,'u_btower','ทั้งหุบได้ยินเขาตีกลองตอนหกโมง หลังจากที่เขาตายแล้ว'],
 s40:[8,2,'u_chall','เครื่องเรียกชื่อเดียว มีคนลุกขึ้นพร้อมกันสี่คน'],
 s41:[8,3,'u_dfun','พวงหรีดในงานเขียนชื่อคุณ และคุณยังหิวข้าวอยู่'],
 s42:[8,4,'u_lpier','เขายอมรับทุกข้อ เหลือช่องเดียวที่ไม่มีใครเขียนได้'],
 s27:[5,2,'u_bstone','สี่ลายเซ็น สี่คดี พิมพ์จากแท่นเดียวกัน'],s28:[5,3,'u_gbox','กล่องทองสี่ร้อยสิบสองใบ ข้างในเป็นตัวหนังสือ'],s29:[5,4,'u_zmap','สายที่ไม่มีคนโทรคืนนี้ กลายเป็นสายเดียวกันสามคน']},CROWS={1:5,2:3,3:2,4:2,5:3,6:2,7:2,8:3};
const theme=(ep,sea)=>{const r=document.documentElement;if(r.dataset.ep!==ep)r.dataset.ep=ep;if(r.dataset.sea!==String(sea))r.dataset.sea=sea};
const coverStyle=id=>{const c=COVER[id];return c?`background-image:url(${XI('bg/cover'+c[0]+'.png')});background-size:200% ${CROWS[c[0]]*100}%;background-position:${c[1]%2*100}% ${Math.floor(c[1]/2)/Math.max(1,CROWS[c[0]]-1)*100}%`:''};
const muteBtn=()=>{const b=$('mute');b.textContent=SFX.muted?'เสียง: ปิด':'เสียง: เปิด';b.classList.toggle('off',!!SFX.muted)};
// t = ชื่อที่หน้าอื่นกำหนดเอง (แฟ้มลับ) · ไม่ส่ง = ดูจากสถานะเกม: หน้าแรกแสดงชื่อเกม ในคดีแสดงซีซั่น ตอน และชื่อตอน
function head(t){const h=document.querySelector('h1'),hub=!t&&(menu||book)&&!EP,c=EP?CASES[EP.id]:K;document.body.classList.toggle('hub',hub&&!book);
  $('home').hidden=!!(t||(hub&&!book)||!S||EP||(S&&S.phase==='mg'&&!book));
  if(t){theme('h1',1);h.textContent=t;return}
  if(hub){theme('h'+hubSea(),hubSea());h.textContent=book?'สมุดคดี':BRAND;document.title=BRAND;return}
  if(!c)return;theme(c.id,seasonOf(c));document.title=c.title+' · '+SERIES[seasonOf(c)];
  h.innerHTML=`<span class="eb">ซีซั่น ${seasonOf(c)} · ${seShort(c)}</span><span class="tt">${c.title}</span>`}
const W1={
 bailText:'{name}ยื่นเงินให้ช่างโดยไม่ให้คุณควักกระเป๋า “คราวก่อนพี่ช่วยผม คราวนี้ผมบ้าง”',
 rentNote:'ค่าเช่าเข้า +{n}',rentFriend:'{name}พาเพื่อนมาเช่า +150',
 calmNote:'คดียังไม่คลี่ แต่{name}ช่วยพูดให้ผู้เช่าใจเย็น ความไว้ใจไม่ลด',worryNote:'คดียังไม่คลี่ ผู้เช่ากังวล ความไว้ใจ −2',debtNote:'เงินติดลบ ค้างค่าไฟ',
 money:'เงิน',
 mealTitle:'ทำกับข้าวเลี้ยงผู้เช่า',mealText:'คุณยืมครัวป้าศรีทำแกงหม้อใหญ่ ตั้งโต๊ะที่ลานหอ คนที่ไม่เคยคุยกันได้นั่งกินข้าวด้วยกัน และมีคนเริ่มเรียกชื่อคุณ',
 rentTitle:'ตามเก็บค่าเช่าค้าง',rentText:'คุณเคาะประตูทีละห้อง ได้เงินมาบ้าง แต่ไม่มีใครยิ้มให้',
 camT:'ช่างเดินสายกล้องตัวเล็กไว้เหนือประตูหน้าหอ เลนส์หันไปทางบันไดกับปากซอย ผู้เช่าที่เดินผ่านเงยหน้ามองมันแล้วรีบเดินต่อ',
 camD:'ผู้เช่าไม่ชอบถูกถ่าย ความไว้ใจ −5 · ทุกเช้าจะได้ดูภาพของเมื่อคืน · เหตุการณ์กลางดึกทำให้ถูกจับตาน้อยลง 2',
 powers:'อำนาจเจ้าของหอ (มีราคาที่ต้องจ่าย)',threatTitle:'ขู่ไม่ต่อสัญญา',
 threatText:'คุณยืนขวางประตู{room} บอก{name}ว่าเดือนหน้าจะไม่ต่อสัญญาถ้ายังไม่พูด ประตูห้องอื่นแง้มฟัง ',
 complaint:'มีเรื่องถึงเจ้าของหอ',arcRent:'ค่าเช่าเข้าเพิ่มคืนละ 150',
 reviewBtn:'ทบทวนกับป้า',reviewText:'คุณโทรหาป้า อ่านร่างสรุปให้ฟังทีละช่อง ป้าเงียบไปนาน แล้วพูดแค่ว่า',reviewTail:'ที่เหลือหนูไปหาเอาเอง',
 nudgeOpen:'ครึ่งทางแล้วนะหนู',nudgeClose:'ยื่นไปตอนนี้ใครเขาจะยอม',nudgeTail:'แล้วป้าก็บอกทางมาสั้นๆ:',
 againFrom:'เริ่มใหม่ตั้งแต่วันแรก',beforeDay:'อ่านเรื่องก่อนวันแรก',beforeH:'เรื่องก่อนวันแรก',tabDorm:'หอพัก',
 gradeTop:'หอในฝันของซอยนี้',gradeMid:'หอที่พออยู่ได้',gradeLow:'หอที่ใกล้ร้าง',gradeL:'หอของคุณ',gradeMe:'หอของฉันคือ',arcHead:'เรื่องของคนในหอ',
 achBothD:'ปิดคดีได้ดีครบทุกตอน',achKeysD:'ปิดคดีได้ดีโดยไม่ค้นห้องและไม่ขู่ผู้เช่า',achCardsT:'ไม่ง้อไพ่',achCardsD:'ปิดคดีได้ดีโดยไม่ซื้อคำทำนาย',
 hintBtn:'ดูดวง',hintLabel:'เปิดไพ่',hintTitle:'ให้{name}เปิดไพ่',hintUsed:'วันนี้เปิดไพ่ไปแล้ว พรุ่งนี้ค่อยมาใหม่',hintUsedClock:'ครึ่งวันนี้เปิดไพ่ไปแล้ว รอไลน์กลุ่มรอบหน้า',
 hintLate:'คืนนี้ต้องชี้ตัวแล้ว ไพ่ช่วยอะไรไม่ได้',hintPoor:'เงินไม่พอค่าครู',hintNone:'ไพ่ไม่มีอะไรจะบอกแล้ว',
 tearSkip:'เก็บเศษกระดาษไปให้ต้นสแกนต่อในคอม',tearSkipText:'ต้นสแกนแล้วต่อภาพให้ในคอม ระหว่างนั้นเพื่อนในไลฟ์ของเขาเห็นกระดาษไปด้วย',
 lowTrust:'ความไว้ใจต่ำกว่า 25 ผู้เช่าปิดประตูใส่คุณ ถ้าตกถึง 10 ตอนสิ้นวัน ป้าจะให้คุณออก ลองทำกับข้าวเลี้ยงผู้เช่าหรือซ่อมแซมหอ',
 soon:'คดีของหอจันทร์แรมยังไม่จบ ทีมงานกำลังเขียนตอนต่อไปทีละตอน',likeLine:'ชอบหอจันทร์แรมไหม ถ้าชอบ เลี้ยงกาแฟทีมงานได้ตามสะดวก ทุกแก้วกลายเป็นคดีตอนต่อไป'};
const WU={
 bailText:'{name}ยื่นเงินให้โดยไม่ต้องเบิกงบหอ “คราวก่อนพี่ช่วยไว้ คราวนี้ขอช่วยบ้าง”',
 rentNote:'ค่าหอเข้างบหอ +{n}',rentFriend:'{name}พาเพื่อนมาอยู่หอ +150',
 calmNote:'คดียังไม่คลี่ แต่{name}ช่วยพูดให้เด็กหอใจเย็น ความไว้ใจไม่ลด',worryNote:'คดียังไม่คลี่ เด็กหอกังวล ความไว้ใจ −2',debtNote:'งบหอติดลบ ค้างค่าไฟ',
 money:'งบหอ',
 mealTitle:'ทำกับข้าวเลี้ยงเด็กหอ',mealText:'คุณยืมเตาร้านป้าแมวใต้หอทำแกงหม้อใหญ่ ตั้งโต๊ะหน้าหอ คนต่างชั้นที่ไม่เคยคุยกันได้นั่งกินข้าวด้วยกัน และมีคนเริ่มเรียกชื่อคุณ',
 rentTitle:'ตามเก็บค่าหอค้าง',rentText:'คุณเคาะประตูทีละห้อง ได้เงินเข้างบหอมาบ้าง แต่ไม่มีใครยิ้มให้',
 camT:'ช่างของมหาวิทยาลัยเดินสายกล้องตัวเล็กไว้เหนือประตูหน้าหอ เลนส์หันไปทางบันไดกับลานหน้าหอ เด็กหอที่เดินผ่านเงยหน้ามองมันแล้วรีบเดินต่อ',
 camD:'เด็กหอไม่ชอบถูกถ่าย ความไว้ใจ −5 · ทุกเช้าจะได้ดูภาพของเมื่อคืน · เหตุการณ์กลางดึกทำให้ถูกจับตาน้อยลง 2',
 powers:'อำนาจผู้ดูแลหอ (มีราคาที่ต้องจ่าย)',threatTitle:'ขู่ทำทัณฑ์บน',
 threatText:'คุณยืนขวางประตู{room} บอก{name}ว่าถ้ายังไม่พูด จะทำทัณฑ์บนส่งรายงานฝ่ายกิจการนักศึกษา ประตูห้องอื่นแง้มฟัง ',
 complaint:'มีเรื่องถึงผู้ดูแลหอ',arcRent:'ค่าหอเข้างบเพิ่มคืนละ 150',
 reviewBtn:'ทบทวนกับพี่จุ๋ม',reviewText:'คุณโทรหาพี่จุ๋ม อ่านร่างสรุปให้ฟังทีละช่อง พี่จุ๋มเงียบไปนาน แล้วพูดแค่ว่า',reviewTail:'ที่เหลือไปหามาเอง',
 nudgeHead:'พี่จุ๋มโทรมาตอนเช้า',nudgeLead:'พี่จุ๋มหัวหน้างานหอพักโทรมาถามว่าคดีไปถึงไหนแล้ว คุณอ่านแฟ้มให้ฟัง ปลายสายเงียบไปครู่หนึ่ง',
 nudgeOpen:'ครึ่งทางแล้วนะ',nudgeClose:'ยื่นไปตอนนี้ใครจะยอม',nudgeTail:'แล้วพี่จุ๋มก็บอกทางมาสั้นๆ:',
 gradeTop:'หอในฝันของมหาวิทยาลัย',
 achKeysD:'ปิดคดีได้ดีโดยไม่ค้นห้องและไม่ขู่เด็กหอ',
 hintPoor:'งบหอไม่พอค่าเปิดไพ่',
 tearSkip:'เก็บเศษกระดาษไปให้มายด์สแกนต่อในคอม',tearSkipText:'มายด์สแกนแล้วต่อภาพให้ในคอม ระหว่างนั้นเพื่อนในแชตของเธอเห็นกระดาษไปด้วย',
 lowTrust:'ความไว้ใจต่ำกว่า 25 เด็กหอปิดประตูใส่คุณ ถ้าตกถึง 10 ตอนสิ้นวัน พี่จุ๋มจะให้คุณออก ลองทำกับข้าวเลี้ยงเด็กหอหรือซ่อมแซมหอ',
 soon:'คดีลานจันทน์ยังไม่จบ ทีมงานกำลังเขียนตอนต่อไปทีละตอน',likeLine:'ชอบคดีลานจันทน์ไหม ถ้าชอบ เลี้ยงกาแฟทีมงานได้ตามสะดวก ทุกแก้วกลายเป็นคดีตอนต่อไป',
 tut0:'งบหอใช้ซ่อมหอและซื้อข้อมูล ความไว้ใจของเด็กหอทำให้คนยอมเล่า สภาพหอทรุดลงทุกคืน ถูกฝ่ายกิจการนักศึกษาจับตายิ่งสูง คนร้ายยิ่งตอบโต้',
 tut2:'คุยกับคนในหอและในมหาวิทยาลัย ถามดีได้ใจ แต่ต้องไว้ใจกันก่อน กดดันได้คำตอบเร็ว แต่ถูกจับตาเพิ่ม',
 tut3:'ในแท็บหอพัก กดสถานที่เพื่อหาหลักฐาน ข้างล่างคืองานดูแลหอ ใช้เมื่องบหอหรือความไว้ใจเริ่มตก',
 tut4:'หลักฐานทั้งหมดอยู่ที่นี่ พร้อมแบบฟอร์มสรุปคดี เติมช่องว่างแล้วยื่นได้ตั้งแต่วันที่ {day}'};
function TX(k,v){const c=K||{},o=c.words,s=o&&o[k]!=null?o[k]:seasonOf(c)>1&&WU[k]!=null?WU[k]:W1[k];
  return s==null||!v?s:s.replace(/\{(\w+)\}/g,(m,x)=>x in v?v[x]:m)}
// ---------- บิลและแขกไม่ได้รับเชิญตอนเช้า: window.DORM_EVENTS (events.js) รวมกับ K.events ----------
const EVP=.5;
function evPool(){return [...((K&&K.ownEvents)?[]:window.DORM_EVENTS||[]),...((K&&K.events)||[])].filter(e=>(!e.only||e.only===K.id)&&!(K.evSkip||[]).includes(e.id))}
function evNode(e,S){const who=e.who&&P[e.who]&&(!P[e.who].show||P[e.who].show(S))?e.who:null;let ch=(typeof e.choices==='function'?e.choices(S):e.choices).slice();
  const R=S.arcR||{};if(e.kind==='bill'&&R.bail&&!R.bailUsed)ch.push({l:'ให้'+P[R.bail].name+'ช่วยออกบิลนี้',s:'ไม่เสียเงิน · ใช้ได้ครั้งเดียว',bail:1,r:[TX('bailText',{name:P[R.bail].name}),{}]});
  return {stamp:CK()?clockStr(S.hr):e.stamp||'เช้า',title:e.title,text:typeof e.text==='function'?e.text(S):e.text,who,bg:e.bg,sfx:e.sfx,choices:ch}}
function buildRN(){RN={};evPool().forEach(e=>{RN['r_'+e.id]=S=>evNode(e,S)})}
function drawEvent(){S.ev=null;if(NORAND||S.day<2)return;const pool0=evPool();if(!pool0.length||rnd()>=EVP)return;
  const pool=pool0.filter(e=>!S.evUsed.includes(e.id)&&(!e.when||safe(()=>e.when(S)))&&(!e.days||(S.day>=e.days[0]&&S.day<=e.days[1])));
  if(!pool.length)return;const e=pool[rnd()*pool.length|0];S.ev={id:e.id,day:S.day};S.evUsed.push(e.id)}
// เหตุสุ่มของวันนี้ ยังไม่เปิด และเช้านี้ไม่มีฉากต่อสองจอแล้ว
function evNow(){const e=S.ev;if(!e||e.day!==S.day||e.skip||e.done||!RN['r_'+e.id])return null;e.done=1;return 'r_'+e.id}
// ---------- โหลดตอนทีละตอน: episodes.js ใส่หน้าปกของทุกตอน (_stub) และโหลดไฟล์ของตอนปัจจุบันมาก่อน ตอนอื่นโหลดเมื่อเลือก ----------
// ensure(id, ok) โหลด caseN.js + lifeN.js ต่อกันแล้วเรียก ok ระหว่างโหลดขึ้นการ์ดรอ ถ้าโหลดไม่ได้ขึ้นปุ่มลองใหม่และกลับไปเลือกตอน
const ready=id=>!!(CASES[id]&&!CASES[id]._stub&&!(window.EPFAIL||{})[id]);
let EP=null;// {id, err?} ตอนที่กำลังโหลด
function ensure(id,ok,n){if(!CASES[id])return;if(ready(id))return ok();if(window.EPFAIL)delete EPFAIL[id];EP={id,ok,n:n||0};renderLoad();
  const fs=(((window.EPMAN||{})[id]||{}).files||CASES[id].files||[]).slice(),next=()=>{if(!EP||EP.id!==id)return;if(!fs.length){if(ready(id)){EP=null;ok()}else{EP.err=1;renderLoad()}return}
    const el=document.createElement('script');el.src=fs.shift()+(EP.n?'?r='+EP.n:'');el.onload=next;el.onerror=()=>{(window.EPFAIL=window.EPFAIL||{})[id]=1;if(EP&&EP.id===id){EP.err=1;renderLoad()}};document.body.appendChild(el)};next()}
function renderLoad(){if(!EP)return;head();const c=CASES[EP.id];$('chip').textContent=EP.err?'เปิดแฟ้มไม่ได้':'กำลังเปิดแฟ้ม';$('pips').innerHTML='';$('stats').innerHTML='';$('nav').style.display='none';
  $('main').innerHTML=EP.err?`<div class="card"><span class="stampmark">${c.season}</span><h2>${c.title}</h2><p>โหลดแฟ้มของตอนนี้ไม่สำเร็จ สัญญาณอาจหลุดไปชั่วครู่ เซฟของคุณยังอยู่ครบ</p></div><div class="btns"><button class="act primary" data-a="epretry">ลองใหม่<small>โหลดแฟ้มของตอนนี้อีกครั้ง</small></button>${S?`<button class="act" data-a="menu" style="justify-content:center">กลับไปเลือกตอน</button>`:''}</div>`
   :`<div class="card"><span class="stampmark">${c.season}</span><h2>${c.title}</h2><p class="loading">กำลังเปิดแฟ้ม…</p></div>`}
function load(id){K=ready(id)?CASES[id]:CASES[ORDER.find(ready)];({P,C,T,PLACES,N}=K);buildRN();SAVE=K.save;TOTAL=Object.keys(C).length;window.CASE=K;
  if(window.preScenes)preScenes([HOME(),...PLACES.map(p=>p.scene),...Object.keys(P).map(w=>P[w].scene)].filter(Boolean));
  try{localStorage.setItem('dormcase_cur',K.id)}catch(e){}}
const LS={get(k,d){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function endsOf(key){const a=LS.get(key+'_ends',[]);return Array.isArray(a)?a:[]}
let cur=ORDER[0];try{cur=localStorage.getItem('dormcase_cur')||cur}catch(e){}
if(!CASES[cur])cur=ORDER[0];
// ไฟล์ของตอนปัจจุบันโหลดไม่ขึ้น (หรือยังไม่มีตอนไหนพร้อม): เปิดหน้ารอและลองใหม่ได้ เซฟยังอยู่
const BOOT=ready(cur)?null:cur;
if(!BOOT)load(cur);
const KN={obj:'วัตถุพยาน',doc:'เอกสาร',say:'คำให้การ'};
// สวิตช์ทดสอบ: ?seed=123 ตั้งเมล็ดสุ่มของเกมใหม่ · ?norand=1 ปิดบิลและแขกสุ่มตอนเช้า (แชตกลุ่มยังสุ่มจากเมล็ด)
const QS=new URLSearchParams(location.search),QSEED=QS.has('seed')?(+QS.get('seed')>>>0):null,NORAND=QS.get('norand')==='1';
const newSeed=()=>QSEED!=null?QSEED:(Math.random()*4294967296)>>>0;
// สิ่งที่ผู้เล่นทำในวันนี้ แชตกลุ่มตอนค่ำอ่านจากตรงนี้ ล้างทุกเช้า
const newToday=()=>({pr:[],g:[],ins:[],clues:[],mg:{},mgp:[],caught:0,snoop:0,threat:null,cam:0,hint:0,lie:0});
const fresh=()=>({v:2,day:1,slot:0,...K.start,...(K.carry?K.carry(endsOf):{}),clues:[],talk:Object.fromEntries(Object.keys(P).map(k=>[k,0])),place:{},flags:{},tab:'dorm',phase:'intro',last:null,end:null,node:null,after:null,scene:HOME(),seen:0,
  // ร่างสรุปคดี ผลที่ยื่น วันที่ทบทวนล่าสุด คำโกหกที่หักล้างแล้ว อำนาจเจ้าของหอที่ใช้ การกดดันและการซื้อไพ่ บันทึกรายวัน
  concl:{doer:null,method:'?',motive:'?',boss:null},sub:null,rev:0,broke:[],pw:{snoop:0,caught:0,threat:{},cam:0},used:{pr:0,hint:0,memo:0},dlog:[],
  // เมล็ดสุ่ม (seed) และสถานะ (rs) อยู่ในเซฟ โหลดใหม่ไม่สุ่มซ้ำ · วันนี้ · ทางเลือกที่เลือกในฉาก · ถามดีกี่ครั้งต่อคน
  seed:0,rs:0,today:newToday(),hist:{},gentle:{},
  // แชตกลุ่ม: ของคืนนี้ บันทึกย้อนหลัง แม่แบบที่ใช้แล้ว ทำเป็นไม่เห็นไปกี่ครั้ง · เหตุสุ่มตอนเช้า ผลที่ค้างจ่าย · เรื่องส่วนตัว รางวัล
  chat:null,chatLog:[],chatUsed:[],ign:0,ev:null,evUsed:[],due:[],arc:{},arcR:{},ally:0,
  // แชตส่วนตัวที่มาแล้วและบันทึก · ข้อความที่ถูกยกเลิก {id:{d,r?,no?}} · คืนที่คนร้ายพิมพ์ไม่เหมือนเดิม [{d,w,t}]
  pmUsed:[],pmLog:[],del:{},tells:[],
  // กระดานเทียบคำให้การ: ช่องที่หักล้างแล้ว · หลักฐานที่ตรวจซ้ำแล้ว
  brd:[],re:[],
  // มินิเกม: ผลของแต่ละอัน {id:{n,r,h}} · อันที่กำลังเล่น {id,a,n}
  mgs:{},mga:null,
  // นาฬิกาชั่วโมง (เฉพาะตอนที่มี K.clock): ชั่วโมงที่ผ่านไป ตื่นมากี่ชั่วโมง สายที่รับหรือพลาดแล้ว {id:{t,miss?,seen?}} เส้นตายที่เลื่อน แผนที่: ที่ที่ตัดออกเอง ที่ที่ไปแล้ว
  hr:0,awake:(K.clock&&K.clock.awake)||0,calls:{},hmax:null,mapX:[],mapTry:[],
  // ของกลาง (เฉพาะตอนที่มี K.stocks) เช่น อาหาร น้ำดื่ม น้ำมัน · แผนที่ตั้งเองไม่ใช้ช่วงเวลา · กระดานลำดับเหตุการณ์: ชิ้นที่โยงแล้ว และที่ลองผิด
  stk:{...((K.stocks&&K.stocks.start)||{})},plan:{...((K.stocks&&K.stocks.plan)||{})},chain:[],chainTry:[],
  // ทบทวนคดี: บันทึกสั้นรายวัน วันที่เริ่มจด เวลาเล่นล่าสุด (ms)
  diary:[],djFrom:1,lp:0});
function seeded(o){o.seed=newSeed();o.rs=o.seed;return o}
// mulberry32 เดินสถานะใน S.rs
function rnd(){let t=(S.rs=(S.rs+0x6D2B79F5)>>>0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const safe=f=>{try{return !!f()}catch(e){return false}};
let S=K?seeded(fresh()):null,modal=null,sheet=null,fresh_clues=[],bookFrom=null;
const $=id=>document.getElementById(id),clamp=v=>Math.max(0,Math.min(100,v));
const has=c=>S.clues.includes(c),anyOf=a=>!a||a.some(has);
// ของจริงในแฟ้ม (docs.js): หลักฐานที่ได้มาในการกระทำนี้และมี doc จะแสดงในการ์ดผลด้วย
let docsNow=[];
// บันทึกทบทวนคดี S.diary=[{d วัน, t หัวการ์ดผล, c?[หลักฐานที่ได้], n?ฉากเหตุการณ์, l?ทางที่เลือก, e?ป้ายยุค(ฉากที่มี skin), x?ฉากกลางดึก, w?คนที่คุยด้วย, h?ชั่วโมงเริ่ม}]: วันละไม่เกิน DJMAX บรรทัด · BACKH ชั่วโมงที่ห่างไปแล้วการ์ดเรื่องที่ผ่านมาขึ้น · DJC หลักฐานที่ได้ตั้งแต่บรรทัดก่อน · DJ.x ข้ามการกระทำที่ไม่มีเรื่องใหม่ DJ.w คนที่คุยด้วย
const DJMAX=12,BACKH=6;let DJC=[],DJ={};
function save(){if(docsNow.length&&S.last){S.last.docs=[...new Set([...(S.last.docs||[]),...docsNow])]}docsNow=[];djHook();S.lp=Date.now();LS.set(SAVE,S)}
function ends(add){const a=endsOf(SAVE);if(add&&!a.includes(add)){a.push(add);LS.set(SAVE+'_ends',a)}return a}
// ชื่อค่าบนจอ: K.names={cond,heat} เปลี่ยนได้รายตอน (ตอน s14: อาการคนเจ็บ ความตื่นตระหนก)
const SN=k=>((K&&K.names)||{})[k]||{cond:'สภาพหอ',heat:'ถูกจับตา'}[k];
function apply(e){e=e||{};let out=[];const sg=n=>(n>0?'+':'')+n;
  if(e.money){S.money+=e.money;out.push(TX('money')+' '+sg(e.money))}
  if(e.trust){S.trust=clamp(S.trust+e.trust);out.push('ความไว้ใจ '+sg(e.trust))}
  if(e.cond){S.cond=clamp(S.cond+e.cond);out.push(SN('cond')+' '+sg(e.cond))}
  if(e.heat){S.heat=clamp(S.heat+e.heat);out.push(SN('heat')+' '+sg(e.heat));if(e.heat>=8){shake();SFX.play('sting')}}
  if(e.money<0)SFX.play('coin');if(e.trust<=-4)SFX.play('bad');
  [].concat(e.clue||[]).forEach(c=>{if(C[c]&&!has(c)){S.clues.push(c);fresh_clues.push(c);DJC.push(c);if(C[c].doc)docsNow.push(c);if(S.today)S.today.clues.push(c);SFX.play('clue');out.push('ได้'+KN[C[c].k]+': '+C[c].t+pgTick(c));if(C[c].boss){const q=K.bossHeat==null?6:K.bossHeat;if(q){S.heat=clamp(S.heat+q);out.push(SN('heat')+' +'+q)}}}});
  if(e.stk&&S.stk)Object.keys(e.stk).forEach(k=>{const v=e.stk[k];if(!v)return;S.stk[k]=Math.max(0,(S.stk[k]||0)+v);const mx=((K.stocks||{}).max||{})[k];if(mx!=null)S.stk[k]=Math.min(mx,S.stk[k]);out.push(stkN(k)+' '+sg(v))});
  if(e.flag){const [k,v]=e.flag.split(':');S.flags[k]=v||1}
  // ค่าเฉพาะตอน (ตอนที่ 9: สารวัตรสงสัยคุณ): K.fxk={key:{l:ชื่อบนป้าย, set(S,v)}} ใส่ใน fx ได้เหมือนค่าอื่น เอนจินเขียนป้ายให้
  if(K.fxk)Object.keys(K.fxk).forEach(k=>{if(e[k]){K.fxk[k].set(S,e[k]);out.push(K.fxk[k].l+' '+sg(e[k]))}});
  if(e.hmax&&CK()){S.hmax=hmax()+e.hmax;out.push('เส้นตาย '+(e.hmax>0?'+':'−')+UT(Math.abs(e.hmax)))}
  if(e.lose){const n=S.heat>=50?2:S.heat>=20?1:0,lost=S.clues.filter(c=>C[c].carry).slice(0,n);
    if(lost.length){S.clues=S.clues.filter(c=>!lost.includes(c));S.flags.lostNames=lost.map(c=>'“'+C[c].t+'”').join(' และ ')}}
  return out.join(' · ')}
// ---------- ป้ายผลบนปุ่ม: ค่าที่เปลี่ยนแน่นอน ไม่บอกหลักฐาน ----------
const sgn=n=>(n>0?'+':'−')+Math.abs(n).toLocaleString();
function fxLbl(e){e=e||{};const o=[];if(e.money)o.push(TX('money')+' '+sgn(e.money));if(e.trust)o.push('ไว้ใจ '+sgn(e.trust));if(e.cond)o.push(SN('cond')+' '+sgn(e.cond));if(e.heat)o.push(SN('heat')+' '+sgn(e.heat));if(e.hmax)o.push('เส้นตาย '+(e.hmax>0?'+':'−')+UT(Math.abs(e.hmax)));if(e.stk)Object.keys(e.stk).forEach(k=>{if(e.stk[k])o.push(stkN(k)+' '+sgn(e.stk[k]))});if(K&&K.fxk)Object.keys(K.fxk).forEach(k=>{if(e[k])o.push(K.fxk[k].l+' '+sgn(e[k]))});return o.join(' · ')}
const stkN=k=>((K.stocks||{}).names||{})[k]||k;
// s ในข้อมูลฉาก: ข้อความกำกับ แทนค่าปัจจุบันด้วย {trust} {heat} {cond} {money} และ {ally} (คนที่ยืนข้างคุณ)
// c.s เป็นฟังก์ชันได้ (ตอนที่ 6) เพื่อบอกค่าปัจจุบันที่ไม่ได้อยู่ใน S ตรงๆ
const subS=t=>String(typeof t==='function'?t(S):t).replace(/\{(\w+)\}/g,(m,k)=>k==='ally'?(S.ally?' +'+S.ally+' จากคนที่ยืนข้างคุณ':''):S[k]!=null?(+S[k]).toLocaleString():m);
const laterLbl=d=>CK()?'ราว '+UT(d*BLK())+' ต่อมา: ':'อีก '+d+' วัน: ';
function choiceLbl(n,c){const off=c.off&&c.off(S);if(off)return off;const o=[];
  if(typeof c.r!=='function'){const t=fxLbl(camAdj(n,c.r[1]||{}));if(t)o.push(t)}
  else if(!c.s){try{const t=fxLbl(camAdj(n,c.r(S)[1]||{}));if(t)o.push(t)}catch(e){}}
  if(c.s)o.push(subS(c.s));
  if(c.later)o.push(laterLbl(c.later.d)+(fxLbl(c.later.fx)||c.later.t));
  if(CK()&&c.h)o.unshift(hLbl(c.h,c.nos));
  return o.join(' · ')||'ไม่เปลี่ยนค่าใด'}
function shake(){const el=$('scene');el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');if(!CALM&&navigator.vibrate)try{navigator.vibrate(45)}catch(e){}}
function stage(w){const a=T[w];if(S.talk[w]==null)S.talk[w]=0;let i=S.talk[w];while(a[i]&&a[i].lock===''&&a[i].cond&&!a[i].cond(S))i=++S.talk[w];return a[i]}
function enter(id,after){S.node=id;S.after=after;S.phase='node';const n=NODE(id)(S);if(n.bg)S.scene=n.bg;if(n.sfx)SFX.play(n.sfx)}
// ---------- นาฬิกาชั่วโมง: ตอนที่มี K.clock={hours, block, start:{dow,h}, awake, calls:[{id,at,node,miss?,when?(S)}], out?(S), canAccuse?(S), accuseWhy, duskLabel, tut} ----------
// แทนวันละสามช่วง: ทุกการกระทำกินชั่วโมงตามป้ายบนปุ่ม S.day คือช่วงสิบสองชั่วโมง (ครบช่วงแล้วไลน์กลุ่มเด้ง) S.slot คิดจากเวลาบนนาฬิกา (เช้า บ่าย ค่ำ)
// สายตามเวลา: ครบชั่วโมงของสายเมื่อไหร่ สายเข้าหลังการกระทำนั้นจบ ถ้าการกระทำนั้นอยู่ในที่ไม่มีสัญญาณ (off) สายนั้นพลาดและเปิดฉาก miss แทน
// อ่อนล้า: ตื่นเกิน 18 ชั่วโมง ทุกการกระทำกินเวลาเพิ่ม 1 ชั่วโมง เกิน 30 เพิ่ม 2 และถามดีไม่ได้ความไว้ใจ นอนหลับหายล้า แต่สายถัดไปจะปลุกคุณ
const CK=()=>K.clock||null,DOW=['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];
const hmax=()=>S.hmax!=null?S.hmax:CK().hours,BLK=()=>CK().block||12;
// clock.step = นาทีต่อหนึ่งหน่วยเวลา (ค่าตั้งต้น 60) ตอน s14 เดินทีละสิบนาที · start.m นาทีเริ่ม · UT ป้ายสั้น DUR ป้ายเต็ม
const STP=Q=>(Q||CK()||{}).step||60,lmin=(hr,Q)=>{Q=Q||CK();return Q.start.h*60+(Q.start.m||0)+hr*STP(Q)};
const lhour=hr=>Math.floor(lmin(hr)/60)%24,lday=(hr,Q)=>((Q||CK()).start.dow+Math.floor(lmin(hr,Q)/1440))%7;
const hm=(hr,Q)=>{const m=lmin(hr,Q);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const clockStr=hr=>(STP()<60?'':DOW[lday(hr)]+' ')+hm(hr);
const DUR=(n,full)=>{if(!CK()||STP()===60)return n+(full?' ชั่วโมง':' ชม.');const t=n*STP(),h=Math.floor(t/60),m=t%60;return [h?h+(full?' ชั่วโมง':' ชม.'):'',m||!h?m+' นาที':''].filter(Boolean).join(' ')};
const UT=n=>DUR(n),atH=h=>STP()===60?'ชั่วโมงที่ '+h:'ตอน '+hm(h);
const slotOf=hr=>{const h=lhour(hr);return h>=6&&h<12?0:h>=12&&h<19?1:2};
const TIRE=()=>CK().tire||[18,30];// clock.tire=[อ่อนล้า, หมดแรง] · 0 = ตอนนี้ไม่มีความล้าและไม่มีปุ่มนอน
const tired=()=>!CK()||CK().tire===0?0:(S.awake||0)>=TIRE()[1]?2:(S.awake||0)>=TIRE()[0]?1:0;
let HC=null;// ราคาเป็นชั่วโมงของการกระทำที่กำลังทำ {h,off}
const costH=(h,off)=>{HC={h:h+tired(),off:!!off}};
const callOf=id=>(CK().calls||[]).find(c=>c.id===id);
const callOn=c=>!c.when||safe(()=>c.when(S));
function nextCall(){return (CK().calls||[]).filter(c=>!S.calls[c.id]&&c.at>S.hr&&c.at<hmax()&&callOn(c)).sort((a,b)=>a.at-b.at)[0]||null}
// ป้ายเวลาบนปุ่ม: ใช้กี่ชั่วโมง (รวมอ่อนล้า) และถ้าไปที่ไม่มีสัญญาณแล้วสายเข้าระหว่างนั้น บอกว่าจะพลาดสายไหน
function hLbl(h,off){if(!CK())return '';const n=h+tired(),c=nextCall();let t='ใช้ '+UT(n)+(tired()?' (อ่อนล้า +'+tired()+')':'');
  if(off)t+=c&&c.at<=S.hr+n?' · ไม่มีสัญญาณ จะพลาด'+(c.what||'สาย')+atH(c.at):' · ไม่มีสัญญาณ';
  if(S.hr+n>=hmax())t+=' · ถึงเส้นตาย';return t}
const tu=(h,off)=>CK()?hLbl(h,off):'ใช้หนึ่งช่วง';
function pass(h,off){const from=S.hr;S.hr=Math.min(hmax(),S.hr+Math.max(0,h));S.awake=(S.awake||0)+(S.hr-from);
  if(off)(CK().calls||[]).forEach(c=>{if(c.at>from&&c.at<=S.hr&&!S.calls[c.id]&&callOn(c))S.calls[c.id]={t:c.at,miss:1}});
  S.slot=slotOf(S.hr)}
// หลังเวลาเดิน: เส้นตาย > สายที่พลาด > สายที่ถึงเวลา > ครบช่วงสิบสองชั่วโมง (ไลน์กลุ่ม) > เล่นต่อ
function flow(){const Q=CK();S.node=null;
  if(S.hr>=hmax()){const o=Q.out&&Q.out(S);if(o&&o.end)return finish({id:o.end});if(o&&o.node&&NODE(o.node)){enter(o.node,'accuse');return}
    S.phase='accuse';S.tab='file';S.last={title:'หมดเวลา',text:K.deadline,delta:''};return}
  const ms=Object.keys(S.calls).find(id=>S.calls[id].miss&&!S.calls[id].seen&&callOf(id));
  if(ms){S.calls[ms].seen=1;const c=callOf(ms);if(c.miss&&NODE(c.miss)){if(S.last)S.last.chain=1;enter(c.miss,'flow');return}}
  const c=(Q.calls||[]).filter(c=>!S.calls[c.id]&&c.at<=S.hr&&callOn(c)).sort((a,b)=>a.at-b.at)[0];
  if(c){S.calls[c.id]={t:S.hr};if(S.last)S.last.chain=1;enter(c.node,'flow');return}
  if(Math.floor(S.hr/BLK())+1>S.day&&S.day<K.days){S.phase='dusk';return}
  S.phase='play';S.scene=HOME()}
// นอน: เต็มอิ่มหกชั่วโมงหรืองีบสองชั่วโมง สายที่จะเข้าก่อนตื่นปลุกคุณขึ้นมาก่อน (ได้นอนเท่าที่ถึงสาย)
const RESTS={full:{h:6,l:'นอนเต็มอิ่ม',cut:99},nap:{h:2,l:'งีบสั้นๆ',cut:8}};
function restH(k){const r=RESTS[k],c=nextCall();return Math.max(1,c&&c.at<S.hr+r.h?c.at-S.hr:r.h)}
function restLbl(k){const r=RESTS[k],n=restH(k),c=nextCall();return 'ใช้ '+UT(n)+(n<r.h?' · '+(c.what||'สาย')+atH(c.at)+' จะปลุกคุณ':'')+' · '+(k==='full'&&n>=r.h?'หายล้า':'ความล้าลดลง '+UT(Math.min(S.awake||0,n*(k==='full'?5:4))))}
function rest(k){if(!CK()||S.phase!=='play')return;const r=RESTS[k],n=restH(k),cut=k==='full'&&n>=r.h?(S.awake||0):Math.min(S.awake||0,n*(k==='full'?5:4));
  const left=Math.max(0,(S.awake||0)-cut);S.scene=HOME();SFX.play('paper');S.today.rest=k;S.rested=1;
  // pass() บวกชั่วโมงที่นอนเข้าไปในความล้า จึงหักออกก่อน ตื่นมาเหลือ left พอดี
  S.awake=left-n;HC={h:n,off:0};DJ.x=1;spend(r.l+' '+DUR(n,1),(K.clock.restText||{})[k]||'คุณเอนหลังบนโซฟาในออฟฟิศ โทรศัพท์วางบนอก เปิดเสียงดังสุด','ตื่นมาแล้วนับใหม่ เหลือความล้า '+UT(left))}
// ทางเลือกเฉพาะตอน: K.acts=[{id, l, s?(S), h, off?, when?(S), why?(S), node? | r?(S)=>[text,fx]}] ปุ่มในแท็บหอพัก
const actOf=id=>(K.acts||[]).find(a=>a.id===id);
function actWhy(a){if(S.phase!=='play')return '-';if(a.why){const w=safe(()=>a.why(S))&&a.why(S);if(w)return w}return ''}
function act(id){const a=actOf(id);if(!a||actWhy(a)||(a.when&&!safe(()=>a.when(S))))return;
  // a.free: ตั้งค่าแผนโดยไม่ใช้ช่วงเวลา (เช่นแบ่งอาหารครึ่งส่วน ปิดการชาร์จโทรศัพท์)
  const aT=a.t||(typeof a.l==='function'?a.l(S):a.l);(S.today.acts=S.today.acts||[]).push(id);
  if(a.free){const r=a.r(S);S.last={title:aT,text:r[0],delta:apply(r[1])};save();render();return}
  costH(a.h||1,a.off);
  // a.slot (ไม่ใช้นาฬิกาชั่วโมง): ฉากของการกระทำนี้ใช้หนึ่งช่วงเมื่อจบทั้งชุด เหมือนฉากที่เปิดจากการตรวจสถานที่ (ตอนที่ 8 อ่านสมุดเวร)
  if(a.node&&NODE(a.node)){const h=HC;HC=null;S.last=null;if(CK())pass(h.h,h.off);modal=null;sheet=null;enter(a.node,a.slot&&!CK()?'place':'flow');save();render();return}
  const r=a.r(S);spend(aT,r[0],apply(r[1]))}
// แผนที่ที่ซ่อน: K.map={title,intro,from:[clue],hr,off?,scene,cand:[{id,name,feat:[...],d}],feat:{k:text},ok,found(S)=>nodeId,wrong(S,id)=>[text,fx]}
const MP=()=>K.map||null,mapOn=()=>!!(MP()&&anyOf(MP().from)&&!(MP().done&&safe(()=>MP().done(S))));
function mapWhy(id){if(S.phase!=='play')return '-';if(S.mapTry.includes(id)&&id!==MP().ok)return 'ไปมาแล้ว ไม่มีใคร';return ''}
function mapGo(id){const M=MP();if(!M||mapWhy(id)||!mapOn())return;const c=M.cand.find(x=>x.id===id);if(!c)return;if(!S.mapTry.includes(id))S.mapTry.push(id);costH(M.hr||3,M.off);SFX.play('steps');
  if(id===M.ok){const h=HC;HC=null;pass(h.h,h.off);S.last=null;modal=null;sheet=null;S.scene=M.scene||S.scene;enter(M.found(S),'flow');save();render();return}
  const r=M.wrong(S,id);S.scene=c.scene||S.scene;spend('ไปที่'+c.name,r[0],apply(r[1]))}
function mapSheet(){const M=MP(),F=M.feat||{};
  return `<p class="empty">${M.intro}</p><div class="mapc">`+M.cand.map((c,i)=>{const x=S.mapX.includes(c.id),w=mapWhy(c.id);
    return `<div class="mapk ${x?'x':''}"><b>${i+1}. ${c.name}</b><span>${c.d}</span><span class="feat">${c.feat.map(f=>F[f]||f).join(' · ')}</span><div class="maprow"><button class="act" data-a="mapx" data-id="${c.id}">${x?'เอากลับมาคิด':'ตัดออก'}<small>จดไว้เอง · ไม่ใช้เวลา</small></button><button class="act danger" data-a="mapgo" data-id="${c.id}" ${w?'disabled':''}>ไปที่นี่<small>${w&&w!=='-'?w:hLbl(M.hr||3,M.off)}</small></button></div></div>`}).join('')+`</div>`}
// ป้ายรอบของไลน์กลุ่ม: ตอนนาฬิกาชั่วโมงใช้เวลาจริงตอนครบช่วง (KK = ไฟล์คดีของบันทึกนั้น)
function dLbl(d,night,KK){KK=KK||K;const Q=KK.clock;if(!Q)return (night?'คืนวันที่ ':'วันที่ ')+d;const hr=d*(Q.block||12);return (STP(Q)<60?'':DOW[lday(hr,Q)]+' ')+hm(hr,Q)}
// K.slotsToday(S) จำนวนช่วงของวันนี้ (ค่าเริ่มต้นสาม): ตอนที่ 10 วันในห้องขังเยี่ยมได้สองช่วง ช่วงประกันตัวกลับก่อนค่ำ (ไม่มีช่วงค่ำ)
// ภาพคนที่ยังไม่มีไฟล์ (เพิ่มทีหลังได้) ซ่อนกรอบภาพแทนไอคอนภาพแตก
const CALM=matchMedia('(prefers-reduced-motion: reduce)').matches;window.STILL_SCENE=CALM;
const IMGX=' onerror="this.style.visibility=\'hidden\'"';
const tryv=(f,d)=>{try{return f()}catch(e){return d}};
const SLN=()=>{if(!K||!K.slotsToday||CK()||!S)return 3;const n=tryv(()=>K.slotsToday(S),3);return n>=1&&n<=3?n:3};
// K.away(S) คืนข้อความเมื่อผู้ดูแลหอไม่ได้อยู่ที่หอ (ตอนที่ 10: ห้องขัง): ตรวจสถานที่ ดูแลหอ และอำนาจเจ้าของหอกดไม่ได้ บอกเหตุผลบนปุ่ม
// K.home ฉากหลักของวัน: ชื่อฉาก หรือฟังก์ชัน (S)=>ชื่อฉาก (ตอนที่ 10: วันในห้องขังเป็นห้องขัง)
function HOME(){const h=K&&K.home,d=K&&seasonOf(K)>1?'u_dorm':'ext';if(typeof h!=='function')return h||d;try{return (S&&h(S))||d}catch(e){return d}}
const AW=()=>K&&K.away&&S?(tryv(()=>K.away(S),'')||''):'';
let LW=null;function spend(title,text,delta){({text,delta}=mgNote(text,delta));S.last={title,text,delta,...(LW||{})};LW=null;modal=null;sheet=null;
  if(CK()){const h=HC||{h:1+tired(),off:0};HC=null;const c0=S.hr;pass(h.h,h.off);S.last.hr=[c0,S.hr];flow();save();render();return}
  S.slot++;
  if(S.slot>=SLN()){if(S.day<K.days)S.phase='dusk';else{S.phase='accuse';S.tab='file';S.last={title:'หมดเวลา',text:K.deadline,delta:''}}}
  save();render()}
function nextDay(){const R=S.arcR||{},nm=w=>P[w]?P[w].name:'';let notes=[];
  // การ์ดผลที่ยังไม่ได้บันทึก (ฉากกลางคืนของตอนนาฬิกาเดินเข้าวันใหม่โดยไม่ผ่าน save) จดลงบันทึกของวันนี้ก่อน
  djHook();
  // เรื่องส่วนตัวที่ช่วยออกบิลได้ครั้งเดียว: ใช้กับค่าซ่อมจุกจิกหรือเงินติดลบครั้งแรก
  const bail=why=>{if(!R.bail||R.bailUsed)return false;R.bailUsed=1;notes.push(why+' แต่'+nm(R.bail)+'ออกให้ก่อน');return true};
  // K.upkeep(S,{bail,nm,note}) แทนค่าเช่า ค่าน้ำไฟ การทรุดของหอ และความกังวลรายคืนทั้งหมด (ตอนที่ 5: ของกลางศูนย์พักพิง)
  if(K.upkeep)K.upkeep(S,{bail,nm,note:t=>notes.push(t)});else{
  const rent=300+(S.trust>=60?300:S.trust>=40?150:0)+(R.rent?150:0);let inc=rent-300;notes.push(TX('rentNote',{n:rent})+(R.rent?' ('+TX('rentFriend',{name:nm(R.rent)})+')':''),'ค่าน้ำค่าไฟ −300');
  const dec=R.fix?1:4;S.cond=clamp(S.cond-dec);notes.push(R.fix?'ตึกเก่าทรุดลง แต่'+nm(R.fix)+'ซ่อมจุกจิกให้ทุกคืน สภาพหอ −1':'ตึกเก่าทรุดลง สภาพหอ −4');
  if(S.cond<40){if(!bail('หอทรุดโทรม ค่าซ่อมจุกจิก 400')){inc-=400;S.trust=clamp(S.trust-3);notes.push('หอทรุดโทรม ค่าซ่อมจุกจิก −400 ความไว้ใจ −3')}}
  if(S.day>=3){if(R.calm)notes.push(TX('calmNote',{name:nm(R.calm)}));else{S.trust=clamp(S.trust-2);notes.push(TX('worryNote'))}}
  S.money+=inc;if(S.money<0&&!bail(TX('debtNote'))){S.trust=clamp(S.trust-5);notes.push(TX('debtNote')+' ความไว้ใจ −5')}}
  // K.nightly(S,{apply}) ตอนกลางคืนหลังค่าเช่า: ฝ่ายคนร้ายทำอะไรต่อ (ตอนที่ 6) คืน {cards:[{h,text,delta,cls?,html?}], end?} (cls กับ html ตอนที่ 9: การ์ดพอดแคสต์)
  const nx=K.nightly?K.nightly(S,{apply:e=>apply(e)}):null;
  logDay();
  if(nx&&nx.end)return finish({id:nx.end});
  if(S.trust<=10)return finish({id:'empty'});
  // กล้องหน้าหอ: ทุกคืนหลังติดตั้ง เอนจินเปิดภาพของคืนนั้นจาก K.cam
  let cam=null;if(S.pw.cam&&K.cam){const x=K.cam.find(c=>c.day===S.day);if(x){const d=x.clue?apply({clue:x.clue}):'';cam={text:x.text,delta:d}}}
  // ข้อความที่ถูกยกเลิกเมื่อคืน: กล้องหน้าหอเห็นจอ หรือมีคนแคปไว้
  const dl=[];(((K.chat||{}).del)||[]).forEach(x=>{const s=S.del[x.id],A=x.alt;if(!s||s.r||s.d!==S.day||!A)return;
    if(A.by==='cam'?S.pw.cam:(here(A.by)&&(!A.when||safe(()=>A.when(S))))){s.r=A.by==='cam'?'cam':'shot';dl.push({by:A.by,text:A.text,delta:apply(x.fx||{})})}});
  S.day++;S.slot=CK()?slotOf(S.hr):0;S.scene=HOME();S.today=newToday();
  // ผลที่ผัดไว้มาถึง
  const due=[];S.due=(S.due||[]).filter(x=>{if(x.day>S.day)return true;due.push({t:x.t,text:x.text,delta:apply(x.fx)});return false});
  S.last={title:CK()?CK().rollTitle||'ครึ่งวันผ่านไป':'คืนผ่านไป',text:'',delta:notes.join(' · '),cam,due,dl,roll:1,xc:(nx&&nx.cards)||null};
  nudge();
  drawEvent();
  const m=K.morning[S.day],e=m?null:evNow();if(m)enter(m,'play');else if(e)enter(e,'play');else if(CK())flow();else S.phase='play';save();rwKeep();render()}
// ---------- ย้อนกลับไปกลางคดี: เก็บสถานะต้นวันของสองวัน (วันที่ K.days-3 กับ K.days-2 · ตอนนาฬิกาคือช่วงของ S.day) ไว้ใน <save>_rw ของเครื่องนี้ ----------
// จบแบบที่ไม่ใช่ตอนจบดีที่สุดแล้วกลับไปวันนั้นได้โดยไม่ต้องเริ่มใหม่ เกณฑ์และหลักฐานที่ต้องใช้เท่าเดิม หลักฐานที่ได้หลังจากนั้นหายไป
// {sd: เมล็ดของรอบนี้ (รอบใหม่ = ทิ้งของเก่า), ts, s:{วัน:สถานะ}} · เก็บไม่เกิน RWEP ตอนล่าสุด กันที่เก็บเต็ม
const RWEP=3,rwKey=id=>CASES[id].save+'_rw',rwDays=()=>[K.days-3,K.days-2].filter(d=>d>1);
function rwKeep(){if(!rwDays().includes(S.day)||['end','intro'].includes(S.phase))return;const k=rwKey(K.id),o=LS.get(k,null),r=o&&o.sd===S.seed&&o.s?o:{sd:S.seed,s:{}};r.ts=Date.now();r.s[S.day]=S;
  ORDER.filter(id=>id!==K.id).map(id=>[rwKey(id),(LS.get(rwKey(id),null)||{}).ts||0]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(RWEP-1).forEach(x=>{try{localStorage.removeItem(x[0])}catch(e){}});LS.set(k,r)}
const rwGet=()=>{const o=LS.get(rwKey(K.id),null);return o&&S&&o.sd===S.seed&&o.s?rwDays().filter(d=>o.s[d]&&o.s[d].v===2).map(d=>[d,o.s[d]]):[]};
const rwOn=()=>!!(S&&S.phase==='end'&&S.end&&S.end.id!==(K.ENDS.best?'best':K.good[0])&&rwGet().length);
function rwCard(){if(!rwOn())return '';
  return `<div class="card rw"><span class="stampmark">ย้อนกลับ</span><h2>กลับไปแก้มือ</h2><p>ไม่ต้องเริ่มใหม่ตั้งแต่ต้น เลือกจุดที่อยากกลับไป สิ่งที่ทำและหลักฐานที่ได้หลังจากนั้นจะหายไป เกณฑ์ปิดคดีเท่าเดิม และตอนจบที่เจอแล้วยังอยู่ในสมุดคดี</p></div>
  <div class="btns" style="margin-bottom:12px">${rwGet().slice().reverse().map(([d,s])=>`<button class="act" data-a="rewind" data-d="${d}">${CK()?'กลับไปตอน '+clockStr(s.hr):'กลับไปเช้าวันที่ '+d}<small>ตอนนั้นมีหลักฐาน ${(s.clues||[]).length} ชิ้น · ${CK()?'เหลืออีก '+DUR(Math.max(0,(s.hmax!=null?s.hmax:CK().hours)-s.hr),1):'เหลืออีก '+(K.days-d+1)+' วัน'}</small></button>`).join('')}</div>`}
function rewind(d){if(!rwOn())return;const o=LS.get(rwKey(K.id),null),s=o.s[d];if(!s)return;const n=(S.rw||0)+1;stat('rw',K.id+'.'+d);
  Object.keys(o.s).forEach(x=>{if(+x>d)delete o.s[x]});LS.set(rwKey(K.id),o);// วันหลังจากนั้นเก็บใหม่ตามทางที่เดินรอบนี้
  menu=false;book=false;modal=null;sheet=null;fresh_clues=[];DJ={};DJC=[];docsNow=[];MGC=null;S=revive(JSON.parse(JSON.stringify(s)));S.rw=n;save();render();window.scrollTo(0,0)}
function logDay(){S.dlog=(S.dlog||[]).filter(x=>x.d!==S.day);S.dlog.push({d:S.day,t:S.trust,h:S.heat,n:S.clues.length})}
// กล้องหน้าหอลดค่าถูกจับตาจากเหตุการณ์กลางดึกลง 2
const camAdj=(n,fx)=>S.pw.cam&&n.night&&S.after==='sleep'&&fx.heat>0?{...fx,heat:Math.max(0,fx.heat-2)}:fx;
function pick(i){const n=NODE(S.node)(S),c=n.choices[i];if(!c||(c.off&&c.off(S)))return;
  // ทางเลือกที่มี mg:id เปิดมินิเกมก่อน (K.mg ที่ at:{pick:nodeId}) ผลของมินิเกมอยู่ใน S.mgs[id].r ให้ c.r(S) อ่านได้ (ตอนที่ 7)
  if(c.mg&&mgGate({k:'pick',mg:c.mg,i,node:S.node}))return;
  let r=typeof c.r==='function'?c.r(S):c.r;let fx=camAdj(n,r[1]||{});
  S.hist[S.node]=i;S.hist['t_'+S.node]=n.title;
  // ชั่วโมงของทางเลือกในฉาก (c.h) เดินก่อนผล ป้ายบนปุ่มบอกไว้แล้ว
  let hh=null;if(CK()&&c.h){const c0=S.hr;pass(c.h+tired(),c.nos);hh=[c0,S.hr]}
  const d0=apply(fx),nx=r[2],mn=mgNote(r[0],d0),d=mn.delta;
  S.last={title:n.title,text:mn.text,delta:d,dk:1,pk:c.l};if(hh)S.last.hr=hh;if(n.skin)S.last.era=n.chip||n.stamp||'';if(S.after==='sleep')S.last.nt=1;
  // ผัดไว้ก่อน: later:{d,t,text,fx} มาถึงตอนเช้าอีก d วัน
  if(c.later)S.due.push({day:Math.min(K.days,S.day+c.later.d),t:c.later.t,text:c.later.text,fx:c.later.fx});
  if(c.bail){S.arcR.bailUsed=1}
  if(nx&&nx.end)return finish({id:nx.end});
  const fromPlace=S.after==='place';
  // ต่อฉากเหตุการณ์: next เป็น {node:id} หรือฉากมี then(S) ที่คืน id ของฉากถัดไป ถ้าเช้านี้ไม่มีฉากต่อ เหตุสุ่มของวันนี้จะต่อท้าย
  // ฉากหลังยื่นสรุป (after:'accuse') ต่อได้เฉพาะ next แบบ {node} ที่เขียนไว้ตรงๆ (ตอนที่ 10: ศาลนัดสุดท้ายหลายฉาก) ไม่งั้นกลับหน้ายื่นสรุปเหมือนเดิม
  let nn=nx!=='back'&&(S.after!=='accuse'?((nx&&nx.node)||(n.then&&n.then(S))):(nx&&nx.node));
  if(nn&&S.after==='play'&&S.ev)S.ev.skip=1;
  if(!nn&&nx!=='back'&&S.after==='play')nn=evNow();
  if(nn&&NODE(nn)){S.last.chain=1;enter(nn,S.after);save();render();return}
  if(nx==='back'||S.after==='accuse'){S.acc=null;S.phase='accuse';S.tab='file'}
  else if(S.after==='sleep'){if(CK()){S.node=null;nextDay();return}S.phase='sleep'}
  else if(CK()&&!fromPlace){flow();save();render();return}
  else{S.phase='play';S.scene=HOME()}
  S.node=null;if(fromPlace&&S.phase==='play')slotUp();save();render()}
function talk(w){const st=stage(w);S.scene=P[w].scene;modal={who:w,st,i:S.talk[w]};render()}
const tH=w=>P[w].hr||1,pH=pl=>pl.hr||2,MH={fix:2,meal:2,rent:1,low:2};
const GATE=45,gated=w=>P[w].kind==='s'&&!P[w].outsider;
// ขั้นถัดไปหลังเลือก: 'stay' อยู่ขั้นเดิม ตัวเลข = กระโดดไปขั้นนั้น ไม่ระบุ = ขั้นถัดไป
function adv(w,next){if(next==='stay')return;if(typeof next==='number')S.talk[w]=next;else S.talk[w]++}
const dodge=w=>P[w].name+'ยิ้มสุภาพแล้วเปลี่ยนเรื่อง คุณยังเป็นคนแปลกหน้าของที่นี่ ถามดีๆ จะได้ผลเมื่อความไว้ใจถึง '+GATE;
// ผู้เช่าที่ถูกขู่ไม่ยอมคุยดีๆ อีก ถ้าขั้นนั้นไม่มีทางกดดัน เอนจินสร้าง "พูดห้วนๆ" จากคำถามดี
const gfx=f=>{f={...(f||{})};if(f.trust>0)f.trust=Math.ceil(f.trust/2);return f},pfx=f=>({...(f||{}),heat:((f&&f.heat)||0)+3}),talkLbl=(k,f)=>[k,fxLbl(f)].filter(Boolean).join(' · ');
const harsh=st=>st.p||(st.g&&['พูดห้วนๆ: '+st.g[0],st.g[1],(({trust,...o})=>({...o,trust:(trust<0?trust:0)-2}))(st.g[2]||{})]);
function answer(k){const {who,st}=modal;if(mgGate({k:'talk',w:who,i:modal.i,a:k}))return;let c=k==='h'?harsh(st):k==='m'?[st.memo.label,...st.memo.r]:st[k],fx={...c[2]},text=c[1];
  if(k==='p'||k==='h'){fx.heat=(fx.heat||0)+3;S.used.pr++;S.today.pr.push(who)}
  if(k==='g'||k==='m'){if(fx.trust>0)fx.trust=Math.ceil(fx.trust/2);
    if(fx.clue&&gated(who)&&S.trust<GATE){fx={stay:1};text=dodge(who)}else{S.today.g.push(who);S.gentle[who]=(S.gentle[who]||0)+1}}
  if(k==='m'&&!fx.stay)S.used.memo++;
  const t0=S.trust,d=apply(fx),md=Math.sign(S.trust-t0);if(!fx.stay)adv(who,k==='m'?c[3]:undefined);if(fx.stay)DJ.x=1;else DJ.w=who;
  costH(tH(who),P[who].off);SFX.play(P[who].phone?'ring':'talk');LW={w:who,md};spend((P[who].phone?'โทรหา':'คุยกับ')+P[who].name,text,d)}
// ---------- จับโกหก: ขั้นที่มี lie:{id?,clue,t,stmt?,ok:[text,fx,next],bad:[text,fx]} ----------
const lieId=(w,i,L)=>L.id||w+'.'+i;
function lieOpen(){const {who,st,i}=modal;return st&&st.lie&&!S.broke.includes(lieId(who,i,st.lie))}
function present(c){const {who,st,i}=modal,L=st.lie,ok=[].concat(L.clue).includes(c);let text,d;
  if(ok){DJ.w=who;d=apply(L.ok[1]);S.broke.push(lieId(who,i,L));S.today.lie=1;adv(who,L.ok[2]);text=L.ok[0];SFX.play('sting')}
  else{DJ.x=1;d=apply({...(L.bad[1]||{}),stay:1});text=L.bad[0];SFX.play('talk')}
  LW={w:who,md:ok?0:-1};costH(tH(who),P[who].off);spend('ยื่นหลักฐานแย้ง'+P[who].name,'คุณยื่น “'+C[c].t+'” ให้ดู '+text,d)}
function allLies(){const out=[];Object.keys(T).forEach(w=>T[w].forEach((st,i)=>st.lie&&out.push({w,i,id:lieId(w,i,st.lie),L:st.lie})));return out}
// ---------- กระดานเทียบคำให้การ: K.board={title?, intro?, miss?, times:[...], rows:{w:{from:clue, cells:{time:text}}}, lies:[{id, who, at, clue:[...], fix, ok:[text,fx], bad?:[text,fx]}]} ----------
// แถวของแต่ละคนเปิดเมื่อถือหลักฐาน from (คำให้การของคืนนั้น) แตะช่องที่คิดว่าไม่จริง แล้วยื่นหลักฐานที่ค้าน ใช้หนึ่งช่วงทุกครั้ง ถูกได้ ok ผิดได้ bad หรือ miss
const BD=()=>K.board||null,bRow=w=>{const r=BD().rows[w];return !!(r&&[].concat(r.from).some(has))},bLie=(w,at)=>BD().lies.find(l=>l.who===w&&l.at===at);
function boardTry(c){const B=BD(),x=sheet&&sheet.cell;if(!B||!x||S.phase!=='play'||!has(c)||!bRow(x.w))return;const L=bLie(x.w,x.at),nm=P[x.w].name;
  if(L&&S.brd.includes(L.id))return;S.today.brd=1;costH(1);const head='คุณวาง “'+C[c].t+'” ไว้ข้างช่อง '+x.at+' ของ'+nm+' ';
  if(L&&[].concat(L.clue).includes(c)){S.brd.push(L.id);SFX.play('sting');spend('เทียบคำให้การ: '+nm,head+L.ok[0],apply(L.ok[1]))}
  else{DJ.x=1;const bad=(L&&L.bad)||[B.miss||'สองอย่างนี้ไม่ได้ขัดกันจริง คุณนั่งจ้องกระดานจนหมดช่วง',{}];SFX.play('talk');spend('เทียบคำให้การ: '+nm,head+bad[0],apply(bad[1]))}}
function boardSheet(){const B=BD(),ws=Object.keys(B.rows),x=sheet.cell;
  // เกินสี่คน: คนเป็นแถว เวลาเป็นคอลัมน์ ช่องจึงกว้างพอที่จอ 320
  const wide=ws.length>4,cell=(w,t)=>{const on=bRow(w),tx=on?(B.rows[w].cells[t]||'ไม่ได้พูดถึง'):'ยังไม่ได้ให้การ',L=bLie(w,t),br=L&&S.brd.includes(L.id),sel=x&&x.w===w&&x.at===t;
    return `<button class="bc ${br?'br':''} ${sel?'on':''} ${on&&B.rows[w].cells[t]?'':'off'}" data-a="bcell" data-w="${w}" data-t="${t}" ${on&&!br&&B.rows[w].cells[t]?'':'disabled'}>${br?`<s>${tx}</s><em>${L.fix}</em>`:tx}</button>`};
  let b=`<p class="empty">${B.intro||'คำให้การของแต่ละคนเรียงตามเวลา แตะช่องที่คิดว่าไม่จริง แล้วยื่นหลักฐานที่ค้าน'}</p><div class="board" style="grid-template-columns:${wide?'52px repeat('+B.times.length:'42px repeat('+ws.length},minmax(0,1fr))"><b></b>`+
   (wide?B.times.map(t=>`<b>${t}</b>`).join('')+ws.map(w=>`<i>${P[w].name}</i>`+B.times.map(t=>cell(w,t)).join('')).join(''):
    ws.map(w=>`<b>${P[w].name}</b>`).join('')+B.times.map(t=>`<i>${t}</i>`+ws.map(w=>cell(w,t)).join('')).join(''))+`</div>`;
  if(!x)return b+`<p class="empty">หักล้างแล้ว ${S.brd.length} จาก ${B.lies.length} ช่อง</p>`;
  b+=`<p class="risk">ช่องที่เลือก: ${P[x.w].name} เวลา ${x.at} “${B.rows[x.w].cells[x.at]}” เลือกหลักฐานที่ขัดกับช่องนี้ · ${tu(1)} · ถ้าไม่ขัดกันจริง ${CK()?'เสียเวลาเปล่า':'เสียช่วงเปล่า'}</p>`;
  return b+(S.phase!=='play'?`<p class="empty">ตอนนี้อ่านได้อย่างเดียว</p>`:S.clues.map(c=>`<button class="act" data-a="bopt" data-c="${c}">${C[c].t}<small>${KN[C[c].k]}</small></button>`).join(''))}
// ---------- กระดานลำดับเหตุการณ์: K.chain={title, intro, times:[...], who:[w...], acts:[{id, what, from:[clue], hint, w, at, proof:[clue], ok:[text,fx]}], clear?:{w:S=>bool}, tag?(S,w)=>{c,t}|null} ----------
// แต่ละชิ้นขึ้นบนกระดานเมื่อถือหลักฐาน from ผู้เล่นเลือกเวลา คน และหลักฐานที่พิสูจน์ แล้ววางลงกระดาน ใช้หนึ่งช่วงทุกครั้ง
// ไม่ตรง: บอกว่าส่วนไหนยังไม่ตรง ตามลำดับ หลักฐาน > คน > เวลา (ไม่บอกคำตอบ) · ตรง: เก็บใน S.chain และได้ผล ok
const CH=()=>K.chain||null,chOpen=a=>anyOf(a.from),chDone=id=>(S.chain||[]).includes(id);
function chTag(w){const X=CH();const t=X.tag&&X.tag(S,w);if(t)return t;const i=X.acts.findIndex(a=>a.w===w&&chDone(a.id));
  if(i>=0)return {c:'in',t:'มีส่วน: ชิ้นที่ '+(i+1)};if(X.clear&&X.clear[w]&&safe(()=>X.clear[w](S)))return {c:'clear',t:'พ้นข้อสงสัย'};return {c:'q',t:'ยังไม่รู้'}}
function chStrip(){const X=CH();if(!X)return '';return `<div class="strip">`+sus().map(w=>{const g=chTag(w);return `<span class="sus ${g.c}"><img src="${PIC(w)}" alt="" width="28" height="28"${IMGX}><b>${P[w].name}</b><em>${g.t}</em></span>`}).join('')+`</div>`}
function chWhy(){if(S.phase!=='play')return '-';const x=sheet;if(!x||!x.a)return 'เลือกชิ้นก่อน';if(!x.t)return 'ยังไม่ได้เลือกเวลา';if(!x.w)return 'ยังไม่ได้เลือกคน';if(!x.c)return 'ยังไม่ได้เลือกหลักฐาน';return ''}
function chainTry(){const X=CH(),x=sheet;if(!X||chWhy()||!has(x.c))return;const a=X.acts.find(y=>y.id===x.a);if(!a||chDone(a.id)||!chOpen(a))return;
  const n=X.acts.indexOf(a)+1,head='คุณวาง “'+C[x.c].t+'” ไว้ใต้ชิ้นที่ '+n+' เขียนว่า '+x.t+' · '+P[x.w].name+' ';S.today.chain=1;
  const okC=[].concat(a.proof).includes(x.c),okW=x.w===a.w,okT=[].concat(a.at).includes(x.t);
  // วางถูกไม่ใช้ช่วงเวลา วางผิดเสียหนึ่งช่วง
  if(okC&&okW&&okT){S.chain.push(a.id);SFX.play('sting');const t='ลำดับเหตุการณ์: ชิ้นที่ '+n,m=mgNote(head+a.ok[0],apply(a.ok[1]));S.last={title:t,text:m.text,delta:m.delta};modal=null;sheet=null;save();render();return}
  costH(1);DJ.x=1;
  const why=!okC?(X.missC||'หลักฐานชิ้นนี้ไม่ได้พิสูจน์ชิ้นนี้ ลองหาของที่บอกว่ามันเกิดขึ้นอย่างไร'):!okW?(X.missW||'หลักฐานถูกชิ้นแล้ว แต่มันไม่ได้ชี้ไปที่คนนี้'):(X.missT||'หลักฐานกับคนตรงกันแล้ว แต่เวลาไม่ตรงกับที่หลักฐานบอก');
  S.chainTry.push(a.id+':'+(okC?1:0)+(okW?1:0)+(okT?1:0));SFX.play('talk');spend('ลำดับเหตุการณ์: ชิ้นที่ '+n,head+why,'')}
function chainSheet(){const X=CH(),x=sheet;let b=`<p class="empty">${X.intro}</p>`+chStrip()+`<div class="chain">`;
  X.acts.forEach((a,i)=>{const d=chDone(a.id),o=chOpen(a),sel=x.a===a.id;
    b+=`<div class="chl ${d?'ok':''} ${sel?'on':''}"><i>${d?a.at:'?'}</i><div><b>ชิ้นที่ ${i+1}${d?' · '+P[a.w].name:''}</b><span>${o||d?a.what:'ยังไม่รู้ว่ามีชิ้นนี้ · '+(a.hint||'')}</span>${!d&&o?`<button class="act" data-a="chsel" data-id="${a.id}" ${S.phase==='play'?'':'disabled'}>${sel?'กำลังเลือกชิ้นนี้':'โยงชิ้นนี้'}<small>${S.phase==='play'?'เลือกเวลา คน และหลักฐาน':'ตอนนี้อ่านได้อย่างเดียว'}</small></button>`:''}</div></div>`});
  b+=`</div>`;if(!x.a)return b+`<p class="empty">โยงแล้ว ${S.chain.length} จาก ${X.acts.length} ชิ้น</p>`;
  const chip=(k,v,t)=>`<button class="chip2 ${x[k]===v?'on':''}" data-a="chpick" data-k="${k}" data-v="${v}">${t}</button>`,w=chWhy();
  b+=`<h4 class="chh">เวลา</h4><div class="chips">${X.times.map(t=>chip('t',t,t)).join('')}</div><h4 class="chh">ใคร</h4><div class="chips">${X.who.filter(w=>!P[w].show||P[w].show(S)).map(w=>chip('w',w,P[w].name)).join('')}</div>
   <h4 class="chh">หลักฐานที่พิสูจน์</h4><div class="chips">${S.clues.map(c=>chip('c',c,C[c].t)).join('')}</div>
   <p class="risk">วางถูกไม่ใช้ช่วงเวลา · วางผิดเสีย${CK()?tu(1):'หนึ่งช่วง'} กระดานบอกแค่ว่าส่วนไหนยังไม่ตรง</p><button class="act danger" data-a="chgo" ${w?'disabled':''}>วางลงกระดาน<small style="color:#fff">${w&&w!=='-'?w:'ถูกไม่เสียเวลา · ผิดเสีย'+(CK()?tu(1):'หนึ่งช่วง')}</small></button>`;
  return b}
// ---------- ตรวจซ้ำ: C[c].re={need?:[clue...](มีอย่างน้อยหนึ่ง), cond?(S), hint, text, fx, planted?} ใช้หนึ่งช่วง ครั้งเดียวต่อชิ้น ----------
// ปุ่มขึ้นบนหลักฐานทุกชิ้นที่มี re ทั้งของจริงและของที่ถูกวาง จึงไม่บอกล่วงหน้าว่าชิ้นไหนถูกวาง เก็บใน S.re
function reWhy(c){const R=C[c].re;if(S.phase!=='play')return '-';if(!anyOf(R.need)||(R.cond&&!safe(()=>R.cond(S))))return R.hint||'ยังไม่มีอะไรให้เทียบ';return ''}
function recheck(c){const R=C[c]&&C[c].re;if(!R||!has(c)||S.re.includes(c)||reWhy(c))return;if(mgGate({k:'re',c}))return;S.re.push(c);S.today.re=c;SFX.play('search');costH(1);spend('ตรวจซ้ำ: '+C[c].t,R.text,apply(R.fx))}
const reTag=c=>{const R=C[c].re;if(!R)return '';if(S.re.includes(c))return `<em class="${R.planted?'':'ok'}">${R.planted?'ตรวจซ้ำแล้ว: ของชิ้นนี้ถูกวางไว้':'ตรวจซ้ำแล้ว'}</em>`;
  const w=reWhy(c);return `<button class="reb" data-a="recheck" data-c="${c}" ${w?'disabled':''}>ตรวจซ้ำ<small>${w&&w!=='-'?w:tu(1)}</small></button>`};
// ---------- มินิเกม (minigames.js): K.mg=[{id, type, at, title, intro?, cfg?, win?, fail?, skip?}] ----------
// at: {ins:placeId, step?} | {talk:who, stage, a?:['g','p']} | {re:clue} ขึ้นแทนการกระทำเดิมเมื่อผู้เล่นกดปุ่มนั้น
// ชนะ: ได้ผลของการกระทำเดิม + win.fx · ข้าม: ได้ผลเดิม + skip.fx (ราคาบนปุ่ม) · พลาด: fail.fx เสียหนึ่งช่วง การกระทำเดิมยังอยู่ ลองใหม่หรือข้ามได้ช่วงหลัง
// ?nomg=1 ข้ามทุกอันอัตโนมัติ (จ่ายราคาข้าม) สำหรับบอต · เมล็ดของแต่ละรอบมาจาก S.seed + id + ครั้งที่เล่น โหลดใหม่ได้ด่านเดิม
const NOMG=QS.get('nomg')==='1';
const MGDEF={
 lock:{win:{t:'ไม่มีใครเห็นคุณ',fx:{heat:-2}},fail:{fx:{heat:5}},skip:{l:'ไม่สะเดาะ ไปขอกุญแจตรงๆ',t:'คุณไปขอกุญแจตรงๆ คนรู้ว่าคุณเข้าไปค้น',fx:{trust:-3}}},
 tear:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'เก็บเศษกระดาษไปให้ต้นสแกนต่อในคอม',t:'ต้นสแกนแล้วต่อภาพให้ในคอม ระหว่างนั้นเพื่อนในไลฟ์ของเขาเห็นกระดาษไปด้วย',fx:{heat:4}}},
 cctv:{win:{t:'',fx:{}},fail:{fx:{heat:3}},skip:{l:'กรอดูเร็วๆ ทั้งคืนแบบไม่ละเอียด',t:'คุณกรอทั้งคืนจนเจอเอง แต่นั่งหน้าจอนานจนมีคนเห็น',fx:{heat:4}}},
 safe:{win:{t:'',fx:{}},fail:{fx:{heat:4}},skip:{l:'ลองทุกรหัสที่นึกออกจนเปิดได้',t:'คุณกดรหัสไปเรื่อยจนเครื่องยอม เสียงปี๊ดดังไปทั้งชั้น',fx:{heat:5}}},
 talk:{win:{t:'เขาพูดออกมาเองโดยไม่ต้องบังคับ',fx:{trust:2}},fail:{fx:{trust:-2}},skip:{l:'ถามตรงๆ ไม่ดูจังหวะ',t:'คุณถามตรงๆ จนได้คำตอบ แต่คนที่ได้ยินมองคุณไม่เหมือนเดิม',fx:{trust:-3}}},
 // ถอดรหัสจดหมาย (ตอนที่ 9): ข้ามคือขอให้คนหนึ่งช่วยถอด (คดีตั้งชื่อคนใน skip.l) คำใบ้แต่ละขั้นมีราคา cfg.hfx คิดตอนจบรวมกับผลของทางนั้น
 cipher:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ขอให้คนช่วยถอด',t:'',fx:{trust:-1}}},
 // แผงรับสาย หารอยต่อ อายัดให้ทัน (ซีซั่น 3) ข้ามคือให้คนอื่นหรือระบบทำแทน คดีตั้งชื่อคนใน skip.l
 line:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'โอนสายให้คนข้าง ๆ',t:'',fx:{trust:-2}}},
 splice:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้โปรแกรมหาให้',t:'',fx:{heat:3}}},
 flow:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ส่งให้โต๊ะกลางอายัดตามคิว',t:'',fx:{trust:-1}}},
 // จับข้อความ เทียบเสียง วิ่ง เคาะตอบ (ใช้ในตอนหลักตั้งแต่ s18)
 feed:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'อ่านย้อนหลังทีเดียว',t:'',fx:{trust:-2}}},
 sync:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นฟังแทน',t:'',fx:{trust:-2}}},
 run:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นไปแทน',t:'',fx:{trust:-2}}},
 knock:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นเคาะแทน',t:'',fx:{trust:-2}}},
 draft:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นหาแทน',t:'',fx:{trust:-2}}},
 film:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นส่องแทน',t:'',fx:{trust:-2}}},
 dig:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นล้างให้',t:'',fx:{trust:-2}}},
 shade:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นจัดแสงแทน',t:'',fx:{trust:-2}}},
 drum:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นตีให้ฟัง',t:'',fx:{trust:-2}}},
 maze:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'เดินอ้อมถนนใหญ่',t:'',fx:{trust:-2}}},
 hush:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'เดินไปตรง ๆ',t:'',fx:{trust:-2}}},
 beam:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นจัดให้',t:'',fx:{trust:-2}}},
 reel:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นเรียงให้',t:'',fx:{trust:-2}}},
 take:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นดูแทน',t:'',fx:{trust:-2}}},
 face:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นดูแทน',t:'',fx:{trust:-2}}},
 gap:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'คลานไปแทน',t:'',fx:{trust:-2}}},
 berth:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นจัดให้',t:'',fx:{trust:-2}}},
 shunt:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นบอกทีละขั้น',t:'',fx:{trust:-2}}},
 punch:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นคัดแทน',t:'',fx:{trust:-2}}},
 wake:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนที่รู้จักทั้งซอยชี้ให้',t:'',fx:{trust:-2}}},
 dunk:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นตวงแทน',t:'',fx:{trust:-2}}},
 lamp:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'พายเรือเข้าไปจับเรียงด้วยมือ',t:'',fx:{cond:-2}}},
 seal:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนที่ถือตราส่องให้',t:'',fx:{trust:-2}}},
 stub:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนอื่นไล่ดูทีละแผ่น',t:'',fx:{trust:-2}}},
 wire:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนที่รู้เรื่องสายไล่ให้',t:'',fx:{trust:-2}}},
 type:{win:{t:'',fx:{}},fail:{t:'',fx:{}},skip:{l:'ให้คนที่เรียงพิมพ์เป็นเรียงให้',t:'',fx:{trust:-2}}},
 hold:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นพูดแทน',t:'',fx:{trust:-2}}},
 breath:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นฟังแทน',t:'',fx:{trust:-2}}},
 tree:{win:{t:'',fx:{}},fail:{fx:{}},skip:{l:'ให้คนอื่นช่วยเรียง',t:'',fx:{trust:-2}}}};
// ราคาคำใบ้ที่ใช้ไปในมินิเกม (ถอดรหัส): รวม cfg.hfx ขั้นที่ใช้ เข้ากับผลของทางที่จบ
const mgHx=(h,ex,fx)=>{const n=Math.min((ex&&ex.hints)||0,((h.cfg||{}).hfx||[]).length),o={...(fx||{})};for(let i=0;i<n;i++){const f=h.cfg.hfx[i];Object.keys(f).forEach(k=>{if(typeof f[k]==='number')o[k]=(o[k]||0)+f[k]})}return o};
const mgHook=id=>(K.mg||[]).find(h=>h.id===id);
// ข้อความและผลของแต่ละทางในมินิเกม: ค่าตั้งต้นตามแบบ ทับด้วย h.win / h.fail / h.skip ของคดี
function mgOut(h){let D=MGDEF[h.type];const o={};if(h.type==='tear')D={...D,skip:{...D.skip,l:TX('tearSkip'),t:TX('tearSkipText')}};['win','fail','skip'].forEach(k=>o[k]={...D[k],...(h[k]||{}),fx:{...D[k].fx,...((h[k]||{}).fx||{})}});
  o.win.l=(o.win.fx.clue?'อาจเจอของเพิ่ม':'ได้สิ่งที่มาหา')+(fxLbl(o.win.fx)?' · '+fxLbl(o.win.fx):'');
  o.fail.l=(CK()?'เสียเวลาของการกระทำนี้ ('+mgHL(h)+')':'เสียช่วงนี้ไป')+(fxLbl(o.fail.fx)?' · '+fxLbl(o.fail.fx):'')+(CK()?' · ลองใหม่หรือข้ามได้ทีหลัง':' · ลองใหม่หรือข้ามได้ช่วงหลัง');o.skip.c=(fxLbl(o.skip.fx)||'ไม่เปลี่ยนค่าใด')+' · ได้สิ่งที่มาหา';
  // มินิเกมในฉาก (at.pick) เล่นได้ครั้งเดียว พลาดแล้วฉากเดินต่อตามที่พลาด ไม่เสียช่วงเวลา
  if(h.at&&h.at.pick){o.win.l=(h.win&&h.win.l)||'ฉากนี้เป็นไปตามแผน'+(fxLbl(o.win.fx)?' · '+fxLbl(o.win.fx):'');o.fail.l=(h.fail&&h.fail.l)||'ฉากนี้สะดุด เล่นซ้ำไม่ได้'+(fxLbl(o.fail.fx)?' · '+fxLbl(o.fail.fx):'');o.skip.c=(fxLbl(o.skip.fx)||'ไม่เปลี่ยนค่าใด')+' · ฉากเดินต่อ'}
  return o}
// ชั่วโมงของการกระทำที่มินิเกมนี้ติดอยู่ (ตอนนาฬิกาชั่วโมง) ใช้บอกบนปุ่มพลาด
function mgHL(h){const t=h.at||{};if(t.ins){const pl=PLACES.find(x=>x.id===t.ins)||{};return hLbl(pl.hr||2,pl.off)}if(t.talk&&P[t.talk])return hLbl(P[t.talk].hr||1,P[t.talk].off);return hLbl(1)}
function mgFor(a){return (K.mg||[]).find(h=>{const t=h.at||{};
  if(a.k==='ins')return t.ins===a.id&&(t.step==null||t.step===(S.place[a.id]||0));
  if(a.k==='re')return t.re===a.c;
  if(a.k==='pick')return h.id===a.mg&&t.pick===a.node;
  if(a.k==='talk'){if(t.talk!==a.w||t.stage!==a.i)return false;const k=a.a==='h'?'p':a.a;if(t.a&&!t.a.includes(k))return false;
    // ขึ้นเฉพาะเมื่อคำตอบนั้นจะได้หลักฐานจริง (ไม่ใช่ถูกเลี่ยงเพราะความไว้ใจไม่ถึง)
    const st=T[a.w][a.i],c=k==='p'?harsh(st):k==='g'?st.g:null,fx=c&&c[2]||{};if(!fx.clue||fx.stay)return false;if(k==='g'&&gated(a.w)&&S.trust<GATE)return false;return true}
  return false})}
let MGBY=false,MGNOTE=null,MGC=null;
function mgGate(a){if(MGBY||!window.MG||!K.mg||S.phase!==(a.k==='pick'?'node':'play'))return false;const h=mgFor(a);if(!h)return false;
  S.mga={id:h.id,a,n:(S.mgs[h.id]||{}).n||0};modal=null;sheet=null;S.phase='mg';S.today.mgp=S.today.mgp||[];
  S.scene=a.k==='ins'?PLACES.find(p=>p.id===a.id).scene:a.k==='talk'?P[a.w].scene:S.scene;
  if(NOMG){mgDone('skip');return true}SFX.play('sting');save();render();return true}
// ข้อความของมินิเกมนำหน้าผลของการกระทำเดิม ค่าที่เปลี่ยนจากมินิเกมคิดหลังการกระทำเดิม (ราคาข้ามไม่ทำให้คำตอบถูกเลี่ยง)
function mgNote(text,delta){if(!MGNOTE)return {text,delta};const x=MGNOTE;MGNOTE=null;const d=apply(x.fx);return {text:[x.t,text].filter(Boolean).join(' '),delta:[delta,d].filter(Boolean).join(' · ')}}
function mgDone(r,ex){const A=S.mga;if(!A)return;const h=mgHook(A.id),pk=A.a.k==='pick';S.mga=null;S.phase=pk&&S.node?'node':'play';MGC=null;if(!h){save();render();return}
  const rec={...(S.mgs[h.id]||{})};rec.n=(rec.n||0)+1;rec.r=r;rec.h=[...(rec.h||[]),r];rec.d=S.day;if(ex&&ex.hints)rec.hints=(rec.hints||0)+ex.hints;S.mgs[h.id]=rec;(S.today.mgp=S.today.mgp||[]).push([h.id,r]);
  const o=mgOut(h);['win','fail','skip'].forEach(k=>o[k]={...o[k],fx:mgHx(h,ex,o[k].fx)});
  if(pk){const x=o[r]||o.fail;MGNOTE={t:r==='skip'?'ข้าม'+((h.cfg&&h.cfg.kind)||MG.NAMES[h.type])+': '+(x.t||''):r==='win'?[(h.cfg&&h.cfg.winText)||'',x.t||''].filter(Boolean).join(' '):(x.t||''),fx:x.fx};MGBY=true;if(r==='fail')SFX.play('bad');
    try{if(S.node===A.a.node)pick(A.a.i);else{save();render()}}finally{MGBY=false;MGNOTE=null}return}
  if(r==='fail'){SFX.play('bad');const a=A.a;if(a.k==='ins'){const pl=PLACES.find(p=>p.id===a.id);costH(pH(pl),pl.off)}else if(a.k==='talk')costH(tH(a.w),P[a.w].off);else costH(1);spend(h.title,o.fail.t||'',apply(o.fail.fx));return}
  const x=r==='win'?o.win:o.skip;MGNOTE={t:r==='skip'?'ข้าม'+((h.cfg&&h.cfg.kind)||MG.NAMES[h.type])+': '+(x.t||''):[(h.cfg&&h.cfg.winText)||'',x.t||''].filter(Boolean).join(' '),fx:x.fx};MGBY=true;
  try{const a=A.a;if(a.k==='ins')inspect(a.id,a.q);else if(a.k==='re')recheck(a.c);else{const st=stage(a.w);if(st&&S.talk[a.w]===a.i){modal={who:a.w,st,i:a.i};answer(a.a)}else spend(h.title,'','')}}
  finally{MGBY=false;if(MGNOTE){MGNOTE=null}}}
function mgSpec(h,A){const o=mgOut(h),lvl=Math.min(2,(S.heat>=50?2:S.heat>=25?1:0)+(tired()?1:0)),w=(h.cfg&&h.cfg.who)||(A.a.k==='talk'?A.a.w:null);
  let hs=2166136261;for(const ch of h.id){hs^=ch.charCodeAt(0);hs=Math.imul(hs,16777619)}
  return {id:h.id,type:h.type,title:h.title,intro:h.intro,cfg:h.cfg||{},lvl,seed:(hs^S.seed^Math.imul(A.n+1,0x9E3779B1))>>>0,
    risk:'สำเร็จ: '+o.win.l+' · พลาด: '+o.fail.l,skip:{l:'ข้าม: '+o.skip.l,c:o.skip.c},win:{c:o.win.l},fail:{c:o.fail.l},hl:((h.cfg||{}).hfx||[]).map(f=>fxLbl(f)||'ไม่เสียอะไร'),
    who:w&&P[w]?{name:P[w].name,img:PIC(w)}:null,held:S.clues.map(c=>({id:c,t:C[c].t,d:C[c].d}))}}
function mgMount(){const A=S.mga,h=mgHook(A.id),key=A.id+':'+A.n;if(MGC&&MGC.key===key&&MGC.el.isConnected)return;
  $('main').innerHTML='<div id="mgbox"></div>';const el=$('mgbox');
  MGC=window.MG.mount(el,mgSpec(h,A),{done:(r,ex)=>mgDone(r,ex),sfx:n=>SFX.play(n),scene:(g,id,t,night)=>window.drawScene(g,id,t,night,2)});MGC.key=key;MGC.el=el}
// ---------- ความจำข้ามรอบ: <save>_mem = {clues,best,runs} ----------
function mem(){const m=LS.get(SAVE+'_mem',null);return m&&Array.isArray(m.clues)?m:{clues:[],best:0,runs:0}}
function memSave(){const m=mem(),set=new Set(m.clues.filter(c=>C[c]));S.clues.forEach(c=>set.add(c));
  LS.set(SAVE+'_mem',{clues:[...set],best:Math.max(m.best||0,S.sub?S.sub.n:0),runs:(m.runs||0)+1})}
function memoOn(st){const M=st&&st.memo;return !!(M&&!has(M.clue)&&mem().clues.includes(M.clue)&&(!M.until||S.day<=M.until))}
function stepOf(pl){const n=S.place[pl.id]||0,st=pl.steps[n];if(!st)return null;return Array.isArray(st)?{r:st}:st}
// pl.fx(S) ผลเพิ่มเมื่อตรวจแบบเปิดเผย (ป้ายบนปุ่มบอก) · pl.quiet={l,s,off?(S)} ตรวจแบบเงียบ: ใช้สองช่วง ไม่มีผลเพิ่ม (ตอนที่ 6)
const qWhyP=pl=>{if(!pl.quiet||CK())return '-';const o=pl.quiet.off&&pl.quiet.off(S);if(o)return o;return S.slot>=SLN()-1?'วันนี้เหลือไม่ถึงสองช่วง':''};
function inspect(id,q){const pl0=PLACES.find(p=>p.id===id);if(!pl0||AW()||(q&&qWhyP(pl0)))return;if(mgGate({k:'ins',id,q:q?1:0}))return;SFX.play('search');const pl=pl0,st=stepOf(pl);S.place[id]=(S.place[id]||0)+1;S.today.ins.push(id);if(q)(S.today.insq=S.today.insq||[]).push(id);S.scene=pl.scene;
  const ex=!q&&pl.fx?pl.fx(S)||{}:{};if(q)S.slot++;
  // ขั้นที่มี then: เปิดฉากเหตุการณ์ต่อทันที ช่วงเวลาถูกใช้ตอนเลือกในฉากนั้น (after:'place')
  if(st.then&&NODE(st.then)){const x=mgNote(st.r[1],apply({...ex,clue:st.r[0]}));S.last={title:'ตรวจ'+pl.name,text:x.text,delta:x.delta,chain:1};S.ph={h:pH(pl)+tired(),off:!!pl.off};modal=null;sheet=null;enter(st.then,'place');save();render();return}
  costH(pH(pl),pl.off);spend((q?'ตรวจแบบเงียบ: ':'ตรวจ')+pl.name,st.r[1],apply({...ex,clue:st.r[0]}))}
function slotUp(){if(CK()){const h=S.ph||{h:2,off:0};S.ph=null;pass(h.h,h.off);flow();return}S.slot++;if(S.slot>=SLN()){if(S.day<K.days)S.phase='dusk';else{S.phase='accuse';S.tab='file';S.last={title:'หมดเวลา',text:K.deadline,delta:''}}}}
// ดูดวงจ่ายเงิน: K.hint={who,cost:number|S=>number,read(S,t),label?} ชี้ไปที่คนหรือสถานที่ที่ยังให้หลักฐานใหม่ได้ วันละครั้ง
const hintCost=()=>{const c=K.hint.cost;return typeof c==='function'?c(S):c};
function cluesOf(st,w){const g=st.g&&st.g[2]&&st.g[2].clue,p=st.p&&st.p[2]&&st.p[2].clue;
  return [].concat(g&&!(gated(w)&&S.trust<GATE)?g:[],p||[]).filter(c=>C[c]&&!has(c))}
// ค่าของหลักฐาน = หลักฐานแถบสีนับ 3 อื่นๆ นับ 1 บวกครึ่งหนึ่งของค่าหลักฐานที่มันเปิดทางให้ (ลึกสองชั้น) ที่ผู้เล่นยังไม่มี
let OPENS=null;
function opens(){if(OPENS&&OPENS.k===K)return OPENS.m;const m={},gv=st=>[].concat(st.g&&st.g[2]&&st.g[2].clue||[],st.p&&st.p[2]&&st.p[2].clue||[]);
  const link=(need,list,i)=>{if(!need)return;const e={need,out:[...new Set(list.slice(i).flatMap(gv))]};need.forEach(c=>(m[c]=m[c]||[]).push(e))};
  Object.values(T).forEach(a=>a.forEach((st,i)=>link(st.need,a,i)));
  PLACES.forEach(p=>{const a=p.steps.map(st=>{const r=Array.isArray(st)?st:st.r;return{need:Array.isArray(st)?null:st.need,g:[0,0,{clue:r[0]}]}});link(p.need,a,0);a.forEach((st,i)=>link(st.need,a,i))});
  OPENS={k:K,m};return m}
// ทุกทางที่ยังให้หลักฐานใหม่ได้ เรียงตามที่พบ (คำใบ้ใช้ทางที่ค่ามากที่สุด ปุ่มไปไหนต่อใช้สองทางแรก)
function leadScan(){const L=[],HR=K.hint&&K.hint.hr||1,m=opens(),w=c=>C[c]&&!has(c)?(C[c].boss||C[c].hand?3:1):0;
  // นับเฉพาะทางที่ยังปิดอยู่ ทางที่หลักฐานอื่นเปิดไว้แล้วไม่นับซ้ำ
  const val=(c,d)=>{if(!w(c))return 0;if(!d)return w(c);const xs=new Set();(m[c]||[]).forEach(e=>!anyOf(e.need)&&e.out.forEach(x=>x!==c&&xs.add(x)));
    return w(c)+[...xs].reduce((a,x)=>a+val(x,d-1)/2,0)};
  const add=(kind,id,name,cs,d)=>cs.forEach(c=>{L.push({kind,id,name,clue:c,v:val(c,2)-d})});
  PLACES.forEach(pl=>{if(!anyOf(pl.need))return;const st=stepOf(pl);if(!st||!anyOf(st.need)||(st.gone&&(st.gone(S)||CK()&&st.gone({...S,hr:S.hr+HR}))))return;// ที่ที่จะปิดก่อนดูคำใบ้จบไม่นับ
    add('ins',pl.id,pl.name,[].concat(st.r[0]||[]).filter(c=>C[c]&&!has(c)),0)});
  Object.keys(P).forEach(w=>{const p=P[w];if((K.hint&&w===K.hint.who)||(p.show&&!K.split&&!p.show(S)))return;
    if(p.avail&&![0,1,2].some(slot=>p.avail({...S,slot})))return;if(gated(w)&&S.trust<25)return;
    const a=T[w];for(let i=S.talk[w]||0,d=0;i<a.length;i++,d++){const st=a[i];
      if(st.lock===''&&st.cond&&!st.cond(S))continue;
      if((st.until&&S.day>st.until)||!anyOf(st.need)||(st.cond&&!st.cond(S)))break;
      const cs=cluesOf(st,w);if(cs.length){add('talk',w,p.name,cs,d);break}}});
  return L}
function hintTarget(){let best=null,top=-Infinity;leadScan().forEach(x=>{if(x.v>top){top=x.v;best=x}});return best}
// ---------- ทางเดินที่ไม่หลง (ซีซั่น 6 ขึ้นไป เฉพาะตอนที่มีบล็อก) ----------
// K.ask=[{id,q,opts:[{id,t}],a:คำตอบ,ev:[หลักฐานที่พิสูจน์ได้],pool:[หลักฐานที่ให้เลือกวาง],no:{คำตอบผิด:ขัดกับอะไร},weak:'คำตอบอาจใช่แต่ชิ้นนี้ไม่พอ',got:[ข้อความ,fx],kn:สรุปหนึ่งบรรทัดหลังตอบถูก}]
// เปิดทีละข้อ ถูกไม่ใช้เวลา ผิดใช้หนึ่งหน่วย ผิดกี่ครั้งก็ไม่จบเกม · S.ask={id:{a,e,ok,miss,msg}}
// K.veil(S) คืน {h,q,s,c} ระหว่างที่คดีจริงยังไม่เกิด (s40: เหตุเกิดกลางตอน) สามคำถาม แบบฟอร์มสรุป และตัวนับหลักฐานยังไม่ขึ้น หน้าทบทวนถามแค่ q
const VL=()=>{if(!K||!K.veil||!S)return null;try{return K.veil(S)||null}catch(e){return null}};
const AK=()=>Array.isArray(K.ask)&&K.ask.length&&!VL()?K.ask:null;
const akS=id=>{if(!S.ask||typeof S.ask!=='object')S.ask={};const x=S.ask[id];return x&&typeof x==='object'?x:(S.ask[id]={a:'',e:'',ok:0,miss:0,msg:''})};
const akNow=()=>AK()&&AK().find(q=>!akS(q.id).ok)||null,akDone=()=>AK()?AK().filter(q=>akS(q.id).ok).length:0;
const akPool=q=>q.pool.filter(has);
// opts มี when(S) ได้: ตัวเลือกที่ยังไม่เปิดไม่ขึ้น และขึ้นบรรทัด q.wait แทน
const akOpt=q=>q.opts.filter(o=>!o.when||safe(()=>o.when(S)));
function askGo(){const q=akNow();if(!q||S.phase!=='play')return;const x=akS(q.id);if(!x.a||!has(x.e)||!akOpt(q).some(o=>o.id===x.a))return;
  const opt=q.opts.find(o=>o.id===x.a),right=x.a===q.a,okE=q.ev.includes(x.e);
  if(right&&okE){x.ok=1;x.msg='';const dl=apply(q.got[1]||{});S.last={title:q.q,text:q.got[0],delta:dl};SFX.play('clue');sheet=null;save();render();return}
  const t=right?q.weak:q.no[x.a]||q.weak;x.miss++;x.msg=t;x.e='';if(!right)x.a='';costH(1);const id=q.id;spend(q.q,'คุณลองตอบว่า “'+opt.t+'” '+t,apply({cond:-2}));if(S.phase==='play'&&S.ask[id]&&!S.ask[id].ok){sheet={kind:'ask'};render()}}
function askBody(){const L=AK(),cur=akNow(),ed=S.phase==='play';let h='';
  L.forEach((q,i)=>{const x=akS(q.id);if(x.ok)h+=`<div class="akq done"><b>ข้อ ${i+1}</b><p>${q.q}</p><p class="aka">${q.kn}</p></div>`;
    else if(q===cur){const pl=akPool(q);h+=`<div class="akq"><b>ข้อ ${i+1} จาก ${L.length}</b><p class="akt">${q.q}</p>${x.msg?`<p class="risk bad" aria-live="polite">${x.msg}</p>`:''}
      <h4>คำตอบของคุณ</h4><div class="akl">${akOpt(q).map(o=>`<button class="act ${x.a===o.id?'on':''}" data-a="aska" data-v="${o.id}" aria-pressed="${x.a===o.id}" ${ed?'':'disabled'}>${o.t}</button>`).join('')}</div>${q.wait&&akOpt(q).length<q.opts.length?`<p class="empty">${q.wait}</p>`:''}
      <h4>อะไรบอกคุณแบบนั้น</h4><div class="akl">${pl.map(c=>`<button class="act ${x.e===c?'on':''}" data-a="aske" data-v="${c}" aria-pressed="${x.e===c}" ${ed?'':'disabled'}>${C[c].t}</button>`).join('')||'<p class="empty">ยังไม่มีของในแฟ้มที่พูดถึงเรื่องนี้</p>'}</div>
      <button class="act primary big" data-a="askgo" ${ed&&x.a&&has(x.e)?'':'disabled'}>ตอบข้อนี้<small>${x.a&&has(x.e)?'ถูกไม่ใช้เวลา · ผิด'+tu(1):'เลือกคำตอบหนึ่งข้อ กับของหนึ่งชิ้น'}</small></button></div>`}
    else h+=`<div class="akq shut"><b>ข้อ ${i+1}</b><p>เปิดเมื่อตอบข้อก่อนหน้าได้</p></div>`});
  return h+(cur?'':'<p class="empty">ตอบครบแล้ว เหลือแค่เขียนสรุปในแฟ้มคดี</p>')}
// K.next={extra(S)=>[ทางที่ไม่ใช่คนหรือสถานที่], none:ข้อความตอนไม่มีทาง} ปุ่มฟรีรอบละครั้ง บอกแค่ที่หรือคน ไม่บอกว่าจะเจออะไร · S.nx={d:รอบ,l:[ชื่อ]}
function nextLeads(){const out=[],seen=new Set();((K.next&&K.next.extra&&K.next.extra(S))||[]).forEach(t=>{if(out.length<2){out.push(t)}});
  leadScan().sort((a,b)=>b.v-a.v).forEach(x=>{const k=x.kind+x.id;if(out.length>=2||seen.has(k))return;seen.add(k);out.push(x.kind==='talk'?'คุยกับ'+x.name:x.name)});return out}
function nextGo(){if(!K.next||S.phase!=='play'||(S.nx&&S.nx.d===S.day))return;S.nx={d:S.day,l:nextLeads()};save();render()}
// K.belief=[{id,k:หัวข้อ,was,now,on?(S),when(S)}] ที่เคยเชื่อ กับที่รู้ตอนนี้ เขียนใหม่ให้เองเมื่อ when เป็นจริง · S.blf={id:จำนวนการ์ดที่ขึ้นตอนพลิก}
const BLF=()=>Array.isArray(K.belief)?K.belief.filter(b=>!b.on||safe(()=>b.on(S))||safe(()=>b.when(S))):[],blOn=b=>!!safe(()=>b.when(S));
const blHtml=b=>blOn(b)?`<div class="blf new"><i>${b.k}</i><p class="was"><span>เคยเชื่อ</span><s>${b.was}</s></p><p class="now"><span>รู้ตอนนี้</span>${b.now}</p></div>`:`<div class="blf"><i>${b.k}</i><p class="now"><span>เชื่ออยู่</span>${b.was}</p></div>`;
function guideCard(){if(!AK()&&!K.next&&!K.belief)return '';let h='';
  if(K.belief){if(!S.blf||typeof S.blf!=='object')S.blf={};const f=BLF().filter(b=>blOn(b)&&(S.blf[b.id]==null||S.blf[b.id]===S.hr+'.'+S.clues.length));f.forEach(b=>S.blf[b.id]=S.hr+'.'+S.clues.length);if(f.length)h+=`<div class="card blc"><h3>เรื่องที่คุณเคยเชื่อเปลี่ยนไปแล้ว</h3>${f.map(blHtml).join('')}<p class="empty">อ่านทั้งหมดได้ในแผ่นทบทวนคดี</p></div>`}
  const q=AK()&&akNow(),n=akDone(),on=S.phase==='play',vl=VL();
  if(AK()||K.next){const got=S.nx&&S.nx.d===S.day?S.nx.l:null;
    h+=`<div class="card akc"><h3>${q?`คำถามข้อที่ ${n+1} จาก ${AK().length}`:AK()?'ตอบครบทุกข้อแล้ว':vl?vl.h:KW('nextH','คืนนี้ไปไหนต่อ')}</h3>${vl?`<p><b>${vl.q}</b></p><p>${vl.s}</p>`:q?`<p>${q.q}</p>`:AK()?`<p>${canAccuse()?'เขียนสรุปในแฟ้มคดีได้เลย':'เก็บหลักฐานให้พอไว้ก่อน '+accLine()}</p>`:''}
     <div class="btns">${q?`<button class="act primary" data-a="sheet" data-s="ask">ตอบคำถามนี้<small>${akPool(q).length?'มีของในแฟ้มให้วาง '+akPool(q).length+' ชิ้น · ถูกไม่ใช้เวลา':'ยังไม่มีของในแฟ้มที่พูดถึงเรื่องนี้'}</small></button>`:''}
     ${K.next?got?'':`<button class="act" data-a="nextgo" ${on?'':'disabled'}>ไปไหนต่อ<small>บอกสองทางที่ยังมีเรื่องค้าง · ฟรี ${CK()?'ชั่วโมงละครั้ง':'วันละครั้ง'}</small></button>`:''}</div>
     ${got?`<p class="nxl"><b>ยังมีเรื่องค้างที่</b> ${got.length?got.map(t=>`<span>${t}</span>`).join(' '):(K.next.none||'ตอนนี้ไม่มีที่ไหนให้ของใหม่')}</p>`:''}</div>`}
  return h}
// บอกตรง ๆ ก่อนยื่น: ยังมีคำถามไหนไม่ได้ตอบ
const askWarn=()=>AK()&&akDone()<AK().length?`<p class="risk bad akw">ยังตอบคำถามไม่ครบ ตอบแล้ว ${akDone()} จาก ${AK().length} ข้อ ข้อที่ค้าง: ${akNow().q}<br><small>ยื่นตอนนี้ได้ แต่จะไม่มีใครเชื่อเรื่องที่ยังมีรู</small></p>`:'';
function hintWhy(){const h=K.hint,p=P[h.who];if(S.phase!=='play')return'-';if(+S.flags.hintDay===S.day)return TX(CK()?'hintUsedClock':'hintUsed');
  if(CK()?S.hr>=hmax()-1:S.day>=K.days&&S.slot>=SLN()-1)return TX('hintLate');if(p.avail&&!p.avail(S))return p.lock(S);if(S.money<hintCost())return TX('hintPoor');if(!hintTarget())return TX('hintNone');return ''}
function hint(){if(hintWhy())return;const t=hintTarget(),cost=hintCost();S.flags.hintDay=S.day;S.flags.hintTo=t.id;S.used.hint++;S.today.hint=1;costH(K.hint.hr||1);
  SFX.play('paper');S.scene=P[K.hint.who].scene;S.tab='dorm';spend(K.hint.title||TX('hintTitle',{name:P[K.hint.who].name}),K.hint.read(S,t),apply({money:-cost}))}
function manage(k){if(AW())return;DJ.x=1;S.scene=HOME();S.today.mg[k]=1;costH(MH[k]);
  if(k==='fix')spend('ซ่อมแซมหอ','คุณเปลี่ยนหลอดไฟทางเดิน อุดรอยรั่วบนดาดฟ้า และทาสีราวบันไดใหม่',apply({money:-800,cond:12,trust:3}));
  else if(k==='meal')spend(TX('mealTitle'),TX('mealText'),apply({money:-400,trust:8}));
  else if(k==='rent')spend(TX('rentTitle'),TX('rentText'),apply({money:1500,trust:-6}));
  else spend('ทำตัวเงียบๆ หนึ่งช่วง',K.lowText,apply({heat:-12,trust:2}))}
// ---------- อำนาจเจ้าของหอ: กุญแจสำรอง ขู่ไม่ต่อสัญญา กล้องหน้าหอ ----------
const CAMCOST=1500;
// K.camL={l,t,h?,d?} เปลี่ยนชื่อปุ่ม ข้อความตอนติด หัวการ์ดภาพตอนเช้า และคำอธิบายของกล้อง (ตอนที่ไม่มีหน้าหอให้ติด)
const camL=()=>({l:'ติดกล้องวงจรปิดหน้าหอ',t:TX('camT'),h:'กล้องหน้าหอ เมื่อคืน',d:TX('camD'),...(K.camL||{})});
function snoopWho(){return Object.keys(K.snoop||{}).filter(w=>P[w]&&(!P[w].show||P[w].show(S)))}
function snoopNext(w){return (K.snoop[w]||[]).map(x=>typeof x==='string'?{c:x}:x).find(x=>C[x.c]&&!has(x.c)&&anyOf(x.need))}
function snoopRisk(){return S.slot===2?'ช่วงค่ำทุกคนอยู่ห้อง':S.heat>=30?'มีคนจับตาคุณอยู่ (ถูกจับตา '+S.heat+')':''}
function snoop(w){const x=snoopNext(w);if(!x||S.phase!=='play'||AW())return;const p=P[w],why=snoopRisk();S.scene=p.scene||(seasonOf(K)>1?HOME():'corr');
  costH(1);if(why){S.pw.caught++;S.today.caught=1;SFX.play('bad');
    spend('ค้น'+p.room,`คุณไขกุญแจสำรองเข้า${p.room} ยังไม่ทันเปิดลิ้นชัก ${p.name}ก็ยืนอยู่ที่ประตู ${why} ไม่มีใครต้องพูดอะไร ข่าวไปถึงทุกห้องก่อนมืด`,apply({trust:-12,heat:6}))}
  else{S.pw.snoop++;S.today.snoop=1;SFX.play('search');
    spend('ค้น'+p.room,`คุณไขกุญแจสำรองเข้า${p.room}ตอน${p.name}ไม่อยู่ ค้นอยู่สิบนาที แล้ววางทุกอย่างคืนที่เดิม ไม่มีใครเห็น ยกเว้นคุณเอง`,apply({trust:-3,clue:x.c}))}}
function threatWhy(w){const p=P[w];if(!gated(w)||(p.show&&!p.show(S)))return null;const st=stage(w);if(!st)return 'เล่าหมดแล้ว';
  if(p.avail&&!p.avail(S))return p.lock(S);if(st.until&&S.day>st.until)return st.gone;if(!anyOf(st.need))return 'ยังไม่มีเรื่องให้บังคับ';
  if(st.cond&&!st.cond({...S,trust:100}))return st.lock||'ยังไม่ถึงเวลา';const c=st.g&&st.g[2]&&st.g[2].clue;
  if(!c||[].concat(c).every(has))return 'ขู่ไปก็ไม่ได้อะไรเพิ่ม';return ''}
function threaten(w){if(threatWhy(w)!==''||S.phase!=='play'||AW())return;const st=stage(w),p=P[w],g=st.g,same=st.p&&st.p[2]&&String(st.p[2].clue)===String(g[2].clue);
  const fx={...g[2]};if(fx.trust>0)delete fx.trust;fx.trust=(fx.trust||0)-10;delete fx.stay;
  S.talk[w]++;S.pw.threat[w]=1;S.today.threat=w;S.scene=p.scene||(seasonOf(K)>1?HOME():'corr');SFX.play('knock');costH(1);
  spend('ขู่'+p.name,TX('threatText',{room:p.room,name:p.name})+(same?st.p[1]:g[1]),apply(fx))}
function camWhy(){if(!K.cam)return null;if(AW())return AW();if(S.pw.cam)return 'ติดแล้วตั้งแต่วันที่ '+S.pw.cam;if(S.phase!=='play')return '-';if(S.money<CAMCOST)return 'เงินไม่พอ';return ''}
function cam(){if(camWhy())return;S.pw.cam=S.day;S.today.cam=1;SFX.play('coin');costH(2);
  spend(camL().l,camL().t,apply({money:-CAMCOST,trust:-5}))}
// แถวบอกช่องว่างของหลักฐานในแฟ้ม ไม่บอกชื่อคน ไม่บอกที่ บอกแค่ว่าฝั่งไหนยังขาดกี่ชิ้น
function gapFile(){if(VL())return '';if(SIDES().length)return `<div class="gapf pg"><p>จะยื่นชื่อใคร หลักฐานแถบสีของฝั่งนั้นต้องพอ</p>${pgRows()}</div>`;const row=side=>{const n=K.cnt(S,side),need=NEED(side);return `<span class="${n>=need?'ok':''}">${K.tags[side]}: ${n>=need?'พอยื่นแล้ว':'ยังขาด '+(need-n)+' ชิ้น'}</span>`};
  return `<p class="gapf">จะยื่นชื่อใคร หลักฐานแถบสีของฝั่งนั้นต้องพอ ${row('hand')} ${row('boss')}</p>`}
function ruleLine(){const r=K.ruled||{},sn=(S.pw.snoop||0)+(S.pw.caught||0),th=Object.keys(S.pw.threat||{}).length;
  return sn&&th?(r.both||''):sn?(r.snoop||''):th?(r.threat||''):''}
// ---------- ไลน์กลุ่มหอตอนค่ำ: K.chat={group, extra, lines:[...], quarrels:[...], gossip} ----------
// lines: {id, w, t | m:[[w,t],...], when?(S), pri?} pri 2 = ตอบสิ่งที่ทำวันนี้ 1 = ตอบสถานะ 0 = ทั่วไป
// quarrels: {id, m:[[w,t],...], when?(S), r:{mediate,fine,ignore,stir}, fx?:{k:fx}}
const QK=['mediate','fine','ignore','stir'],QL={mediate:'ไกล่เกลี่ย',fine:'ปรับเงินตามกฎหอ',ignore:'ทำเป็นไม่เห็น',stir:'ปั่นต่อ ถามว่าใครรู้อะไรอีก'};
// ประโยคกลางเมื่อคดีไม่ได้เขียนคำตอบไว้ (และแทนที่ว่างในบันทึกแชตเก่า)
const QME={mediate:'เรื่องนี้ผมขอไปจัดการให้เองนะครับ',fine:'ขอปรับตามกฎหอนะครับ',ignore:'อ่านแล้ว ไม่ตอบ',stir:'มีใครรู้อะไรเรื่องนี้อีกบ้างครับ เล่ามาได้เลย'};
const QFX={mediate:{money:-200,trust:4},fine:{money:250,trust:-2},ignore:{},stir:{heat:4,trust:-1}},IGN=2;
const qfx=(q,k)=>({...QFX[k],...((q.fx||{})[k]||{})});
// K.img={คีย์คน:ชื่อไฟล์รูป} เมื่อคีย์ซ้ำกับตัวละครของซีซั่นก่อน (เช่น ป้านวลของ s12 ใช้ img/nuan_s12.png)
const IK=w=>((BK||K).img||{})[w]||w;
// หน้าสำรองฝังภาพบางชุดไว้ในไฟล์ตอน (window.XIMG จาก build_artifact.py) ที่อื่นใช้ไฟล์ตามปกติ
const XI=u=>(window.XIMG&&XIMG[u])||u,PIC=(w,a='')=>XI('img/'+IK(w)+a+'.png');
let BK=null;// สมุดคดีอ่านไลน์ของตอนอื่นได้: BK คือไฟล์คดีที่กำลังแสดง
function who(w){const KK=BK||K;if(KK.P[w])return {name:KK.P[w].name,img:PIC(w)};const x=((KK.chat||{}).extra||{})[w];return x?{name:x.name,ini:x.ini||x.name[0]}:{name:w,ini:w[0]}}
// inChat: คนที่อยู่ในไลน์กลุ่มตั้งแต่ต้น แม้ยังไม่ขึ้นในแท็บผู้คน (ตอน 4 โจ้คือรถตู้รับจ้างในกลุ่มหอ)
const here=w=>!P[w]||!P[w].show||P[w].inChat||safe(()=>P[w].show(S));
const tmLines=x=>x.m?x.m:[[x.w,x.t]];
// tier: ข้อความที่ขึ้นเฉพาะเมื่อ K.chat.tier(S) เท่ากับค่านี้ (คนร้ายพิมพ์เปลี่ยนไปตามความคืบหน้าของคุณ)
function chatOk(x){if(S.chatUsed.includes(x.id))return false;if(x.tier!=null&&!(K.chat.tier&&safe(()=>K.chat.tier(S)===x.tier)))return false;if(!tmLines(x).every(l=>here(l[0])))return false;return !x.when||safe(()=>x.when(S))}
const txt=t=>typeof t==='function'?t(S):t;
// เวลาบนข้อความในกลุ่ม: ตอนที่ไลน์เด้งทุกชั่วโมง ข้อความต้องอยู่ติดนาฬิกาตอนนั้น ไม่ล้ำไปทั้งชั่วโมง
function clock(){S.chat.mm=(S.chat.mm||0)+1+(rnd()*7|0);const m=CK()&&BLK()*STP()<=60?S.chat.mm/8|0:(CK()?5:40)+S.chat.mm,h=((CK()?lhour(S.chat.d*BLK()):20)+Math.floor(m/60))%24;return h+':'+String(m%60).padStart(2,'0')}
function openChat(){const Q=K.chat;if(!Q){enter(K.night[S.day],'sleep');return}
  // K.chat.off(S) คืนข้อความเมื่อคืนนี้ไลน์ไม่ทำงาน (แบตหมดทั้งตึก): ไม่มีข้อความ เรื่องร้องเรียน แชตส่วนตัว และเรื่องส่วนตัว
  const off=Q.off&&safe(()=>Q.off(S))?Q.off(S):'';
  if(off){S.chat={d:S.day,ms:[['sys',off]],mm:0,q:null,qa:null,dm:null,da:null,off:1};S.phase='chat';SFX.play('paper');return}
  S.chat={d:S.day,ms:[],mm:0,q:null,qa:null,dm:null,da:null};
  const pool=shuffle(Q.lines.filter(chatOk)).sort((a,b)=>(b.pri||0)-(a.pri||0)),want=3+(rnd()*3|0);let n=0;
  let tn=0;// ข้อความของคนร้ายตามระดับ คืนละไม่เกินหนึ่ง ไม่ให้พูดบ่อยกว่าคนอื่นจนเป็นหลักฐานในตัว
  for(const x of pool){const L=tmLines(x);if(n>=want)break;if(n+L.length>5&&n>=3)continue;if(n+L.length>5)continue;if(x.tell&&tn++)continue;
    S.chatUsed.push(x.id);L.forEach(l=>S.chat.ms.push(x.read?['read',l[0],clock()]:[l[0],txt(l[1]),clock()]));n+=L.length;
    if(x.tell&&x.tier)S.tells.push({d:S.day,w:x.w||L[0][0],t:x.tier})}
  // ข้อความที่ถูกยกเลิก: คืนละไม่เกินหนึ่ง ขึ้นเมื่อเงื่อนไขผ่าน ถามต่อได้วันรุ่งขึ้น
  const dl=(Q.del||[]).find(x=>!S.del[x.id]&&here(x.w)&&(!x.when||safe(()=>x.when(S))));if(dl){S.del[dl.id]={d:S.day};S.chat.ms.push(['del',dl.w,clock(),dl.id])}
  const qs=shuffle((Q.quarrels||[]).filter(chatOk));if(qs.length&&rnd()<.75){S.chat.q=qs[0].id;S.chatUsed.push(qs[0].id);S.chat.qt=qs[0].m.map(()=>clock())}
  const dm=arcDM();if(dm){S.chat.dm=dm;S.chat.dt=clock();S.arc[dm]={...(S.arc[dm]||{b:0}),m:1,d:S.day};arcBook(dm)}
  const pv=pmPick();if(pv){S.chat.pv=pv.id;S.chat.pvm=pv.m.map(txt);S.pmUsed.push(pv.id)}
  S.phase='chat';SFX.play('ring')}
// ---------- แชตส่วนตัว: K.chat.pm=[{id, w, pri?, kind, when?(S), m:[text...], opts:[{l, r:[text,fx]|S=>[...], s?, later?, off?}]}] ----------
// คืนที่มีแชตส่วนตัวมาจากเมล็ดของเซฟด้วยตัวสุ่มแยก (ไม่กินตัวสุ่มของแชตกลุ่ม) PMN คืนจากคืนที่ 2 ถึงคืนก่อนวันสุดท้าย คืนที่ไม่มีใครเข้าเงื่อนไขก็เงียบ
// ?norand=1 ไม่มีแชตส่วนตัว ยกเว้นใส่ ?pm=all (ทุกคืน ใช้ในการทดสอบ)
const PMN=4,PMALL=QS.get('pm')==='all';
const hrng=s=>()=>{let t=(s=(s+0x6D2B79F5)>>>0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
function pmNights(){const Q=K.chat;if(!Q||!Q.pm)return [];const a=[];for(let d=2;d<K.days;d++)a.push(d);if(PMALL)return a;if(NORAND)return [];
  const r=hrng((S.seed^0x51ED27)>>>0);for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,PMN).sort((x,y)=>x-y)}
const pmOf=id=>(((K.chat||{}).pm)||[]).find(x=>x.id===id);
const pmOk=x=>!S.pmUsed.includes(x.id)&&here(x.w)&&(!x.when||safe(()=>x.when(S)));
function pmPick(){if(!pmNights().includes(S.day))return null;const c=K.chat.pm.filter(x=>pmOk(x)&&x.w!==(S.chat&&S.chat.dm));if(!c.length)return null;
  const top=Math.max(...c.map(x=>x.pri||0)),t=c.filter(x=>(x.pri||0)===top),r=hrng((S.seed+S.day*7919)>>>0);return t[r()*t.length|0]}
const pmTm=i=>(CK()?String((lhour(S.day*BLK())+(STP()<60?0:1))%24).padStart(2,'0'):'22')+':'+String(4+i*3).padStart(2,'0');
function pmAns(i){const c=S.chat;if(!c||!c.pvOpen||c.pa)return;const x=pmOf(c.pv),o=x&&x.opts[i];if(!o||(o.off&&o.off(S)))return;
  const r=typeof o.r==='function'?o.r(S):o.r,d=apply(r[1]||{}),n=c.pvm.length;
  if(o.later)S.due.push({day:Math.min(K.days,S.day+o.later.d),t:o.later.t,text:o.later.text,fx:o.later.fx});
  S.hist['p_'+x.id]=i;c.pa={i,ms:[['me',o.l,pmTm(n)],[x.w,r[0],pmTm(n+1)]],delta:d};SFX.play((r[1]||{}).trust<0?'bad':'talk');save();render()}
function pmHead(w){const p=who(w),KK=BK||K;return `<div class="chathead pmhead">${p.img?`<img src="${p.img}" alt="" width="34" height="34"${IMGX}>`:`<i class="ini">${p.ini}</i>`}<div><b>${p.name}</b><span>แชตส่วนตัว${KK.P[w]?' · '+KK.P[w].room:''}</span></div></div>`}
function renderPM(){const c=S.chat,x=pmOf(c.pv);
  let h=`<div class="chat pm">`+pmHead(x.w)+`<div class="msgs">`+c.pvm.map((t,i)=>bubble([x.w,t,pmTm(i)])).join('');let ask='';
  if(c.pa)h+=c.pa.ms.map(m=>bubble(m)).join('')+`<p class="delta chatd">${c.pa.delta||'ไม่เปลี่ยนค่าใด'}</p>`;
  else ask=`<h3>ตอบ${who(x.w).name} (ไม่ใช้ช่วงเวลา)</h3><div class="btns">`+x.opts.map((o,i)=>{const off=o.off&&o.off(S);return `<button class="act" data-a="pmans" data-i="${i}" ${off?'disabled':''}>${o.l}<small class="fx">${choiceLbl({},o)}</small></button>`}).join('')+`</div>`;
  return h+`</div></div>`+ask+(c.pa?`<div class="btns"><button class="act primary" data-a="chatdone">${(K.words&&K.words.chatClose)||'ปิดโทรศัพท์ เข้านอน'}</button></div>`:'')}
// ---------- ข้อความที่ถูกยกเลิก: K.chat.del=[{id, w, when?(S), t, q, trust, clue?:[...], ok, okc?, bad?, fx?, alt?:{by:'cam'|w, when?(S), text}}] ----------
// วันรุ่งขึ้นถามคนนั้นได้ (ไม่ใช้ช่วงเวลา): ถามตรงๆ เมื่อความไว้ใจถึง trust หรือยื่นหลักฐานที่อยู่ใน clue ยื่นผิดชิ้นเขาไม่พูดเรื่องนี้อีก
// alt: ถ้าติดกล้องหน้าหอไว้ (by:'cam') หรือมีคนแคปหน้าจอไว้ (by:ชื่อคน ที่ when ผ่าน) เช้าวันรุ่งขึ้นได้รู้เอง
const delOf=id=>(((K.chat||{}).del)||[]).find(x=>x.id===id);
function delFor(w){return (((K.chat||{}).del)||[]).find(x=>{const s=S.del[x.id];return x.w===w&&s&&s.d===S.day-1&&!s.r&&!s.no})}
const DELBAD=-2;
function delAsk(w){const x=delFor(w);if(!x||S.phase!=='play')return;S.scene=P[w].scene;modal={del:x.id};render()}
function delDone(x,via,text){const s=S.del[x.id];s.r=via;const d=apply(x.fx||{});S.today.del=x.id;SFX.play('paper');
  S.last={title:'ข้อความที่'+who(x.w).name+'ยกเลิก',text,delta:d};S.tab='dorm';modal=null;sheet=null;save();render()}
function delTalk(){const x=modal&&modal.del&&delOf(modal.del);if(!x||!delFor(x.w)||S.trust<x.trust)return;delDone(x,'talk',x.ok+' “'+x.t+'”')}
function delShow(c){const x=modal&&modal.del&&delOf(modal.del);if(!x||!delFor(x.w)||!has(c))return;
  if((x.clue||[]).includes(c))return delDone(x,'clue','คุณยื่น “'+C[c].t+'” ให้ดู '+(x.okc||x.ok)+' “'+x.t+'”');
  S.del[x.id].no=1;const d=apply({trust:DELBAD});SFX.play('bad');S.last={title:'ข้อความที่'+who(x.w).name+'ยกเลิก',text:'คุณยื่น “'+C[c].t+'” ให้ดู '+(x.bad||who(x.w).name+'มองมันแล้วหัวเราะแห้งๆ “ไม่เกี่ยวกันเลย พิมพ์ผิดกลุ่มเฉยๆ” แล้วไม่พูดเรื่องนี้อีก'),delta:d};S.tab='dorm';modal=null;sheet=null;save();render()}
function delLbl(x){return fxLbl(x.fx)||'ไม่เปลี่ยนค่าใด'}
// ตอนจบ: บอกคืนที่คนร้ายพิมพ์ไม่เหมือนเดิม เฉพาะเมื่อตอนจบเปิดเผยตัวคนนั้นแล้ว (ตอนจบดีเปิดทั้งสองคน ชี้ถูกคนเปิดคนที่ถูกชี้)
function tellNight(e){const t=K.truth;if(!t||!(S.tells||[]).length||!e)return 0;const a=S.acc,rv=K.good.includes(e.id)?[t.boss,t.hand]:a&&a===t.boss?[t.boss]:a&&a===t.hand?[t.hand]:[];
  const ts=S.tells.filter(x=>rv.includes(x.w));if(!ts.length)return 0;return (ts.find(x=>x.t===2)||ts[0]).d}
const qOf=id=>((K.chat||{}).quarrels||[]).find(q=>q.id===id);
function qWhy(k){if(k==='mediate'&&S.money<200)return 'เงินไม่พอ';if(k==='ignore'&&S.ign>=IGN)return 'ทำเป็นไม่เห็นมา '+IGN+' ครั้งแล้ว ทุกคนรู้ทัน';if(k==='stir'&&!K.hint)return '-';return ''}
function gossip(t){const G=(K.chat||{}).gossip||{},a=t?(G[t.kind]||(t.kind==='talk'?['ไปถาม{name}ดูสิ ช่วงนี้ทำตัวแปลกๆ เหมือนมีเรื่องไม่อยากพูด']:['เมื่อคืนมีคนเห็นไฟฉายแถว{name} ใครไปทำอะไรตรงนั้น'])):(G.none||['ไม่มีใครรู้อะไรเพิ่ม ทุกคนพิมพ์แค่ว่า “ง่วงแล้ว”']);
  return a[rnd()*a.length|0].replace('{name}',t?t.name:'')}
function qAns(k){const q=qOf(S.chat&&S.chat.q);if(!q||S.chat.qa||qWhy(k))return;const fx=qfx(q,k);if(k==='ignore')S.ign++;
  const ms=[['me',txt(q.r[k])||QME[k],clock()]];
  if(k==='stir'){const t=hintTarget(),cand=Object.keys(P).filter(w=>!P[w].mute&&!P[w].outsider&&(!P[w].show||P[w].show(S))&&!P[w].phone&&here(w)&&!q.m.some(l=>l[0]===w)&&w!==(t&&t.id)),sp=cand.length?cand[rnd()*cand.length|0]:q.m[0][0];
    ms.push([sp,gossip(t),clock()])}
  S.chat.qa={k,ms,delta:apply(fx)};S.hist['q_'+q.id]=k;SFX.play(fx.trust<0?'bad':'talk');save();render()}
function chatDone(){const c=S.chat;if(!c)return;const q=qOf(c.q);if(q&&!c.qa)return;if(c.dm&&!c.da&&arcBeat(c.dm,1))return;
  if(c.pv&&!pmOf(c.pv))c.pv=null;if(c.pv&&!c.pvOpen){c.pvOpen=1;SFX.play('ring');save();render();return}if(c.pv&&!c.pa)return;
  if(c.pv){const x=pmOf(c.pv);S.pmLog.push({d:c.d,w:x.w,ms:[...c.pvm.map((t,i)=>[x.w,t,pmTm(i)]),...c.pa.ms]})}
  const log={d:c.d,ms:c.ms.slice()};if(q){log.ms.push(['sys',TX('complaint')],...q.m.map((l,i)=>[l[0],l[1],(c.qt||[])[i]||'']),...c.qa.ms)}
  if(c.da)log.ms.push(['sys','ข้อความส่วนตัวจาก'+who(c.dm).name],[c.dm,txt(K.arcs[c.dm].beats[0].say),c.dt||''],...c.da.ms);S.chatLog.push(log);S.chat=null;if(K.night[S.day])enter(K.night[S.day],'sleep');else if(CK())return nextDay();else S.phase='sleep';save();render()}
function bubble(m,dark){if(m[0]==='del'){const s=!BK&&S.del&&S.del[m[3]],x=s&&s.r&&delOf(m[3]),t=m[4]||(x&&x.t);return `<div class="msg sys del">${who(m[1]).name} ยกเลิกข้อความ${m[2]?' · '+m[2]:''}${t?`<em>ที่จริงพิมพ์ว่า “${t}”</em>`:''}</div>`}
  if(m[0]==='read')return `<div class="msg sys read">${who(m[1]).name} อ่านแล้ว ไม่ได้ตอบ</div>`;
  if(m[0]==='me')return `<div class="msg me"><p>${m[1]==null||m[1]==='undefined'?QME.stir:m[1]}</p><time>${m[2]||''}</time></div>`;if(m[0]==='sys')return `<div class="msg sys">${m[1]}</div>`;
  const p=who(m[0]);return `<div class="msg">${p.img?`<img src="${p.img}" alt="" width="32" height="32"${IMGX}>`:`<i class="ini">${p.ini}</i>`}<div><b>${p.name}</b><p>${m[1]}</p></div><time>${m[2]||''}</time></div>`}
function renderChat(){const c=S.chat,Q=K.chat,q=qOf(c.q);if(c.pv&&!pmOf(c.pv))c.pv=null;if(c.pvOpen&&c.pv)return renderPM();let h=`<div class="chat"><div class="chathead"><b>${Q.group||'ไลน์กลุ่มหอ'}</b><span>${dLbl(c.d)} · ${c.ms.length+(q?q.m.length:0)} ข้อความใหม่</span></div><div class="msgs">`+c.ms.map(m=>bubble(m)).join('');
  let ask='';
  if(q){h+=bubble(['sys',TX('complaint')])+q.m.map((l,i)=>bubble([l[0],l[1],(c.qt||[])[i]||''])).join('');
    if(c.qa)h+=c.qa.ms.map(m=>bubble(m)).join('')+`<p class="delta chatd">${c.qa.delta||'ไม่เปลี่ยนค่าใด'}</p>`;
    else ask=`<h3>ตอบในกลุ่ม (ไม่ใช้ช่วงเวลา)</h3><div class="btns">`+QK.filter(k=>qWhy(k)!=='-').map(k=>{const w=qWhy(k),f=qfx(q,k);return `<button class="act" data-a="qans" data-k="${k}" ${w?'disabled':''}>${(q.l&&q.l[k])||QL[k]}<small class="fx">${w||[fxLbl(f)||(k==='ignore'?'ไม่เปลี่ยนค่าใด':''),k==='stir'?'อาจมีคนหลุดปาก':'',k==='ignore'?'เหลือ '+(IGN-S.ign)+' ครั้ง':''].filter(Boolean).join(' · ')}</small></button>`}).join('')+`</div>`}
  const dmOn=c.dm&&(!q||c.qa);
  if(dmOn){const A=K.arcs[c.dm],b=A.beats[0];h+=bubble(['sys','ข้อความส่วนตัวจาก'+who(c.dm).name])+bubble([c.dm,txt(b.say),c.dt||'']);
    if(c.da)h+=c.da.ms.map(m=>bubble(m)).join('')+(c.da.delta?`<p class="delta chatd">${c.da.delta}</p>`:'');
    else ask+=`<h3>ตอบ${who(c.dm).name} (ไม่ใช้ช่วงเวลา)</h3><div class="btns">`+b.opts.map((o,i)=>`<button class="act" data-a="dmans" data-i="${i}">${o.l}<small class="fx">${arcOptLbl(o)}</small></button>`).join('')+`</div>`}
  h+=`</div></div>`;
  const done=(!q||c.qa)&&(!c.dm||c.da);
  return h+ask+(done?`<div class="btns"><button class="act primary" data-a="chatdone">${c.pv?'มีข้อความส่วนตัวจาก'+who(pmOf(c.pv).w).name+'<small>เปิดอ่าน · ไม่ใช้ช่วงเวลา</small>':(K.words&&K.words.chatClose)||'ปิดโทรศัพท์ เข้านอน'}</button></div>`:'')}
// ---------- เรื่องส่วนตัวของผู้เช่า: K.arcs={w:{t, beats:[{when?(S), say, opts:[{l, r:[text,fx], go:'next'|'fail'|'wait'}]}], reward:{kind,n?,text}, win, fail, idle}} ----------
// บีตแรกมาเป็นข้อความส่วนตัวในไลน์ตอนค่ำ (ไม่ใช้ช่วง) บีตต่อไปกดที่แถวของคนนั้นในแท็บผู้คน (ไม่ใช้ช่วงเวลาเช่นกัน) วันละหนึ่งบีตต่อคน
const ARCK={calm:'ความไว้ใจไม่ลดตอนค่ำเพราะคดียังไม่คลี่',stand:'ยืนข้างคุณตอนเผชิญหน้า เกณฑ์ความไว้ใจลดลง 5',bail:'ออกบิลให้หนึ่งครั้ง',tip:'บอกทางให้หนึ่งครั้ง',get rent(){return TX('arcRent')},fix:'สภาพหอทรุดคืนละ 1 แทน 4'};
function arcBeat(w,dm){const A=K.arcs&&K.arcs[w];if(!A||!here(w))return null;const s=S.arc[w]||{b:0};if(s.f||s.b>=A.beats.length)return null;
  if(dm?s.b!==0:s.b===0)return null;if(!dm&&s.d>=S.day)return null;const bt=A.beats[s.b];if(bt.when&&!safe(()=>bt.when(S)))return null;return {i:s.b,bt}}
function arcDM(){if(!K.arcs)return null;const c=Object.keys(K.arcs).filter(w=>{const s=S.arc[w];return (!s||s.d!==S.day)&&arcBeat(w,1)});return c.length?c[rnd()*c.length|0]:null}
function arcOptLbl(o){if(o.go==='wait')return 'ไว้ค่อยคุย ไม่เสียอะไร';const t=fxLbl(o.r[1]);return (t||'ไม่เปลี่ยนค่าใด')+(o.go==='fail'?' · เขาจะไม่เล่าเรื่องนี้อีก':'')}
function arcBook(w){const key=SAVE+'_arcs',a=LS.get(key,{}),s=S.arc[w]||{},o=a[w]||{};a[w]={m:1,b:Math.max(o.b||0,s.b||0),done:o.done||(s.b>=K.arcs[w].beats.length?1:0)};LS.set(key,a)}
function arcDo(w,i,viaDM){const A=K.arcs[w],s={b:0,...(S.arc[w]||{})},bt=A.beats[s.b],o=bt&&bt.opts[i];if(!o)return null;
  let text=o.r[0],d=apply(o.r[1]);s.m=1;s.d=S.day;S.hist['a_'+w+s.b]=i;
  if(o.go==='fail'){s.f=1}else if(o.go!=='wait'){s.b++;if(s.b>=A.beats.length){const R=A.reward;text+=' '+(R.text||'');
    if(R.kind==='tip'){const t=hintTarget();text+=' '+P[w].name+'กระซิบ: “'+gossip(t)+'”';if(t){S.flags.hintTo=t.id}}
    else if(R.kind==='stand')S.ally=5;else S.arcR[R.kind]=w;S.arcR['by_'+R.kind]=w;SFX.play('win');d=[d,'ได้น้ำใจจาก'+P[w].name+': '+((K.arck||{})[R.kind]||ARCK[R.kind])].filter(Boolean).join(' · ')}}
  S.arc[w]=s;arcBook(w);return {text,d}}
function dmAns(i){const c=S.chat;if(!c||!c.dm||c.da)return;const r=arcDo(c.dm,i,1);if(!r)return;c.da={ms:[['me',K.arcs[c.dm].beats[0].opts[i].l,clock()],[c.dm,r.text,clock()]],delta:r.d};save();render()}
function arcTalk(w){const x=arcBeat(w);if(!x||S.phase!=='play')return;S.scene=P[w].scene;modal={arc:w};render()}
function arcPick(i){const w=modal&&modal.arc;if(!w)return;const x=arcBeat(w);if(!x)return;const l=x.bt.opts[i]&&x.bt.opts[i].l,r=arcDo(w,i);if(!r)return;SFX.play('talk');S.last={w,title:'เรื่องของ'+P[w].name,text:'“'+l+'” '+r.text,delta:r.d};modal=null;save();render()}
function arcLines(){if(!K.arcs)return '';return Object.keys(K.arcs).map(w=>{const A=K.arcs[w],s=S.arc[w];if(!s||!s.m)return '';return s.b>=A.beats.length?A.win:s.f?A.fail:A.idle}).filter(Boolean).map(t=>' '+t).join('')}
// ---------- สรุปคดี: K.concl={method:[{id,t,from}],motive:[...],truth:{doer,method,motive,boss},alt?:[...]} ----------
const LB=k=>((K.concl||{}).lbl||{})[k]||LBL[k];
const CO=()=>K.concl||null,SK0=['doer','method','motive','boss'],LBL={doer:'คนลงมือ',method:'วิธี',motive:'แรงจูงใจ',boss:'คนเบื้องหลัง'};
// concl.keys (ตอนที่ 6) เปลี่ยนชุดช่องได้ ช่อง doer/boss เป็นคน ช่องอื่นเลือกจากรายการ ถ้าไม่มี doer คนที่ถูกชี้คือช่อง boss (รวม none)
const SKs=()=>(CO()&&CO().keys)||SK0,NSL=()=>SKs().length;
const sus=()=>K.suspects.filter(w=>(K.split||!P[w].show||P[w].show(S))&&(!K.susOk||K.susOk(S,w)));
function optsOf(k){if(k==='doer')return sus().map(w=>({v:w,t:P[w].name}));if(k==='boss')return [...sus().map(w=>({v:w,t:P[w].name})),{v:'none',t:'ไม่มีใคร'}];
  return [{v:'?',t:'ยังไม่รู้'},...(CO()[k]||[]).filter(o=>anyOf(o.from)).map(o=>({v:o.id,t:o.t}))]}
function slotText(k,v){if(v==null)return '';if(k==='doer'||k==='boss')return v==='none'?'ไม่มีใคร':P[v]?P[v].name:'';if(v==='?')return 'ยังไม่รู้';const o=(CO()[k]||[]).find(o=>o.id===v);return o?o.t:'ยังไม่รู้'}
// ประโยคทางเลือก (alt) ใช้ตัดสินเมื่อช่องคนลงมือตรงกับของมันเท่านั้น ไม่งั้นเทียบกับประโยคหลัก
function score(c){let best=null;const ts=[CO().truth,...(CO().alt||[])],own=ts.filter(t=>t.doer===c.doer);(own.length?own:[ts[0]]).forEach(t=>{const m=SKs().map(k=>c[k]!=null&&c[k]===t[k]),n=m.filter(Boolean).length;if(!best||n>best.n)best={n,m,t}});return best}
const canAccuse=()=>S.phase==='accuse'||(CK()?!!(CK().canAccuse&&safe(()=>CK().canAccuse(S))):S.day>=AD());
function AD(){return K.accuseDay||4}
function submitWhy(){if(!canAccuse())return CK()?CK().accuseWhy||'ยังยื่นไม่ได้':'ยื่นได้ตั้งแต่วันที่ '+AD();if(!['play','accuse'].includes(S.phase))return '-';if(SKs().includes('doer')&&!S.concl.doer)return 'ยังไม่ได้เลือก'+LB('doer');if(SKs().includes('boss')&&!S.concl.boss)return 'ยังไม่ได้เลือก'+LB('boss');return ''}
function submit(){if(submitWhy())return;const c={...S.concl},sc=score(c),eff=!SKs().includes('doer')?c.boss:c.boss!=='none'?c.boss:c.doer;
  S.sub={...c,n:sc.n,m:sc.m,day:S.day};const wrong=sc.m.filter(x=>!x).length;
  if(eff===CO().truth.boss&&wrong){S.trust=clamp(S.trust-8*wrong);SFX.play('bad');
    S.last={title:'เรื่องเล่าที่มีรู',text:'คนที่ฟังสรุปของคุณซุบซิบกัน บางช่องไม่ตรงกับที่พวกเขารู้ เขาเริ่มไม่แน่ใจว่าจะยืนข้างคุณ',delta:'ช่องที่ผิด '+wrong+' ช่อง · ความไว้ใจ −'+8*wrong,chain:1}}
  else S.last=null;
  accuse(eff)}
function reviewWhy(){if(S.phase!=='play')return '-';if(CK()){if(S.hr<(CK().review||36))return 'ทบทวนได้ตั้งแต่'+(STP()===60?'':'เวลา ')+atH(CK().review||36).replace('ตอน ','');if(S.rev===S.day)return (STP()<60?'รอบนี้':'ครึ่งวันนี้')+'ทบทวนไปแล้ว รอไลน์กลุ่มรอบหน้าค่อยโทรใหม่';return ''}
  if(S.day<AD())return 'ทบทวนได้ตั้งแต่วันที่ '+AD();if(S.rev===S.day)return 'วันนี้ทบทวนไปแล้ว พรุ่งนี้ค่อยโทรใหม่';return ''}
function review(){if(reviewWhy())return;S.rev=S.day;const n=score(S.concl).n;SFX.play('ring');costH(1);
  spend(TX('reviewBtn'),(K.concl.review||TX('reviewText'))+` “ถูก ${n} จาก ${NSL()} ช่อง ${TX('reviewTail')}”`,'')}
function accuse(w){S.acc=w;const r=K.accuse(S,w);if(r.node){enter(r.node,'accuse');save();render()}else finish({id:r.end,who:r.who})}
// ---------- หลักฐานพอหรือยัง: K.need={boss,hand} (ค่าเริ่มต้น 4) · K.gapHints={boss:[{c:[...],t}],hand:[...]} ทิศทางที่ไม่บอกชื่อ ----------
const NEED=k=>((K.need||{})[k])||4;
// ทิศทางของหลักฐานฝั่งที่ยังขาด: เลือกข้อที่ยังมีหลักฐานในกลุ่มที่ผู้เล่นไม่ถือ ไม่เกินสองข้อ
function gapTips(side){const a=((K.gapHints||{})[side]||[]).filter(x=>[].concat(x.c||[]).some(c=>C[c]&&!has(c))).slice(0,2).map(x=>x.t);
  return a.length?a.join(' · '):'ลองกลับไปที่สถานที่ที่ยังตรวจไม่ครบ และคนที่ยังเล่าไม่หมด'}
function gapLine(side){const n=K.cnt(S,side),need=NEED(side);return n>=need?'':`หลักฐาน${K.tags[side]}ยังขาดอีก ${need-n} ชิ้น รอบหน้าลองทางนี้: ${gapTips(side)}`}
// ---------- ความคืบหน้าหลักฐานสองฝั่งระหว่างเล่น: แถวในแฟ้ม แถบเล็กใต้ค่าต่างๆ ตัวนับในผลที่ได้หลักฐาน การ์ดป้ากลางเรื่อง คำเตือนก่อนยื่น ----------
// ใช้ชื่อฝั่งของตอน (K.tags) และเกณฑ์ (NEED) เท่านั้น ไม่บอกชื่อคน ไม่บอกชื่อหลักฐานที่ยังไม่ได้ · ตอนที่ไม่มี K.tags หรือ K.cnt ไม่แสดงอะไร · ?noprog=1 ปิดทั้งหมด (ไว้เทียบในการทดสอบ)
const PGOFF=/[?&]noprog=1/.test(location.search);
const SIDES=()=>PGOFF||!K||VL()||!K.tags||typeof K.cnt!=='function'?[]:['hand','boss'].filter(k=>K.tags[k]);
const pgN=k=>K.cnt(S,k),pgShort=()=>SIDES().filter(k=>pgN(k)<NEED(k)),pgThin=()=>SIDES().filter(k=>pgN(k)<NEED(k)/2);
const pgTick=c=>SIDES().filter(k=>C[c][k]).map(k=>' · '+K.tags[k]+' '+pgN(k)+'/'+NEED(k)).join('');
function pgRows(){return SIDES().map(k=>{const n=pgN(k),need=NEED(k),ok=n>=need;
  return `<div class="pgr ${ok?'ok':''}" data-side="${k}"><span class="pgt"><i class="${k}"></i>${K.tags[k]}</span><span class="pgb"><i style="width:${Math.min(100,Math.round(n/need*100))}%"></i></span><b>${n}/${need}</b><em>${ok?'ครบแล้ว':'ยังขาด '+(need-n)+' ชิ้น'}</em></div>`}).join('')}
function pgMini(){const s=SIDES();return s.length?`<div class="pgmini">`+s.map(k=>{const n=pgN(k),need=NEED(k);return `<span class="${n>=need?'ok':''}" data-side="${k}"><i class="${k}"></i>${K.tags[k]} ${n}/${need}</span>`}).join('')+`</div>`:''}
function pgWarn(){const a=pgShort();return a.length?`<p class="risk bad pgwarn">${a.map(k=>`หลักฐาน${K.tags[k]} มี ${pgN(k)} จาก ${NEED(k)} ชิ้น ยื่นตอนนี้จะจบแบบเอื้อมไม่ถึง`).join('<br>')}<br><small>เป็นแค่คำเตือน ยังกดยื่นได้</small></p>`:''}
// การ์ดป้ากลางเรื่อง: ครั้งเดียวต่อรอบ เช้าวันกลางเรื่อง (K.nudgeDay หรือ วันที่ ครึ่งหนึ่งของ K.days บวกหนึ่ง: 7 วัน = วันที่ 4) ถ้าฝั่งไหนมีไม่ถึงครึ่งของเกณฑ์
// S.ngd = วันที่ตัดสินแล้ว (เซฟเก่าไม่มีค่านี้ก็โหลดได้ และวันเลยไปแล้วจึงไม่ขึ้นซ้ำ) · K.nudgeBy=[หัวการ์ด, คำนำ, คำเปิดในเครื่องหมายคำพูด?, คำปิด?] ใช้แทนคำของป้าได้ (ตอนที่ 10 ป้าอยู่ในทัณฑสถาน ทนายเป็นคนโทร)
const NGBY={_:['ป้าโทรมาตอนเช้า','ป้าเจ้าของหอโทรมาถามว่าคดีไปถึงไหนแล้ว คุณอ่านแฟ้มให้ฟัง ป้าเงียบไปครู่หนึ่ง'],
  s4:['ป้าโทรมาระหว่างรอสาย','ป้าเจ้าของหอโทรมาถามว่าเรื่องไปถึงไหนแล้ว คุณอ่านแฟ้มให้ฟังเร็วๆ ป้าเงียบไปครู่หนึ่ง'],
  s5:['วิทยุของศูนย์ดังตอนเช้า','เสียงป้าเจ้าของหอขาดเป็นช่วงๆ ผ่านวิทยุของศูนย์ ถามว่าคดีไปถึงไหนแล้ว คุณอ่านแฟ้มให้ฟัง ป้าเงียบไปครู่หนึ่ง']};
const nudgeDay=()=>K.nudgeDay||Math.floor(K.days/2)+1;
function nudge(){if(!S.last||S.ngd||S.day!==nudgeDay()||!SIDES().length)return;S.ngd=S.day;const th=pgThin();if(!th.length)return;
  const by=K.nudgeBy||NGBY[K.id]||(TX('nudgeHead')?[TX('nudgeHead'),TX('nudgeLead')]:NGBY._),say=th.map(k=>`หลักฐาน${K.tags[k]}ยังมีแค่ ${pgN(k)} จาก ${NEED(k)} ชิ้น`).join(' ส่วน');
  S.last.ng={h:by[0],text:`${by[1]} “${by[2]||TX('nudgeOpen')} ${say} ${by[3]||TX('nudgeClose')}” ${TX('nudgeTail')} ${th.map(gapTips).join(' · ')}`,delta:th.map(k=>K.tags[k]+' '+pgN(k)+'/'+NEED(k)).join(' · ')}}
// K.verdict(S,e) แทนข้อความผลทั้งหมด [ชั้นสี,หัว,ข้อความ,บอกว่าขาดอะไร?] (s29: ไม่มีคนร้ายให้ชี้) · KW อ่านคำเฉพาะตอนที่ไม่มีในตารางคำตั้งต้น
const KW=(k,d)=>(K.words||{})[k]||d;
function verdict(e){if(K.verdict){const v=safe(()=>K.verdict(S,e))&&K.verdict(S,e);if(v)return v}const t=K.truth,a=S.acc,n=w=>P[w].name,h=K.cnt(S,'hand'),b=K.cnt(S,'boss'),why=(w=>typeof w==='function'?w(S):w)((K.why||{})[e.id])||'',NB=NEED('boss'),NH=NEED('hand');
  if(!a)return['bad','ยังไม่ได้ชี้ตัวใคร','คดีจบก่อนที่คุณจะได้ชี้ตัว '+why];
  if(a===t.boss){
    if(K.good.includes(e.id)){const y=why&&e.id!==K.good[0]?' '+why:'';return h>=NH?['ok','ชี้ถูกตัว',`${n(t.boss)}คือ${t.bossRole} ส่วน${n(t.hand)}คือ${t.handRole} ${KW('okBoth','คุณมีหลักฐานพอเอาผิดได้ทั้งคู่')}${y}`]
      :['ok','ชี้ถูกตัว',`${n(t.boss)}คือ${t.bossRole} ส่วน${n(t.hand)}คือ${t.handRole} หลักฐานของคุณพอเอาผิดตัวการ ส่วน${n(t.hand)}ยังมัดได้ไม่ครบ${y}`,gapLine('hand')]}// ตอนจบดีที่ไม่ใช่ดีที่สุดบอกด้วยว่าขาดอะไร (K.why)
    if(b<NB)return['half','ชี้ถูกตัว แต่หลักฐานไม่พอ',`${n(a)}คือ${t.bossRole}จริง แต่คุณมีหลักฐานที่ชี้ถึงเขาแค่ ${b} ชิ้น ต้องมีอย่างน้อย ${NB} ชิ้น`,gapLine('boss')];
    return['half','ชี้ถูกตัว แต่เอาผิดไม่สำเร็จ',`${n(a)}คือ${t.bossRole}จริง และหลักฐานของคุณก็พอ ${why}`]}
  if(a===t.hand)return h>=NH?['half','ชี้ถูกครึ่งเดียว',`${n(a)}คือ${t.handRole}จริง แต่ยังมี${t.bossRole}อยู่เบื้องหลัง และคุณไม่ได้ชี้ตัวเขา`,gapLine('boss')]
    :['half','ชี้ถูกคน แต่หลักฐานไม่พอ',`${n(a)}คือ${t.handRole}จริง แต่คุณมีหลักฐานที่ชี้ถึงเขาแค่ ${h} ชิ้น ต้องมีอย่างน้อย ${NH} ชิ้น และยังมี${t.bossRole}อยู่เบื้องหลังอีกคน`,gapLine('hand')];
  // K.wrongWhy[w] ข้อความแทนสำหรับคนที่ชี้ผิด เช่นคนที่ทำบางอย่างจริงแต่ไม่ใช่คนผิด
  return['bad','ชี้ผิดตัว',(K.wrongWhy||{})[a]||`${n(a)}ไม่ใช่คนทำ คนผิดตัวจริงยังลอยนวล`]}
// ช่องสรุปพร้อมเครื่องหมายถูกผิด ตอนจบที่ไม่ดีไม่บอกคำตอบของช่องที่ผิด
function slotRows(e){const s=S.sub;if(!s||!CO())return '';const good=K.good.includes(e.id),sc=score(s);
  return `<div class="slots">`+SKs().map((k,i)=>`<div class="sl ${sc.m[i]?'ok':'no'}"><i>${sc.m[i]?'ถูก':'ผิด'}</i><span><b>${LB(k)}</b> ${slotText(k,s[k])}${!sc.m[i]&&good?`<em>ที่จริง: ${slotText(k,sc.t[k])}</em>`:''}</span></div>`).join('')+`<p class="delta">สรุปถูก ${sc.n} จาก ${NSL()} ช่อง${good||sc.n===4?'':' · ช่องที่ผิดต้องหาเอาเองในรอบหน้า'}</p></div>`}
// S.endNew: รหัสตอนจบถ้าเพิ่งได้ครั้งแรกในรอบนี้ (การ์ดทำเนียบนักสืบบอก +แต้ม) · RANK.onEnd() ส่งตอนจบชุดใหม่ถ้าผู้เล่นลงชื่อทำเนียบไว้แล้ว
function finish(e){SFX.play(K.good.includes(e.id)?'win':'lose');S.endNew=endsOf(SAVE).includes(e.id)?'':e.id;S.end=e;S.phase='end';S.node=null;S.scene=(K.endBg||{})[e.id]||S.scene;ends(e.id);
  if(e.id==='goat'&&e.who){const g=LS.get(SAVE+'_goats',[]);if(!g.includes(e.who)){g.push(e.who);LS.set(SAVE+'_goats',g)}}
  logDay();memSave();chatKeep();achCheck(e);save();try{window.RANK&&RANK.onEnd()}catch(x){}render()}
// เก็บไลน์ของรอบที่จบแล้วไว้ให้สมุดคดีเปิดอ่านซ้ำ ข้อความที่ถูกยกเลิกเก็บคำที่รู้แล้วไปด้วย
function chatKeep(){if(!K.chat||!S.chatLog.length)return;const bake=l=>({...l,ms:l.ms.map(m=>m[0]==='del'?[m[0],m[1],m[2],m[3],(S.del[m[3]]&&S.del[m[3]].r&&delOf(m[3])||{}).t||'']:m)});
  LS.set(SAVE+'_lastchat',{log:S.chatLog.map(bake),pm:S.pmLog,end:S.end&&S.end.id})}
function grade(){const sc=S.trust+S.cond+Math.max(-20,Math.min(40,S.money/150));return sc>=150?TX('gradeTop'):sc>=105?TX('gradeMid'):TX('gradeLow')}
// ---------- ความสำเร็จ: เก็บใน dormcase_ach = {id: caseId} ----------
const ACH=[
 {id:'clean',t:'สรุปไม่มีรู',d:'ปิดคดีได้ดีด้วยสรุปที่ถูกครบทุกช่อง',f:x=>x.good&&x.n===NSL()},
 {id:'soft',t:'ไม่ต้องขึ้นเสียง',d:'ปิดคดีได้ดีโดยไม่กดดันใครเลย',f:x=>x.good&&!S.used.pr},
 {id:'keys',t:'กุญแจอยู่ในพวง',get d(){return TX('achKeysD')},f:x=>x.good&&!S.pw.snoop&&!S.pw.caught&&!Object.keys(S.pw.threat).length},
 {id:'early',t:'ไม่รอวันสุดท้าย',d:'ยื่นสรุปและปิดคดีได้ดีก่อนวันที่ 7',f:x=>x.good&&S.sub&&S.sub.day<(K.earlyDay||7)},
 {id:'cards',get t(){return TX('achCardsT')},get d(){return TX('achCardsD')},f:x=>x.good&&!S.used.hint},
 {id:'liar',t:'ไม่มีคำโกหกรอด',d:'หักล้างคำโกหกได้ครบทุกข้อของตอนในรอบเดียว',f:x=>x.lies.length&&x.lies.every(l=>S.broke.includes(l.id))},
 {id:'loved',t:'หอในใจคน',d:'จบเรื่องด้วยความไว้ใจ 80 ขึ้นไป',f:x=>S.trust>=80&&x.e.id!=='empty'},
 {id:'full',t:'แฟ้มเต็ม',d:'เคยถือหลักฐานครบทุกชิ้นของตอน (นับรวมทุกรอบ)',f:x=>Object.keys(C).every(c=>x.mem.includes(c))},
 {id:'goats',t:'แพะครบคอก',d:'เคยเห็นตอนจบชี้ผิดตัวของทุกคน',f:x=>Object.keys(K.GOAT).every(w=>x.goats.includes(w))},
 {id:'both',t:'สองแฟ้มปิดสนิท',get d(){return TX('achBothD')+(ORDER.some(id=>seasonOf(CASES[id])>1)?'ของซีซั่น 1':'')},f:()=>ORDER.filter(id=>seasonOf(CASES[id])===1).every(id=>endsOf(CASES[id].save).some(x=>CASES[id].good.includes(x)))}];
const achAll=()=>LS.get('dormcase_ach',{});
function achCheck(e){const got=achAll(),x={e,good:K.good.includes(e.id),n:S.sub?S.sub.n:0,lies:allLies(),mem:mem().clues,goats:LS.get(SAVE+'_goats',[])},neu=[];
  [...ACH.map(a=>({...a,key:a.id})),...(K.ach||[]).map(a=>({...a,key:K.id+'_'+a.id,f:y=>a.test(S,e,y.good)}))].forEach(a=>{if(!got[a.key]&&a.f(x)){got[a.key]=K.id;neu.push(a)}});
  if(neu.length){LS.set('dormcase_ach',got);neu.forEach(a=>toast('ได้ความสำเร็จ: '+a.t))}}
let toasts=[],toastOn=false;
function toast(t){toasts.push(t);if(!toastOn)nextToast()}
function nextToast(){const el=$('achtoast');if(!el)return;const t=toasts.shift();if(!t){el.className='achtoast';toastOn=false;return}
  toastOn=true;el.textContent=t;el.className='achtoast on';setTimeout(()=>{el.className='achtoast';setTimeout(nextToast,350)},2600)}
// ---------- ภาพสรุปไปแชร์ 1080x1350 ไม่มีชื่อคนร้าย ----------
function dayColor(i){const L=S.dlog||[],x=L[i];if(!x)return '#2b4553';const prev=i?L[i-1]:{t:(L[0]&&L[0].t)||S.trust,n:0};
  return x.t-prev.t<=-5?'#cf4a32':x.n-prev.n>=2?'#6fb59a':'#f2a541'}
async function shareCard(){try{await document.fonts.ready}catch(e){}
  const cv=document.createElement('canvas');cv.width=1080;cv.height=1350;const g=cv.getContext('2d'),drawn=[];
  const E=K.ENDS[S.end.id],V=verdict(S.end),sc=S.sub&&CO()?score(S.sub).n:null;
  const font=(px,disp)=>`${px}px ${disp?'Chonburi,':''}"IBM Plex Sans Thai Looped","Noto Sans Thai",sans-serif`;
  const seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter('th',{granularity:'word'}):null;
  const words=s=>seg?[...seg.segment(s)].map(x=>x.segment):s.split(/(\s+)/);
  const text=(s,x,y,px,col,opt={})=>{g.font=font(px,opt.disp);g.fillStyle=col;g.textAlign=opt.align||'left';g.textBaseline='alphabetic';
    const max=opt.max||900,lines=[];let line='';words(s).forEach(w=>{if(g.measureText(line+w).width>max&&line.trim()){lines.push(line.trim());line=w.trimStart()}else line+=w});if(line.trim())lines.push(line.trim());
    lines.forEach((l,i)=>{g.fillText(l,x,y+i*px*1.35);drawn.push(l)});return y+lines.length*px*1.35};
  g.fillStyle='#0e1a22';g.fillRect(0,0,1080,1350);
  g.strokeStyle='#f2a541';g.lineWidth=6;g.strokeRect(40,40,1000,1270);
  g.fillStyle='#172a35';g.fillRect(70,70,940,8);
  let y=text(document.title,540,190,72,'#f2a541',{disp:1,align:'center'});
  y=text(K.season+' · '+K.title,540,y+10,40,'#8fa5b0',{align:'center'});
  g.fillStyle='#efe4cc';g.fillRect(90,y+30,900,440);
  g.save();g.translate(860,y+90);g.rotate(.14);g.strokeStyle='#cf4a32';g.lineWidth=5;g.strokeRect(-90,-38,180,64);g.restore();
  text('ปิดแฟ้ม',860,y+110,34,'#cf4a32',{disp:1,align:'center'});
  let yy=text('ตอนจบของคุณ',130,y+110,34,'#5d5340');
  yy=text(E[0],130,yy+40,64,'#cf4a32',{disp:1,max:820});
  yy=text(KW('verdictL','ผลการชี้ตัว')+': '+V[1],130,yy+20,44,'#22303a',{max:820});
  const rows=[sc!=null?'สรุปคดีถูก '+sc+' จาก '+NSL()+' ช่อง':'ยังไม่ได้ยื่นสรุปคดี','หลักฐาน '+S.clues.length+' จาก '+TOTAL,TX('gradeL')+': '+grade()];
  y=y+530;rows.forEach(r=>{y=text(r,130,y,42,'#efe4cc')+6});
  text(CK()?DUR(CK().hours,1)+'ของคุณ':(['','หนึ่ง','สอง','สาม','สี่','ห้า','หก','เจ็ด','แปด'][K.days]||K.days)+'วันของคุณ',130,y+30,30,'#8fa5b0');
  for(let i=0;i<K.days;i++){g.fillStyle=dayColor(i);g.fillRect(130+i*118,y+52,96,96);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(130+i*118,y+132,96,16)}
  text('คุณจะปิดคดีนี้ได้ดีกว่านี้ไหม',540,1272,32,'#8fa5b0',{align:'center'});
  return {cv,drawn}}
async function share(){const {cv}=await shareCard(),t=$('toast');
  cv.toBlob(async b=>{const f=new File([b],'dormcase-'+K.id+'.png',{type:'image/png'});
    try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:document.title});return}}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;document.body.appendChild(a);a.click();a.remove();if(t)t.textContent='บันทึกภาพแล้ว'},'image/png')}
// ---------- วิธีเล่น: สอนห้าขั้นทับหน้าจอจริง ไม่แตะสถานะเกม เก็บว่าเคยดูแล้วใน dormcase_tut ----------
const TUT=[
 {sel:'#stats',t:'สี่ค่าของหอ',d:'เงินใช้ซ่อมหอและซื้อข้อมูล ความไว้ใจทำให้คนยอมเล่า สภาพหอทรุดลงทุกคืน ถูกจับตายิ่งสูง คนร้ายยิ่งตอบโต้'},
 {sel:'#pips',alt:'#scene',t:'วันละสามช่วง',d:'เช้า บ่าย ค่ำ ทำได้ช่วงละหนึ่งอย่าง ช่องทึบคือช่วงที่เหลือ ครบสามช่วงแล้วเข้ากลางคืน'},
 {sel:'[data-tab=people]',t:'แท็บผู้คน',d:'คุยกับคนในซอย ถามดีได้ใจ แต่ต้องไว้ใจกันก่อน กดดันได้คำตอบเร็ว แต่ถูกจับตาเพิ่ม'},
 {sel:'#main h3',t:'ตรวจสถานที่',d:'ในแท็บหอพัก กดสถานที่เพื่อหาหลักฐาน ข้างล่างคืองานดูแลหอ ใช้เมื่อเงินหรือความไว้ใจเริ่มตก'},
 {sel:'[data-tab=file]',t:'แฟ้มคดี',d:'หลักฐานทั้งหมดอยู่ที่นี่ พร้อมแบบฟอร์มสรุปคดี เติมช่องว่างแล้วยื่นได้ตั้งแต่วันที่ 4'}];
let tut=null;
// สอนทีละอย่างตอนที่ต้องใช้ (ตอนที่มีฉากเปิด K.op0 และเล่นครั้งแรก: S.gd) กล่องละหนึ่งเรื่อง ปิดแล้วไม่ขึ้นซ้ำ (S.gs = จำนวนที่ดูแล้ว) ครบแล้วถือว่าดูวิธีเล่นแล้ว
const GUIDE=[
 {on:()=>S.slot<1,sel:'#main [data-a=ins]',tab:'dorm',t:'เริ่มจากตรงนี้',d:'แตะสถานที่เพื่อหาหลักฐาน วันหนึ่งมีสามช่วง เช้า บ่าย ค่ำ ทำได้ช่วงละหนึ่งอย่าง'},
 {on:()=>S.slot>=1&&S.clues.length>0,sel:'[data-tab=file]',t:'ได้หลักฐานแล้ว',d:'ทุกชิ้นเก็บอยู่ในแฟ้มคดี เปิดอ่านซ้ำได้ ไม่เสียเวลา ยื่นสรุปคดีได้ตั้งแต่วันที่ 4'},
 {on:()=>S.slot>=2||S.day>1,sel:'[data-tab=people]',t:'ไปคุยกับคนบ้าง',d:'ถามดีได้ใจ แต่ต้องไว้ใจกันก่อน กดดันได้คำตอบเร็ว แต่ถูกจับตาเพิ่ม'},
 {on:()=>S.day>1,sel:'#stats',t:'สี่ค่าของหอ',d:'เงินใช้ซ่อมหอและซื้อข้อมูล ความไว้ใจทำให้คนยอมเล่า สภาพหอทรุดลงทุกคืน ถูกจับตายิ่งสูง คนร้ายยิ่งตอบโต้ งานดูแลหออยู่ท้ายแท็บหอพัก'}];
const gdOn=()=>S.gd&&!window.__noTut&&!LS.get('dormcase_tut',0)&&(S.gs||0)<GUIDE.length;
const fold1=()=>S.gd===1&&S.day===1;
// เรียกท้าย render: วิธีเล่นเต็มที่รอฉากเปิดจบ (S.tw) หรือกล่องสอนทีละอย่าง
function guide(){if(typeof tut==='number')return;const on=S.phase==='play'&&!modal&&!sheet&&!menu&&!book&&!back&&!(window.SF&&SF.on);if(on&&S.tw&&!window.__noTut){delete S.tw;save();return tutStart()}
  const g=on&&gdOn()?GUIDE.find((x,i)=>i>=(S.gs||0)&&x.on()):null;tut=g&&(!g.tab||S.tab===g.tab)?g:null;renderTut()}
// ตอนที่ใช้นาฬิกาชั่วโมง ขั้นที่สองและขั้นสุดท้ายของการสอนเล่าเรื่องเวลาแทน
const tutBase=i=>{const d=TX('tut'+i,{day:AD()});return d==null?TUT[i]:{...TUT[i],d}};
const tutAt=i=>K.tut&&K.tut[i]?{...tutBase(i),...K.tut[i]}:!CK()?tutBase(i):i===1?{sel:'#stats .hud',alt:'#scene',t:CK().tutT||'นาฬิกานับถอยหลัง',d:CK().tut||''}:i===4&&CK().fileTut?{...tutBase(4),d:CK().fileTut}:tutBase(i);
function returning(){return ORDER.some(id=>{const c=CASES[id],m=LS.get(c.save+'_mem',null),s=LS.get(c.save,null);return endsOf(c.save).length||(m&&m.runs)||(s&&s.v===2&&(s.day>1||s.slot>0||(s.clues||[]).length))})}
function tutStart(){tut=0;renderTut()}
function tutEnd(){tut=null;LS.set('dormcase_tut',1);renderTut()}
const shown=el=>el&&el.getClientRects().length&&el.getBoundingClientRect().width>0;
function renderTut(){let el=$('tut');if(tut==null){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='tut';document.body.appendChild(el)}
  const one=typeof tut==='object',st=one?tut:tutAt(tut);let t=document.querySelector(st.sel);if(!shown(t))t=st.alt?document.querySelector(st.alt):null;if(!shown(t))t=null;
  if(t&&!one&&getComputedStyle(t.closest('nav')||t).position!=='fixed')t.scrollIntoView({block:'center'});
  const W=innerWidth,H=innerHeight,bw=Math.min(448,W-24),bl=(W-bw)/2;let hole='',top=(H-170)/2;
  if(t){const r=t.getBoundingClientRect(),pd=6;hole=`<div class="tuthole" style="left:${r.left-pd}px;top:${r.top-pd}px;width:${r.width+pd*2}px;height:${r.height+pd*2}px"></div>`;
    top=(one?r.bottom+pd+200<H:r.top+r.height/2<H/2)?r.bottom+pd+10:Math.max(8,r.top-pd-10-180)}
  const last=tut===TUT.length-1;
  el.className=(t?'':'dim')+(one?' one':'');el.innerHTML=hole+`<div class="tutbox" role="dialog" aria-label="วิธีเล่น" style="left:${bl}px;width:${bw}px;top:${top}px"><b>${st.t}</b><p>${st.d}</p><div class="tutrow">${one?'<span></span><button class="tskip" data-a="tutskip">ไม่ต้องสอนแล้ว</button><button class="tnext" data-a="tutnext">เข้าใจแล้ว</button>':`<span>${tut+1}/${TUT.length}</span><button class="tskip" data-a="tutskip">ข้ามการสอน</button><button class="tnext" data-a="tutnext">${last?'เริ่มเล่น':'ต่อไป'}</button>`}</div></div>`}
addEventListener('resize',()=>{if(tut!=null)renderTut()});
let tutSc=0;addEventListener('scroll',()=>{if(tut&&typeof tut==='object'&&!tutSc)tutSc=requestAnimationFrame(()=>{tutSc=0;if(tut&&typeof tut==='object')renderTut()})},{passive:true});
// ---------- ย้ายเครื่อง: ทุกคีย์ dormcase* → JSON → บีบอัด (ถ้าทำได้) → base64url · รูปแบบ DC1<j|z>.<ข้อมูล>.<crc32> ----------
const crc=s=>{let c,r=-1;for(let i=0;i<s.length;i++){c=(r^s.charCodeAt(i))&255;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;r=(r>>>8)^c}return ((r^-1)>>>0).toString(16).padStart(8,'0')};
const b64u=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64u=s=>{const b=atob(s.replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))};
const pipe=async(u,T)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer());
function dcKeys(){const a=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('dormcase')&&!/^dormcase_accm?$/.test(k))a.push(k)}return a.sort()}
async function exportCode(){const o={};dcKeys().forEach(k=>o[k]=localStorage.getItem(k));let u=new TextEncoder().encode(JSON.stringify(o)),m='j';
  if(window.CompressionStream){try{u=await pipe(u,new CompressionStream('deflate-raw'));m='z'}catch(e){}}
  const b=b64u(u);return 'DC1'+m+'.'+b+'.'+crc(b)}
async function importCode(code){const x=/^DC1([jz])\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(String(code||'').replace(/\s+/g,''));
  if(!x)throw new Error('รหัสนี้ไม่ใช่รหัสเซฟของเกมนี้ ต้องขึ้นต้นด้วย DC1');if(crc(x[2])!==x[3])throw new Error('รหัสไม่ครบหรือถูกแก้ไข ลองคัดลอกใหม่ทั้งหมด');
  let u;try{u=unb64u(x[2]);if(x[1]==='z'){if(!window.DecompressionStream)throw 0;u=await pipe(u,new DecompressionStream('deflate-raw'))}}catch(e){throw new Error('เปิดรหัสไม่ได้ในเบราว์เซอร์นี้')}
  let o;try{o=JSON.parse(new TextDecoder().decode(u))}catch(e){throw new Error('ข้อมูลในรหัสเสีย')}
  if(!o||typeof o!=='object'||Array.isArray(o)||!Object.keys(o).length||Object.entries(o).some(([k,v])=>!k.startsWith('dormcase')||typeof v!=='string'))throw new Error('ข้อมูลในรหัสไม่ใช่เซฟของเกมนี้');
  return o}
function applyImport(o){dcKeys().forEach(k=>localStorage.removeItem(k));Object.entries(o).forEach(([k,v])=>{if(!/^dormcase_accm?$/.test(k))localStorage.setItem(k,v)});location.reload()}
let PU={code:'',msg:'',input:'',pend:null};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function portBody(){const n=PU.pend?Object.keys(PU.pend).length:0;
  return `<p class="risk">รหัสนี้เก็บเซฟทุกตอน ตอนจบ ความจำ ความสำเร็จ และการตั้งค่า คัดลอกไปวางในเครื่องใหม่ที่หน้านี้</p>
  <textarea id="pcode" class="code" readonly aria-label="รหัสเซฟของเครื่องนี้">${esc(PU.code||'กำลังสร้างรหัส')}</textarea>
  <button class="act" data-a="pcopy" ${PU.code?'':'disabled'}>คัดลอกรหัส<small>${PU.code.length?PU.code.length.toLocaleString()+' ตัวอักษร':''}</small></button>
  <h3>นำเข้าจากเครื่องอื่น</h3><textarea id="pin" class="code" placeholder="วางรหัสที่ขึ้นต้นด้วย DC1" aria-label="วางรหัสเซฟ">${esc(PU.input)}</textarea>
  <button class="act" data-a="pimp">ตรวจรหัส<small>ยังไม่เขียนทับจนกว่าจะยืนยัน</small></button>
  ${PU.msg?`<p class="risk bad" id="pmsg">${PU.msg}</p>`:''}
  ${PU.pend?`<p class="risk">รหัสถูกต้อง มีข้อมูล ${n} รายการ ถ้ายืนยัน เซฟ ตอนจบ และความจำทั้งหมดในเครื่องนี้จะถูกแทนที่</p><button class="act danger" data-a="pok">ยืนยัน เขียนทับเซฟในเครื่องนี้</button>`:''}`}
// ---------- เปิดในแอปแชต: แนะนำให้เปิดในเบราว์เซอร์ของเครื่อง ปิดแล้วจำใน dormcase_iab ----------
const UA=navigator.userAgent||'',IAB=/\bLine\//.test(UA)?'LINE':/FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(UA)?'Facebook':/Instagram/i.test(UA)?'Instagram':/TikTok|musical_ly|Bytedance/i.test(UA)?'TikTok':'';
function iabTip(){if(!IAB||LS.get('dormcase_iab',0))return '';const how=IAB==='LINE'?'กดปุ่มสามจุดมุมขวาบน แล้วเลือกเปิดในเบราว์เซอร์อื่น':'กดปุ่มสามจุดมุมขวาบน แล้วเลือกเปิดในเบราว์เซอร์';
  return `<div class="iab" role="note"><span>เปิดอยู่ในแอป ${IAB} เซฟและการแชร์จะทำงานดีกว่าในเบราว์เซอร์ของเครื่อง ${how}</span><button data-a="iabx">ปิด</button></div>`}
// ---------- เลี้ยงกาแฟ: แสดงเฉพาะเมื่อ config.js ตั้ง window.DONATE={qr,note} ----------
const DON=()=>window.DONATE&&window.DONATE.qr?window.DONATE:null;
// w = ที่ที่กด (menu / end) ใช้นับสถิติแยกที่
const donBtn=w=>DON()?`<button class="act" data-a="sheet" data-s="donate" data-w="${w||''}">เลี้ยงกาแฟทีมงาน<small>ค่าขนม ชา กาแฟ · เปิดคิวอาร์พร้อมเพย์</small></button>`:'';
const stat=(e,d)=>{try{window.dcStat&&window.dcStat(e,d)}catch(x){}};// stats.js ส่งเฉพาะบนลิงก์จริง
// หน้าตอนจบ: การ์ดตอนต่อไป (ตอนสุดท้ายที่มีอยู่: บอกว่ามีตอนต่อไปกำลังเขียน)
// K.closing={h,t} ตอนที่ปิดเรื่องหลัก: การ์ดขอบคุณแทนการ์ด "กำลังเขียน" พร้อมปุ่มเลี้ยงกาแฟในการ์ด (ปุ่มท้ายหน้าจึงไม่ซ้ำ) และปุ่มกลุ่มคนเล่นต่อจากปุ่มกาแฟ
// กลุ่มคนเล่น (group.js ตั้งค่า window.GROUP ใน config.js): ไม่ได้ตั้งค่า GR() เป็น null ไม่มีอะไรขึ้น
const GR=()=>window.GRP&&window.GRP.on?window.GRP:null;
function nextCard(id,good){if(!id&&K.closing)return `<div class="card nextc closing"><span class="stampmark">ขอบคุณ</span><h2>${K.closing.h}</h2>${[].concat(K.closing.t).map(x=>`<p>${x}</p>`).join('')}${DON()?`<div class="btns">${donBtn('end')}</div>`:''}${GR()?GRP.closeHtml():''}${window.RANK?RANK.closeHtml():''}</div>`;
  if(!id)return `<div class="card nextc"><span class="stampmark">ตอนต่อไป</span><h2>ตอนต่อไปกำลังเขียนอยู่</h2><p>${TX('soon')}${DON()?' ค่ากาแฟที่เลี้ยงทีมงานคือเวลาที่ใช้เขียนตอนเหล่านั้น':''} ระหว่างรอ ลองเก็บตอนจบที่ยังไม่เจอในสมุดคดีได้</p></div>`;
  const c=CASES[id],note=!good&&!c.standalone&&seasonOf(c)===seasonOf(K)?'เรื่องต่อจากตอนนี้ เล่นต่อได้เลย หรือกลับมาปิดคดีนี้ให้ดีกว่าเดิมก่อนก็ได้':'';
  return `<div class="card nextc"><span class="stampmark">ตอนต่อไป</span><p class="delta">${c.season}</p><h2>${c.title}</h2><p>${c.blurb}</p>${note?`<p class="delta">${note}</p>`:''}</div>
  <div class="btns" style="margin-bottom:12px"><button class="act primary big" data-a="season" data-id="${id}" data-next="1">เล่น${seShort(c)}<small>${c.title} · เปิดแฟ้มตอนต่อไป</small></button></div>`}
// ตอนสุดท้ายของซีซั่น: การ์ดพาไปตอนแรกของซีซั่นถัดไป ต่อจากการ์ดปิดเรื่อง (มีเมื่อมีซีซั่นถัดไป) · ใช้ data-s2 ไม่ใช่ data-next
const seaEps=n=>ORDER.filter(id=>seasonOf(CASES[id])===n),seaFirst=n=>CASES[seaEps(n)[0]]||null;
const s2Lead=()=>{const n=seasonOf(K);return seaEps(n).pop()===K.id?seaFirst(n+1):null};
function s2Card(){const c=s2Lead();if(!c)return '';
  return `<div class="card s2lead"><span class="stampmark">คดีใหม่</span><p class="delta">${c.season}</p><h2>${c.title}</h2><p>${c.blurb}</p></div>
  <div class="btns" style="margin-bottom:12px"><button class="act primary big" data-a="season" data-id="${c.id}" data-s2="1">เปิดซีซั่น ${seasonOf(c)} · ${SERIES[seasonOf(c)]}<small>${seasonOf(c)===2?'คดีใหม่ในหอนักศึกษา':SEAD[seasonOf(c)][0]}</small></button></div>`}
// บรรทัดก่อนปุ่มเลี้ยงกาแฟบนหน้าตอนจบ
const donLine=(good,last)=>last?'ถ้าอยากให้ตอนต่อไปมาเร็วขึ้น เลี้ยงกาแฟทีมงานได้ตรงนี้':good?'ถ้าคดีนี้ทำให้คุณลุ้นจนจบ เลี้ยงกาแฟทีมงานสักแก้วได้ ทุกแก้วกลายเป็นคดีตอนต่อไป':TX('likeLine');
// หน้าเปิดคดีของตอนที่ยังไม่เริ่ม: ภาพฉากประจำตอนอยู่บนสุด ตามด้วยประโยคเปิดคดีและปุ่มเริ่มปุ่มเดียว เรื่องเต็มและปุ่มรองอยู่ใต้ปุ่ม
const eyb=(c,x)=>`<p class="eyb"><b>${seShort(c)}</b><span>ซีซั่น ${seasonOf(c)} · ${SERIES[seasonOf(c)]}${x?' · '+x:''}</span></p>`;
const prevOf=id=>{const oi=ORDER.indexOf(id),p=oi&&CASES[ORDER[oi-1]];return p&&seasonOf(p)===seasonOf(CASES[id])?p:null};
const memN=id=>{const m=LS.get(CASES[id].save+'_mem',null);return m&&m.clues?m.clues.length:0};
const forgetBtn=id=>memN(id)?`<button class="act" data-a="forget" data-id="${id}">ล้างความจำ${seShort(CASES[id])}<small>จำหลักฐานจากรอบก่อนได้ ${memN(id)} ชิ้น · ล้างแล้วเริ่มเหมือนไม่เคยเล่น</small></button>`:'';
const startBtn=()=>`<button class="act primary big" data-a="start">${K.startLabel}<small>เริ่มคดี · ${window.NOSTORE?'เบราว์เซอร์นี้เก็บเซฟไม่ได้ ดูด้านล่าง':'เซฟให้อัตโนมัติ เล่นต่อทีหลังได้'}</small></button>`;
function introHtml(){const I=K.intro||[],pv=prevOf(K.id),pn=pv&&!K.standalone&&!endsOf(pv.save).some(x=>pv.good.includes(x));
  return `<div class="card hook">${eyb(K)}<h2>${I[0]||K.title}</h2><p>${K.blurb||''}</p>${pn?`<p class="epnote">เรื่องต่อจาก${seShort(pv)} แนะนำให้ปิดคดีนั้นก่อน แต่เริ่มตอนนี้เลยก็ได้</p>`:''}</div>`+
   `<div class="btns gobar">${startBtn()}</div>`+(window.ACC?ACC.line():'')+iabTip()+
   `<h3>${TX('beforeH')}</h3><div class="card">${I.slice(1).map(p=>`<p>${p}</p>`).join('')}${mem().clues.length?`<p class="deja">${K.deja||'คุณรู้สึกเหมือนเคยยืนอยู่ตรงนี้มาก่อน บางประตูคุณจำได้ว่าต้องเคาะ บางคำคุณจำได้ว่าต้องถาม'}</p>`:''}</div>`+
   `<div class="btns">${forgetBtn(K.id)}${ORDER.length>1?`<button class="act" data-a="menu">เลือกตอน<small>ดูทุกตอน สมุดคดี และวิธีเล่น</small></button>`:''}</div>`}
// ---------- ทบทวนคดี: แผ่นอ่านอย่างเดียว ไม่ใช้เวลาและไม่เปลี่ยนสถานะเกม (SEASONS.md หัวข้อ "ทบทวนคดี") ----------
// เปิดจากปุ่มบนสุดของแท็บแฟ้มคดี หน้าแรก (การ์ดคดีที่ค้าง) และการ์ด "เรื่องที่ผ่านมา" ที่ขึ้นหลังกดเล่นต่อเมื่อห่างไปตั้งแต่ BACKH ชั่วโมง (S.lp)
// สี่ส่วน: เรื่องตั้งต้น (intro blurb first และฉากแรก ตามที่ผู้เล่นเห็นตอนเริ่ม) · คุณต้องไขอะไร (ช่องสรุปคดีเป็นคำถาม K.goal เวลาที่เหลือ) · สิ่งที่เกิดขึ้นแล้ว (S.diary ไลน์กลุ่มแต่ละคืน) · สิ่งที่คุณรู้ตอนนี้ (ความคืบหน้า ร่างสรุป คน)
const RCSM='เรื่องตั้งต้น เป้าหมาย และสิ่งที่เกิดขึ้นแต่ละวัน · ไม่ใช้เวลา';
const rcBtn=l=>`<button class="act" data-a="sheet" data-s="recap">${l}<small>${RCSM}</small></button>`;
const inPlay=()=>!!(S&&K&&!['intro','end'].includes(S.phase));
let back=false,AWAY=0,RCV=0;// การ์ดเรื่องที่ผ่านมา · ห่างจากการเล่นล่าสุดกี่ ms · เปิดแผ่นทบทวนไปแล้วในรอบเปิดหน้านี้
function djPush(e){const a=S.diary;if(a.filter(x=>x.d===e.d).length>=DJMAX){if(!e.c&&!e.n)return;const i=a.findIndex(x=>x.d===e.d&&!x.c&&!x.n);if(i<0)return;a.splice(i,1)}a.push(e)}
// เรียกจาก save(): การ์ดผลใหม่ (S.last ที่ยังไม่มี _dj) กลายเป็นหนึ่งบรรทัด หลักฐานที่ได้ตั้งแต่บรรทัดก่อน (DJC) ติดไปกับบรรทัดนั้น
function djHook(){const x=DJ,cs=DJC;DJ={};DJC=[];if(!S||!K||!Array.isArray(S.diary)||S.phase==='intro')return;const L=S.last,e0=(t,o)=>({d:S.day,t,...(CK()?{h:S.hr}:{}),...(o||{})});
  if(!L||L._dj){if(cs.length)djPush(e0(S.phase==='chat'?KW('diaChat','ไลน์กลุ่มคืนนี้'):'ได้หลักฐาน',{c:cs}));return}
  L._dj=1;if(x.x||!L.title||L.title==='หมดเวลา')return;
  // การ์ดคืนผ่านไป: ค่าเช่าและค่าไฟไม่จด จดเฉพาะเรื่องที่เกิดกลางดึก ภาพกล้อง ข้อความที่รู้ ผลที่ผัดไว้ และหลักฐาน
  if(L.roll){(L.xc||[]).forEach(y=>y.h&&djPush(e0(y.h)));if(L.cam)djPush(e0(camL().h));(L.dl||[]).forEach(y=>djPush(e0(y.by==='cam'?'กล้องหน้าหอเห็นจอโทรศัพท์':'ภาพหน้าจอจาก'+who(y.by).name)));(L.due||[]).forEach(y=>y.t&&djPush(e0(y.t)));if(cs.length)djPush(e0(L.title,{c:cs}));return}
  const o={};if(cs.length)o.c=cs;if(L.dk)o.n=1;if(L.pk)o.l=L.pk;if(L.era)o.e=L.era;if(L.nt)o.x=1;if(x.w)o.w=x.w;if(CK()&&L.hr)o.h=L.hr[0];djPush(e0(L.title,o))}
// คำถามของตอน: K.goal.q (อาร์เรย์แทนทั้งหมด หรือ {ช่อง:คำถาม} แทนรายช่อง) ไม่งั้นแปลงจากชื่อช่องของแบบฟอร์มสรุป (ชื่อช่องแสดงในแฟ้มอยู่แล้ว จึงไม่เผยอะไรเพิ่ม)
const GQ={doer:'ใครเป็นคนลงมือ',method:'ลงมือด้วยวิธีไหน',motive:'ทำไปเพราะอะไร',boss:'มีใครอยู่เบื้องหลังอีกหรือไม่ หรือไม่มีใคร'};
function goalQs(){const v=VL();if(v)return [v.q];const G=(K.goal||{}).q;if(Array.isArray(G))return G;if(!CO())return ['ใครต้องรับผิดชอบเรื่องนี้'];const L=CO().lbl||{};
  return SKs().map(k=>{if(G&&G[k])return G[k];if(!L[k]&&GQ[k])return GQ[k];const l=LB(k);
    return /ใคร|อะไร|อย่างไร|ไหน|ทำไม|เท่าไร/.test(l)?l:/เพราะ$/.test(l)?l+'อะไร':(k==='doer'||k==='boss'||/^คน/.test(l))?'ใครคือ'+l:l+'คืออะไร'})}
function timeLine(){if(CK()){const H=hmax(),left=Math.max(0,H-S.hr);return `${STP()===60?`ผ่านไป ${S.hr} จาก ${H} ชั่วโมง`:`${hm(S.hr)} · ผ่านไป ${DUR(S.hr,1)} จาก ${DUR(H,1)}`} · ${left?'เหลืออีก '+DUR(left,1):'ถึงเส้นตายแล้ว'}`}
  const left=K.days-S.day;return `วันที่ ${S.day} จาก ${K.days} · ${left>0?'เหลืออีก '+left+' วันหลังจากวันนี้':'วันนี้เป็นวันสุดท้าย'}`+(SLN()<3?' · วันนี้มี '+SLN()+' ช่วง':'')}
function accLine(){if(S.phase==='accuse'||canAccuse())return 'ยื่นสรุปคดีได้แล้วที่ท้ายแท็บแฟ้มคดี';return CK()?(CK().accuseWhy||''):'ยื่นสรุปคดีได้ตั้งแต่วันที่ '+AD()}
// เรื่องตั้งต้น: ข้อความเดิมของตอน ฉากแรก (K.firstNode) อ่านจากสถานะตั้งต้นใหม่ จึงเหมือนตอนที่ผู้เล่นเห็นครั้งแรก
function openingHtml(){const I=K.intro||[];let h=`<div class="card"><span class="stampmark">${K.season}</span><h2>${I[0]||K.title}</h2>${K.blurb?`<p>${K.blurb}</p>`:''}${I.slice(1).map(p=>`<p>${p}</p>`).join('')}</div>`;
  if(K.first)h+=`<div class="card"><h2>${K.first[0]}</h2>${K.first[1]?`<p>${K.first[1]}</p>`:''}</div>`;
  const n=K.firstNode&&NODE(K.firstNode)?tryv(()=>NODE(K.firstNode)(seeded(fresh())),null):null;
  if(n)h+=`<div class="card ${n.night?'dark':''}"><h2>${n.title}</h2>${n.text?`<p>${n.text}</p>`:''}${(n.lines||[]).filter(l=>l[0]!=='bg').map(l=>`<p>${l[0]==='sys'?'':`<b>${l[0]==='me'?'คุณ':P[l[0]]?P[l[0]].name:(n.caller||'ปลายสาย')}:</b> `}${l[1]}</p>`).join('')}</div>`;
  return h}
function djDay(d){if(!CK())return 'วันที่ '+d+(d===S.day?' · วันนี้':'');const B=BLK(),a=(d-1)*B,b=Math.min(d*B,hmax());return (STP()===60?`ชั่วโมงที่ ${a}–${b} · `:'')+`${clockStr(a)} ถึง ${clockStr(b)}`+(d===S.day?' · ตอนนี้':'')}
const ct=a=>a.filter(c=>C[c]).map(c=>'“'+C[c].t+'”').join(' ');
function djLine(e){return `<li>${e.e?`<i class="era">${e.e}</i>`:''}${CK()&&e.h!=null?`<time>${clockStr(e.h)}</time>`:''}<b>${e.t}</b>${e.l?` · คุณเลือก “${e.l}”`:''}${e.c&&e.c.some(c=>C[c])?`<span class="got">ได้ ${ct(e.c)}</span>`:''}</li>`}
// ไลน์กลุ่มของคืนนั้นหนึ่งบรรทัด: กี่ข้อความ ใครพิมพ์ เรื่องร้องเรียน ข้อความที่ถูกยกเลิก และแชตส่วนตัว
function chatLine(d){const l=(S.chatLog||[]).find(x=>x.d===d),pm=(S.pmLog||[]).filter(x=>x.d===d);if(!l&&!pm.length)return '';
  const ms=l?l.ms:[],nm=w=>who(w).name,ppl=ms.filter(m=>!['sys','me','del','read','bg'].includes(m[0])),ws=[...new Set(ppl.map(m=>nm(m[0])))],Q=TX('complaint');
  const bits=ms.length&&ms.every(m=>m[0]==='sys')?[ms[0][1]]:[ppl.length?ppl.length+' ข้อความ'+(ws.length?' จาก'+ws.slice(0,4).join(' ')+(ws.length>4?' และคนอื่น':''):''):'ไม่มีใครพิมพ์'];
  if(ms.some(m=>m[0]==='sys'&&m[1]===Q))bits.push('มีเรื่องร้องเรียนถึงคุณ');
  ms.filter(m=>m[0]==='del').forEach(m=>bits.push(nm(m[1])+'ยกเลิกข้อความ'));
  ms.filter(m=>m[0]==='sys'&&/^ข้อความส่วนตัวจาก/.test(m[1])).forEach(m=>bits.push(m[1]));pm.forEach(x=>bits.push('แชตส่วนตัวจาก'+nm(x.w)));
  return `<li class="line"><b>${(K.chat&&K.chat.group)||'ไลน์กลุ่มหอ'} ${CK()?dLbl(d,1):'คืนนั้น'}</b> · ${bits.join(' · ')}</li>`}
// สิ่งที่เกิดขึ้นแล้ว: วันที่ 1 ถึงวันนี้ เซฟเก่าที่ไม่มี diary: วันก่อน djFrom ใช้หลักฐานรายวันจาก S.dlog ฉากที่ผ่านมาจาก S.hist
function diaryHtml(){const D=S.diary||[],from=S.djFrom||1,L=S.dlog||[],seen=new Set(D.flatMap(e=>e.c||[]));let h='';
  for(let d=1;d<=S.day;d++){let li='';
    if(d<from){const x=L.find(y=>y.d===d),px=L.find(y=>y.d===d-1);if(x){const cs=S.clues.slice(px?px.n:0,x.n).filter(c=>!seen.has(c));cs.forEach(c=>seen.add(c));if(cs.length)li+=`<li><b>หลักฐานที่ได้วันนั้น</b><span class="got">${ct(cs)}</span></li>`}}
    if(d===from){const rest=S.clues.filter(c=>!seen.has(c));if(from>1){const hs=Object.keys(S.hist||{}).filter(k=>k.startsWith('t_')).map(k=>S.hist[k]).filter(t=>typeof t==='string');
        if(hs.length)li+=`<li><b>ฉากที่ผ่านมาก่อนเริ่มบันทึก</b><span class="got">${hs.join(' · ')}</span></li>`;li+=`<li class="note">บันทึกเริ่มนับจาก${d===S.day?'วันนี้':'วันนั้น'}</li>`}
      if(rest.length)li+=`<li><b>อยู่ในแฟ้มแล้วก่อนเริ่มบันทึก</b><span class="got">${ct(rest)}</span></li>`}
    const dd=D.filter(e=>e.d===d);li+=dd.filter(e=>!e.x).map(djLine).join('')+chatLine(d)+dd.filter(e=>e.x).map(djLine).join('');
    h+=`<div class="rcday"><h4>${djDay(d)}</h4><ul>${li||`<li class="note">${d===S.day?'ยังไม่มีอะไรในบันทึกของวันนี้':'ไม่มีบันทึก'}</li>`}</ul></div>`}
  return h+(S.chatLog.length?`<div class="btns"><button class="act" data-a="sheet" data-s="chatlog">อ่านไลน์กลุ่มย้อนหลัง<small>${S.chatLog.length} คืน${S.pmLog.length?' · แชตส่วนตัว '+S.pmLog.length:''} · ไม่ใช้เวลา</small></button></div>`:'')}
// สิ่งที่คุณรู้ตอนนี้: ตัวนับเดียวกับแฟ้ม ร่างสรุปที่ผู้เล่นเลือกเอง และคนที่คุยด้วยแล้วพร้อมหลักฐานที่ได้จากเขา (จาก diary · เซฟเก่าใช้หลักฐานที่ถือซึ่งเขาเล่าได้)
function knowHtml(){const D=S.diary||[],old=(S.djFrom||1)>1,bl=allLies().filter(l=>S.broke.includes(l.id)).length;
  let h=`<p class="rk">หลักฐานในแฟ้ม ${S.clues.length}/${TOTAL}${bl?' · หักล้างคำโกหกแล้ว '+bl+' ข้อ':''}${BD()&&S.brd.length?' · กระดานเทียบคำให้การ '+S.brd.length+'/'+BD().lies.length+' ช่อง':''}${CH()&&S.chain.length?' · โยงลำดับเหตุการณ์ '+S.chain.length+'/'+CH().acts.length+' ชิ้น':''}</p>`;
  if(SIDES().length)h+=`<div class="gapf pg">${pgRows()}</div>`;
  if(CO()){const sl=k=>`<b class="rcsl">${slotText(k,S.concl[k])||'ยังไม่เลือก'}</b>`;h+=`<p class="rk">ร่างสรุปของคุณ: ${CO().sent?CO().sent(sl):`${sl('doer')} ทำ ${sl('method')} เพราะ ${sl('motive')} คนอยู่เบื้องหลังคือ ${sl('boss')}`}</p>`}
  h+=`<p class="rk">ผู้ต้องสงสัยในแฟ้ม: ${sus().map(w=>P[w].name+(CH()?' ('+chTag(w).t+')':'')).join(' · ')}</p>`;
  const vis=Object.keys(P).filter(w=>!P[w].show||safe(()=>P[w].show(S)));
  const got=w=>{const a=new Set();D.forEach(e=>e.w===w&&(e.c||[]).forEach(c=>has(c)&&a.add(c)));if(old)(T[w]||[]).forEach(st=>[st.g,st.p].forEach(x=>x&&x[2]&&[].concat(x[2].clue||[]).forEach(c=>has(c)&&a.add(c))));return [...a]};
  const met=vis.filter(w=>D.some(e=>e.w===w)||(old&&(S.talk[w]||0)>0)),rest=vis.filter(w=>!met.includes(w));
  if(met.length)h+=`<h4 class="rch">คนที่คุยด้วยแล้ว</h4>`+met.map(w=>{const cs=got(w);return `<div class="rcp"><img src="${PIC(w)}" alt="" width="36" height="36"${IMGX}><div><b>${P[w].name} · ${P[w].room}</b><span>${P[w].role}</span>${cs.length?`<span class="got">ได้จากเขา ${ct(cs)}</span>`:''}</div></div>`}).join('');
  if(rest.length)h+=`<p class="rk"><span class="dimt">ยังไม่ได้คุยด้วย:</span> ${rest.map(w=>P[w].name).join(' · ')}</p>`;
  return h}
function recapBody(){if(!S||!K)return '';const G=K.goal||{};
  return `<div class="recap"><section data-rc="open"><h3>เรื่องตั้งต้น</h3>${openingHtml()}</section>
   <section data-rc="goal"><h3>คุณต้องไขอะไร</h3><div class="card rcgoal">${G.stake?`<p>${G.stake}</p>`:''}<p>เมื่อยื่นสรุปคดี คุณต้องตอบให้ได้ว่า</p><ol>${goalQs().map(q=>`<li>${q}</li>`).join('')}</ol><p class="delta">${timeLine()}</p><p class="delta">${accLine()}</p>${AW()?`<p class="delta">${AW()}</p>`:''}</div></section>
   ${K.belief&&BLF().length?`<section data-rc="belief"><h3>ที่เคยเชื่อ กับที่รู้ตอนนี้</h3>${BLF().map(blHtml).join('')}</section>`:''}
   <section data-rc="diary"><h3>สิ่งที่เกิดขึ้นแล้ว</h3>${diaryHtml()}</section>
   <section data-rc="know"><h3>สิ่งที่คุณรู้ตอนนี้</h3>${knowHtml()}</section>
   <div class="btns" style="margin-top:12px"><button class="act" data-a="close">ปิดแผ่นทบทวน<small>กลับไปหน้าเดิม · ไม่ใช้เวลา</small></button></div></div>`}
// เรื่องล่าสุดที่น่าจำ: ฉากเหตุการณ์หรือการกระทำที่ได้หลักฐาน
function djLast(){const D=S.diary||[],e=[...D].reverse().find(x=>x.n||x.c)||D[D.length-1];
  if(e)return (CK()&&e.h!=null?clockStr(e.h):'วันที่ '+e.d)+' · '+e.t+(e.c&&e.c.some(c=>C[c])?' · ได้ '+ct(e.c):'');
  const h=Object.keys(S.hist||{}).filter(k=>k.startsWith('t_')).pop();return h&&typeof S.hist[h]==='string'?S.hist[h]:(S.last&&S.last.title)||''}
// การ์ดเรื่องที่ผ่านมา: หลังกดเล่นต่อเมื่อห่างไปตั้งแต่ BACKH ชั่วโมง (เซฟที่ไม่มีเวลาเล่นล่าสุดถือว่าห่างไปนานแล้ว) ไม่ขึ้นถ้าเพิ่งเปิดแผ่นทบทวนจากหน้าเล่นต่อ
function renderBack(){document.body.classList.remove('phone');$('chip').textContent='เรื่องที่ผ่านมา';$('pips').innerHTML='';$('stats').innerHTML='';$('nav').style.display='none';
  const G=K.goal||{},ago=isFinite(AWAY)?(AWAY>=48*36e5?Math.floor(AWAY/864e5)+' วัน':Math.floor(AWAY/36e5)+' ชั่วโมง'):'',last=djLast();
  $('main').innerHTML=`<div class="card hook rcback"><span class="stampmark">${K.season}</span><h2>เรื่องที่ผ่านมา</h2><p><b>${K.title}</b> ${G.case||(K.intro||[])[0]||''}</p>${G.stake?`<p>${G.stake}</p>`:''}<p class="delta">${timeLine()}${ago?' · ห่างไป '+ago:''}</p>${last?`<p class="delta">ล่าสุด: ${last}</p>`:''}</div>
   <div class="btns"><button class="act primary big" data-a="backgo">เล่นต่อ<small>กลับไปตรงที่ค้างไว้</small></button>${rcBtn('ทบทวนคดีเต็ม')}</div>`;renderSheet();paint()}
// ---------- render ----------
// ป้ายยาวเกินช่องข้างหัวเรื่องลงมาอยู่บรรทัดของตัวเอง (นับเฉพาะตัวที่กินที่)
const STMP=t=>t?`<span class="stampmark${t.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g,'').length>13?' lg':''}">${t}</span>`:'';
function card(l,stamp,dark){if(!l)return'';return `<div class="card ${dark?'dark':''}">${STMP(stamp)}<h2>${l.title}</h2>${l.text?`<p>${l.text}</p>`:''}${docHtml(l.docs)}${l.delta?`<p class="delta">${l.delta}</p>`:''}</div>`+camCard(l)}
// ของจริงของหลักฐานที่เพิ่งได้ (docs.js)
const docHtml=a=>window.DOCS?(a||[]).filter(c=>C[c]&&C[c].doc).map(c=>window.DOCS.render(C[c].doc)).join(''):'';
function camCard(l){return (l&&l.ng?`<div class="card nudge"><span class="stampmark">ครึ่งทาง</span><h2>${l.ng.h}</h2><p>${l.ng.text}</p><p class="delta">${l.ng.delta}</p></div>`:'')+((l&&l.xc)||[]).map(x=>`<div class="card dark foe ${x.cls||''}"><h2>${x.h}</h2><p>${x.text}</p>${x.html||''}${x.delta?`<p class="delta">${x.delta}</p>`:''}</div>`).join('')+(l&&l.cam?`<div class="card dark cam"><h2>${camL().h}</h2><p>${l.cam.text}</p>${l.cam.delta?`<p class="delta">${l.cam.delta}</p>`:''}</div>`:'')+
  ((l&&l.dl)||[]).map(x=>`<div class="card dark cam"><h2>${x.by==='cam'?'กล้องหน้าหอเห็นจอโทรศัพท์':'ภาพหน้าจอจาก'+who(x.by).name}</h2><p>${x.text}</p>${x.delta?`<p class="delta">${x.delta}</p>`:''}</div>`).join('')}
// รูปตัวละครที่หายใจและกะพริบตา (ตำแหน่งตาใน alive.js) · mood = up/down ตามผลความไว้ใจที่ผู้เล่นเห็นบนการ์ดอยู่แล้ว ห้ามใช้ใบ้ว่าใครโกหก
const pc96=v=>(v/.96).toFixed(2)+'%',beatOf=w=>[...w].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)>>>0;
// ตัวละครที่มีแถบท่า img/<คีย์>_a.png (window.UFA): 0 ปกติ 1 หายใจเข้า 2 หรี่ตา 3 หลับตา 4 เหลือบ 5 เหลือบกับหายใจ 6 7 ปากขยับ · จังหวะเหมือนกันทุกคน ไม่ใช้ใบ้
const FA=w=>(window.UFA||[]).includes(IK(w));if(window.UFA&&UFA.length){const e=document.createElement('style');e.textContent=UFA.map(w=>`img[src="img/${w}.png"]`).concat('img[src^="data:"]').join(',')+'{image-rendering:auto!important}';document.head.appendChild(e)}
let TK=null,TK0=0;const talkT=l=>{if(l!==TK){TK=l;TK0=Date.now()}return Math.min(9,(Date.now()-TK0)/1000)};
// K.faces = คนที่มีรูปแต่คุยด้วยไม่ได้ (อยู่ในฉากอย่างเดียว) {คีย์:{name}}
const faceName=w=>(P[w]||(K.faces||{})[w]||{name:''}).name;
function face(w,size,mood,say){if(FA(w)){const h=beatOf(w);return `<span class="face fa ${mood||''}" style="width:${size}px;height:${size}px"><span class="fin"><img src="${PIC(w)}" alt="${faceName(w)}" width="${size}" height="${size}" onerror="this.parentNode.style.visibility='hidden'"><i class="stp" style="background-image:url(${PIC(w,'_a')});--bl:${(6.4+h%27/10).toFixed(1)}s;--bd:-${(Date.now()/1000%60+h%50/10).toFixed(1)}s;--sd:${say==null?'-9':'-'+say.toFixed(2)}s"></i></span></span>`}
 const E=window.ALIVE&&ALIVE.eyes(IK(w)),h=beatOf(w),lid=i=>`<i style="left:${pc96(E[i])};top:${pc96(E[i+1])};width:${pc96(E[0])};height:${pc96(E[1])};background:#${E[i+2]}"></i>`;
  return `<span class="face ${mood||''}" style="width:${size}px;height:${size}px;--bl:${(3.6+h%27/10).toFixed(1)}s;--bd:-${(Date.now()/1000%60+h%50/10).toFixed(1)}s"><span class="fin"><img src="${PIC(w)}" alt="${faceName(w)}" width="${size}" height="${size}" onerror="this.parentNode.style.visibility='hidden'">${E?`<span class="lids">${lid(2)}${lid(5)}</span>`:''}</span></span>`}
// การ์ดผลหลังคุย: หน้าคนที่เพิ่งคุยด้วยอยู่ข้างข้อความ
const talkCard=l=>l&&l.w&&P[l.w]?`<div class="talk res">${face(l.w,72,l.md>0?'up':l.md<0?'down':'',talkT(l))}<div style="flex:1;min-width:0">${card(l)}</div></div>`:card(l);
// ผลของสิ่งที่เพิ่งทำต้องขึ้นในแท็บที่กดทำ ไม่ใช่เฉพาะแท็บหอพัก
const lastIn=t=>S.phase==='play'&&S.last&&S.last.tab===t?talkCard(S.last):'';
// ตัวเลขที่เพิ่งเปลี่ยนบนแถบค่าลอยขึ้นให้เห็น (ใช้ attribute ไม่เพิ่มข้อความในหน้า)
let ST0=null;function statFx(on){const v=on&&S&&K?{id:K.id,n:[S.money,S.trust,S.cond,S.heat]}:null,el=document.querySelectorAll('#stats .stat');
  if(v&&ST0&&ST0.id===v.id&&el.length===4)v.n.forEach((x,i)=>{const d=x-ST0.n[i];if(!d)return;el[i].dataset.d=(d>0?'+':'−')+Math.abs(d).toLocaleString();el[i].classList.add((i===3?d<0:d>0)?'gup':'gdn')});ST0=v}
// การ์ดเลื่อนเข้าเฉพาะตอนเนื้อหาเปลี่ยนจริง ไม่ใช่ทุกครั้งที่วาดหน้าใหม่
let VK='',VT=0;function viewFx(k){const m=$('main'),same=k===VK,first=!VK;VK=k;clearTimeout(VT);m.classList.remove('enter');if(same||first||S.phase==='chat')return;void m.offsetWidth;m.classList.add('enter');VT=setTimeout(()=>m.classList.remove('enter'),420)}
function isNight(){if(K&&K.allDay)return false;if((S.phase==='node'||S.phase==='mg')&&S.node){const n=NODE(S.node)(S);if(n.night)return true;if(S.after==='play')return false}
  return ['intro','dusk','chat','sleep','accuse','end'].includes(S.phase)||S.slot===2}
function concl(){const vl=VL();if(vl)return `<h3>${KW('concH','สรุปคดี')}</h3><p class="empty">${vl.c}</p>`;const c=S.concl,sl=k=>{const t=slotText(k,c[k]);return `<button class="slotb ${t?'':'blank'}" data-a="slot" data-k="${k}">${t||LB(k)}</button>`};
  const sw=submitWhy(),rw=reviewWhy();
  return `<h3>${KW('concH','สรุปคดี')}</h3><div class="card concl"><p class="sent">${CO().sent?CO().sent(sl):`${sl('doer')} ทำ ${sl('method')} เพราะ ${sl('motive')} คนอยู่เบื้องหลังคือ ${sl('boss')}`}</p>
   <p class="delta">${KW('concFrom','คำในช่องวิธีและแรงจูงใจมาจากหลักฐานที่คุณมี ยิ่งเก็บมาก ยิ่งมีคำให้เลือก')}</p></div>
   <p class="empty">${K.accuseHint} ${KW('concBad','ถ้าคนที่คุณชี้ถูก แต่ช่องอื่นผิด ช่องที่ผิดแต่ละช่องทำให้ความไว้ใจ −8 ก่อนเผชิญหน้า เพราะไม่มีใครยืนข้างเรื่องเล่าที่มีรู')}</p>
   ${sw!=='-'&&canAccuse()?askWarn()+pgWarn():''}<div class="btns">${S.phase==='accuse'?'':`<button class="act" data-a="review" ${rw?'disabled':''}>${TX('reviewBtn')}<small>${rw&&rw!=='-'?rw:tu(1)+' · บอกแค่ว่าถูกกี่ช่อง'}</small></button>`}
   <button class="act danger" data-a="submit" ${sw?'disabled':''}>${KW('submitL','ยื่นสรุปคดี')}${sw&&sw!=='-'?`<small style="color:#fff">${sw}</small>`:''}</button></div>`}
function renderSheet(){const el=$('sheet');if(!sheet){el.innerHTML='';el.className='';return}let h='',body='';
  if(sheet.kind==='slot'){const k=sheet.k,o=optsOf(k),hid=k==='method'||k==='motive'?(CO()[k]||[]).filter(x=>!anyOf(x.from)).length:0;
    h=LB(k);body=o.map(x=>`<button class="act ${S.concl[k]===x.v?'on':''}" data-a="opt" data-v="${x.v}">${x.t}</button>`).join('')+(hid?`<p class="empty">อีก ${hid} คำยังไม่มีหลักฐานในแฟ้มพูดถึง</p>`:'')}
  else if(sheet.kind==='lie'){h='ยื่นหลักฐานแย้ง';const L=modal&&modal.st.lie;
    body=`<p class="empty">${L&&L.t?'คำพูดที่จะหักล้าง: '+L.t+' ':''}เลือกหลักฐานที่ขัดกับคำพูดนี้ ถ้าไม่ตรง เขาจะสบายใจขึ้น</p>`+S.clues.map(c=>`<button class="act" data-a="lieopt" data-c="${c}">${C[c].t}<small>${KN[C[c].k]}</small></button>`).join('')}
  else if(sheet.kind==='snoop'){const why=snoopRisk();h='ใช้กุญแจสำรองค้นห้อง';
    body=`<p class="risk ${why?'bad':''}">${why?'ตอนนี้จะถูกจับได้: '+why+' · ไม่ได้อะไร · ความไว้ใจ −12 · ถูกจับตา +6':'ตอนนี้ไม่มีใครเห็น · ความไว้ใจ −3 เพราะคุณรู้ว่าทำอะไรลงไป · ช่วงค่ำหรือถูกจับตาตั้งแต่ 30 จะถูกจับได้'}${K.snoopNote?' · '+K.snoopNote:''}</p>`+
      snoopWho().map(w=>{const x=snoopNext(w);return `<button class="act" data-a="snoop" data-w="${w}" ${x?'':'disabled'}>${P[w].name} · ${P[w].room}<small>${x?tu(1):'ไม่มีอะไรให้ค้นแล้ว'}</small></button>`}).join('')}
  else if(sheet.kind==='threat'){h=TX('threatTitle');
    body=`<p class="risk bad">ความไว้ใจทั้งตึก −10 · คนที่ถูกขู่จะไม่ยอมคุยดีๆ กับคุณอีก เหลือแต่กดดัน · ${tu(1)}</p>`+
      Object.keys(P).filter(w=>threatWhy(w)!==null).map(w=>{const why=threatWhy(w);return `<button class="act" data-a="threat" data-w="${w}" ${why?'disabled':''}>${P[w].name} · ${P[w].room}<small>${why||(S.pw.threat[w]?'เคยขู่แล้ว':'บังคับให้เล่าเรื่องที่ยังเก็บไว้')}</small></button>`}).join('')}
  else if(sheet.kind==='cam'){h=camL().l;
    body=`<p class="risk">ครั้งเดียว · −${CAMCOST.toLocaleString()} บาท · ${tu(2)} · ${camL().d}</p><button class="act primary" data-a="camok">${K.camL?camL().l:'ติดกล้อง'}</button>`}
  else if(sheet.kind==='chatlog'||sheet.kind==='oldlog'){const old=sheet.kind==='oldlog',KK=old?CASES[sheet.id]:K,L=old?LS.get(KK.save+'_lastchat',{}):{log:S.chatLog,pm:S.pmLog};BK=old?KK:null;
    h=(old?'รอบล่าสุด · ':'อ่านย้อนหลัง · ')+(KK.chat.group||'ไลน์กลุ่มหอ');
    body=(L.log||[]).slice().reverse().map(l=>`<div class="chat log"><div class="chathead"><b>${dLbl(l.d,1,KK)}</b></div><div class="msgs">${l.ms.map(m=>bubble(m)).join('')}</div></div>`).join('')+
     ((L.pm||[]).length?`<h3>แชตส่วนตัว (${L.pm.length})</h3>`+L.pm.slice().reverse().map(l=>`<div class="chat log pm">${pmHead(l.w).replace('แชตส่วนตัว',dLbl(l.d,1,KK))}<div class="msgs">${l.ms.map(m=>bubble(m)).join('')}</div></div>`).join(''):'');BK=null}
  else if(sheet.kind==='delclue'){h='ยื่นหลักฐานให้ดู';const x=modal&&modal.del&&delOf(modal.del);
    body=`<p class="empty">เลือกหลักฐานที่ทำให้${x?P[x.w].name:''}ต้องยอมบอกว่าพิมพ์อะไร ถ้าไม่เกี่ยว เขาจะไม่พูดเรื่องนี้อีก</p>`+S.clues.map(c=>`<button class="act" data-a="delopt" data-c="${c}">${C[c].t}<small>${KN[C[c].k]}</small></button>`).join('')}
  else if(sheet.kind==='map'&&MP()){h=MP().title;body=mapSheet()}
  else if(sheet.kind==='board'&&BD()){h=BD().title||'กระดานเทียบคำให้การ';body=boardSheet()}
  else if(sheet.kind==='chain'&&CH()){h=CH().title;body=chainSheet()}
  else if(K.sheets&&K.sheets[sheet.kind]){const X=K.sheets[sheet.kind];h=typeof X.title==='function'?X.title(S,sheet):X.title;body=X.body(S,sheet,{play:S.phase==='play',fxLbl,tu})}
  else if(sheet.kind==='ask'&&AK()){h=KW('askH','สามคำถามของคืนนี้');body=askBody()}
  else if(sheet.kind==='recap'&&S&&K){h='ทบทวนคดี · '+K.season;body=recapBody()}
  else if(sheet.kind==='port')body=portBody(),h='ย้ายเครื่อง / สำรองเซฟ';
  else if(sheet.kind==='fb'&&window.FB){h=FB.title;body=FB.body(sheet)}// ข้อความถึงทีมงาน (feedback.js)
  else if(sheet.kind==='grp'&&GR()){h=GRP.title;body=GRP.body(sheet)}// กลุ่มคนเล่น (group.js)
  else if(sheet.kind==="lb"&&window.RANK){h=RANK.title;body=RANK.body(sheet)}// ทำเนียบนักสืบ (leaderboard.js)
  else if(sheet.kind==='donate'){h='เลี้ยงกาแฟทีมงาน';const D=window.DONATE||{};body=`<div class="donate" data-w="${sheet.w||''}"><img src="${D.qr}" alt="คิวอาร์โค้ดพร้อมเพย์สำหรับเลี้ยงกาแฟทีมงาน"><p>${D.note||'ขอบคุณที่เล่นมาถึงตรงนี้ ทุกแก้วช่วยให้มีคดีต่อไป'}</p><p class="empty">สแกนจากอีกเครื่อง หรือบันทึกรูปแล้วเปิดในแอปธนาคาร เลือกสแกนจากรูปภาพ</p><a class="act" href="${D.qr}" download="chanraem-coffee-qr.png">บันทึกรูปคิวอาร์</a></div>`}
  if(CK())body=body.replace(/ไม่ใช้ช่วงเวลา/g,'ไม่ใช้เวลา');
  el.className='on';el.innerHTML=`<div class="sheetbg" data-a="close"></div><div class="sheetbox" role="dialog" aria-label="${h}"><div class="sheethead"><h3>${h}</h3><button class="x" data-a="close">ปิด</button></div><div class="btns">${body}</div></div>`}
// ไลน์กลุ่มต้องจบในจอเดียว: กรอบข้อความสูงเท่าที่เหลือหลังปุ่มตอบ แล้วเลื่อนไปข้อความล่าสุด
function fitChat(){const ms=document.querySelector('#main .chat:not(.call) .msgs');if(!ms)return;ms.style.maxHeight='none';const other=document.documentElement.scrollHeight-ms.offsetHeight;
  ms.style.maxHeight=Math.max(130,innerHeight-other-6)+'px';ms.scrollTop=ms.scrollHeight}
addEventListener('resize',()=>{if(S&&S.phase==='chat')fitChat()});
// แถบนับถอยหลัง: ชั่วโมงที่ผ่านไปบนเส้นเวลา หมุดคือเวลาสายที่นัดไว้ และความล้า
function hud(){const H=hmax(),c=nextCall(),t=tired(),pc=x=>Math.min(100,x*100/H).toFixed(1);
  const ticks=(CK().calls||[]).filter(x=>x.at<H&&(S.calls[x.id]||callOn(x))).map(x=>`<i class="${S.calls[x.id]?(S.calls[x.id].miss?'miss':'done'):''}" style="left:${pc(x.at)}%"></i>`).join('');
  return `<div class="hud"><div class="hudtop"><b>${clockStr(S.hr)}</b><span>${c?(c.what||'สาย')+(STP()===60?'ถัดไป ชม.ที่ '+c.at:' '+hm(c.at))+' (อีก '+UT(c.at-S.hr)+')':'ไม่มีสายนัดแล้ว'}</span>${CK().tire===0?'':`<span class="${t?'tired':''}">ตื่นมา ${UT(S.awake||0)}${t===2?' · หมดแรง':t?' · อ่อนล้า':''}</span>`}</div><div class="hudbar"><em style="width:${pc(S.hr)}%"></em>${ticks}</div></div>`}
// ปุ่มที่กินชั่วโมง: ต่อท้ายป้ายเดิมด้วยเวลา (ตอนที่ไม่ใช้นาฬิกาชั่วโมงไม่เปลี่ยนอะไร)
const hx=(h,off)=>CK()?' · '+hLbl(h,off):'';
function acts(){const A=(K.acts||[]).filter(a=>!a.when||safe(()=>a.when(S)));if(!A.length)return '';
  return `<h3>${K.actsTitle||'ทางเลือกของคดี'}</h3><div class="btns">`+A.map(a=>{const w=actWhy(a);const l=typeof a.l==='function'?a.l(S):a.l;return `<button class="act ${a.free?'memo':''}" data-a="act" data-id="${a.id}" ${w?'disabled':''}>${l}<small>${w&&w!=='-'?w:[a.s?subS(typeof a.s==='function'?a.s(S):a.s):'',a.free||(a.node&&!a.slot&&!CK())?'ไม่ใช้ช่วงเวลา':CK()?hLbl(a.h||1,a.off):'ใช้หนึ่งช่วง'].filter(Boolean).join(' · ')}</small></button>`}).join('')+`</div>`}
function callHtml(n){const L=n.lines||[],ln=l=>l[0]==='bg'?`<div class="msg sys bg">${l[1]}</div>`:l[0]==='me'?`<div class="msg me"><p>${l[1]}</p></div>`:l[0]==='sys'?`<div class="msg sys">${l[1]}</div>`:
   `<div class="msg">${P[l[0]]?`<img src="${PIC(l[0])}" alt="" width="32" height="32"${IMGX}>`:`<i class="ini">${(n.ini||'?')}</i>`}<div><b>${P[l[0]]?P[l[0]].name:(n.caller||'ไม่แสดงหมายเลข')}</b><p>${l[1]}</p></div></div>`;
  return `<div class="chat call"><div class="chathead callhead"><i class="ring"></i><div><b>${n.caller||'ไม่แสดงหมายเลข'}</b><span>${n.stamp||''}${n.call===2?' · ข้อความเสียงที่ไม่ได้รับ':/โทรออก/.test(n.stamp||'')?'':' · สายเรียกเข้า'}</span></div></div><div class="msgs"><h2>${n.title}</h2>${n.text?`<p class="calltext">${n.text}</p>`:''}${L.map(ln).join('')}</div></div>`}
function render(){render1();if(S&&K&&!EP)guide()}
function render1(){if(EP)return renderLoad();if(window.SF&&SF.on){head('แฟ้มลับ');SF.render();return renderSheet()}if(!S)return;if(S.last&&S.last.tab===undefined)S.last.tab=S.tab;head();if(back&&!book&&!menu)return renderBack();document.body.classList.toggle('phone',S.phase==='chat'&&!!S.chat&&!book&&!menu);
  // ฉากที่มี skin/hud/chip/pips (ตอนที่ 8 ฉากในอดีต): ใส่คลาส skin-<ชื่อ> ที่ body แทนแถบค่าด้วย hud ป้ายมุมภาพด้วย chip และจุดช่วงเวลาด้วย pips [ใช้แล้ว, ทั้งหมด]
  const PN=(S.phase==='node'||S.phase==='mg')&&S.node&&NODE(S.node)&&!book&&!menu?(()=>{try{return NODE(S.node)(S)}catch(e){return null}})():null,SKN=PN&&PN.skin?'skin-'+PN.skin:'';
  [...document.body.classList].forEach(c=>{if(c.startsWith('skin-')&&c!==SKN)document.body.classList.remove(c)});if(SKN)document.body.classList.add(SKN);
  if(book)return renderBook();
  if(menu)return renderMenu();
  const inGame=!['intro','end'].includes(S.phase),ng=isNight();
  if(CK()){$('chip').textContent=S.phase==='intro'?CK().pre||'ก่อนสายแรก':S.phase==='end'?'ปิดคดี':clockStr(S.hr);const left=Math.max(0,hmax()-S.hr);
    $('pips').innerHTML=inGame?`<span class="cd ${left<=(CK().hot||12)?'hot':''}">เหลือ ${UT(left)}</span>`:''}
  else{$('chip').textContent=S.phase==='intro'?'คืนก่อนวันแรก':S.phase==='end'?'ปิดคดี':`วันที่ ${S.day}/${K.days} · ${S.phase==='node'&&S.after==='play'?'เช้า':['dusk','chat','sleep','accuse'].includes(S.phase)||(S.phase==='node'&&ng)?'ดึก':SLOTS[Math.min(S.slot,2)]}`;
  $('pips').innerHTML=inGame?Array.from({length:SLN()},(_,i)=>i).map(i=>`<i class="${i<S.slot?'used':''}"></i>`).join(''):''}
  if(PN&&PN.chip)$('chip').textContent=PN.chip;if(PN&&PN.pips)$('pips').innerHTML=Array.from({length:PN.pips[1]},(_,i)=>`<i class="${i<PN.pips[0]?'used':''}"></i>`).join('');
  $('stats').innerHTML=S.phase==='intro'?'':PN&&PN.hud!=null?PN.hud:(CK()&&inGame?hud():'')+(K.hudx&&inGame?K.hudx(S):'')+`<div class="stat"><span>${TX('money')}</span><b>${S.money.toLocaleString()}</b></div>
   <div class="stat"><span>ความไว้ใจ</span><b>${S.trust}</b><div class="bar ${S.trust<25?'low':''}"><i style="width:${S.trust}%"></i></div></div>
   <div class="stat"><span>${SN('cond')}</span><b>${S.cond}</b><div class="bar ${S.cond<40?'low':''}"><i style="width:${S.cond}%"></i></div></div>
   <div class="stat"><span>${SN('heat')}</span><b>${S.heat}</b><div class="bar heat ${S.heat>=50?'hot':''}"><i style="width:${S.heat}%"></i></div></div>`+(inGame&&S.phase!=='chat'?pgMini():'');
  statFx(inGame&&!(PN&&PN.hud!=null)&&!(PN&&PN.skin));
  const tabs=(S.phase==='play'||S.phase==='accuse')&&!modal;
  $('nav').style.display=tabs?'':'none';
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===S.tab));
  if(S.tab==='file'&&tabs)S.seen=S.clues.length;
  {const tb=$('nav').querySelector('[data-tab=dorm]').firstChild;if(tb.data!==TX('tabDorm'))tb.data=TX('tabDorm')}
  $('nbadge').innerHTML=S.clues.length>S.seen?`<span class="badge">${S.clues.length-S.seen}</span>`:'';
  if(S.phase==='mg'){if(S.mga&&mgHook(S.mga.id)&&window.MG){mgMount();renderSheet();paint();SFX.ambient({night:ng,heat:S.heat,open:false,on:true,tense:true,scene:S.scene,mg:1});return}S.phase=S.node&&NODE(S.node)?'node':'play';S.mga=null}
  const play=S.phase==='play';let m='';
  if(S.phase==='intro')m=introHtml();
  else if(S.phase==='node'){const n=NODE(S.node)(S);
    m=(S.after==='play'&&S.last&&(S.last.roll||S.last.title==='คืนผ่านไป')?`<p class="delta" style="color:var(--dim);margin:0 0 8px">${S.last.delta}</p>`+camCard(S.last):'')+(S.last&&S.last.chain?card(S.last,'',n.night):'')+
     (n.call?callHtml(n):n.who?`<div class="talk">${face(n.who,96,'',talkT(K.id+S.node+S.day))}<div class="card ${n.night?'dark':''}" style="flex:1;margin:0"><span class="stampmark">${n.stamp||''}</span><h2>${n.title}</h2><p>${n.text}</p></div></div>`:card({title:n.title,text:n.text},n.stamp,n.night))+
     (n.html?n.html:'')+(n.call?`<h3>${n.ask||'คุณจะพูดอย่างไร (สายยังไม่วาง)'}</h3>`:'')+`<div class="btns">${n.choices.map((c,i)=>{const off=c.off&&c.off(S);return `<button class="act" data-a="pick" data-i="${i}" ${off?'disabled':''}>${c.l}${n.mute?'':`<small class="fx">${choiceLbl(n,c)}</small>`}</button>`}).join('')}</div>`}
  // K.duskPanel(S) ส่วนเสริมก่อนปุ่มปิดวัน (ตอนที่ 9: ทายเหตุคืนนี้ได้จนกดปิดไฟ)
  else if(S.phase==='dusk')m=talkCard(S.last)+(K.duskPanel?K.duskPanel(S):'')+`<div class="btns"><button class="act primary" data-a="dusk">${CK()?CK().duskLabel||'เปิดไลน์กลุ่มหอ':K.duskLabel||'ปิดไฟออฟฟิศ กลับห้อง'}</button></div>`;
  else if(S.phase==='chat'&&S.chat)m=renderChat();
  else if(S.phase==='sleep')m=card(S.last,'',1)+`<div class="btns"><button class="act primary" data-a="sleep">รอให้เช้า</button></div>`;
  else if(S.phase==='end'){const e=S.end,E=K.ENDS[e.id],found=ends();
    const txt=e.id==='goat'?K.GOAT[e.who]+K.goatTail:E[1],good=K.good.includes(e.id),nx=ORDER[ORDER.indexOf(K.id)+1],nxt=nx&&seasonOf(CASES[nx])===seasonOf(K)?nx:undefined,s2=!!s2Lead();
    const epi=(K.epi?K.epi(S,e):'')+ruleLine()+arcLines(),V=verdict(e),tn=tellNight(e);
    m=`<div class="card"><span class="stampmark">ปิดแฟ้ม</span><p class="delta">ตอนจบของคุณ</p><p class="endtitle">${E[0]}</p><div class="verdict ${V[0]}"><b>${KW('verdictL','ผลการชี้ตัว')}: ${V[1]}</b><span>${V[2]}</span>${V[3]?`<span class="gap">${V[3]}</span>`:''}${slotRows(e)}</div><p>${txt}${epi}</p>
     <p class="delta">${TX('gradeL')}: ${grade()} · หลักฐาน ${S.clues.length}/${TOTAL} · ตอนจบที่เจอแล้ว ${found.length}/${Object.keys(K.ENDS).length}</p></div>
     ${tn?`<p class="tellhint">ลองย้อนอ่านไลน์กลุ่ม${CK()?'รอบ '+dLbl(tn,1):'คืนวันที่ '+tn} ตอนนั้นมีคนพิมพ์ไม่เหมือนเดิมแล้ว</p>`:''}
     ${good&&K.teaser?`<div class="card dark"><h2>ยังไม่จบ</h2><p>${K.teaser}</p></div>`:''}
     ${rwCard()}
     ${nextCard(nxt,good)}${s2Card()}
     ${GR()&&good&&!(!nxt&&K.closing)?GRP.endCard('top'):''}
     ${window.SF&&seasonOf(K)===1?SF.endCard(K.id):''}
     ${good?'':`<p class="empty">${K.hintEnd}</p><div class="btns" style="margin-bottom:12px"><button class="act ${nxt||s2?'':'primary'}" data-a="restart">เล่นตอนนี้อีกรอบ<small>${TX('againFrom')} ตอนจบที่เจอแล้วยังอยู่ในสมุดคดี</small></button></div>`}
     <div class="btns"><button class="act" data-a="share">ภาพสรุปไปแชร์<small>ภาพไม่มีชื่อคนร้าย</small></button><button class="act" data-a="copy">คัดลอกผลไปแชร์<small>ข้อความสั้นไว้วางในแชต</small></button></div>
     ${DON()&&!(!nxt&&K.closing)?`<p class="lead">${donLine(good,!nxt)}</p><div class="btns">${donBtn('end')}</div>`:''}${window.FB?FB.endCard():''}${window.RANK?RANK.endCard():''}${GR()&&!good&&!(!nxt&&K.closing)?GRP.endCard('low'):''}
     <div class="btns" style="margin-top:12px"><button class="act" data-a="book">สมุดคดี<small>ตอนจบและความสำเร็จ</small></button>${S.chatLog.length?`<button class="act" data-a="sheet" data-s="chatlog">อ่านไลน์กลุ่มย้อนหลัง<small>${S.chatLog.length} คืน${S.pmLog.length?' · แชตส่วนตัว '+S.pmLog.length:''}</small></button>`:''}${good?`<button class="act ${nxt||s2?'':'primary'}" data-a="restart">เล่นตอนนี้อีกรอบ<small>${TX('againFrom')}</small></button>`:''}<button class="act" data-a="menu">เลือกตอนอื่น<small>ดูทุกตอน</small></button></div><div class="toast" id="toast"></div>`}
  else if(modal&&modal.del){const x=delOf(modal.del),w=x.w,lo=S.trust<x.trust;
    m=`<div class="talk">${face(w,96)}<div class="card" style="flex:1;margin:0"><span class="stampmark">ข้อความที่ลบ</span><h2>${P[w].name}</h2><p>คุณถามว่า “เมื่อคืนพิมพ์อะไรในกลุ่มแล้วลบ” ${x.q}</p></div></div>
    <h3>คุณจะถามต่ออย่างไร (ไม่ใช้ช่วงเวลา)</h3><div class="btns"><button class="act" data-a="deltalk" ${lo?'disabled':''}>ถามตรงๆ ว่าพิมพ์อะไร<small class="fx">${lo?'ต้องไว้ใจ '+x.trust+' ขึ้นไป · ตอนนี้ '+S.trust:delLbl(x)}</small></button>${(x.clue||[]).length?`<button class="act" data-a="sheet" data-s="delclue" ${S.clues.length?'':'disabled'}>ยื่นหลักฐานให้ดู<small class="fx">${S.clues.length?'ถูกชิ้น: '+delLbl(x)+' · ผิดชิ้น: ไว้ใจ '+sgn(DELBAD)+' และเขาไม่พูดเรื่องนี้อีก':'ยังไม่มีหลักฐาน'}</small></button>`:''}<button class="act" data-a="back">ไว้ก่อน<small class="fx">ไม่ใช้ช่วงเวลา · ถามได้ถึงสิ้นวันนี้</small></button></div>`}
  else if(modal&&modal.arc){const w=modal.arc,x=arcBeat(w);
    m=x?`<div class="talk">${face(w,96)}<div class="card" style="flex:1;margin:0"><span class="stampmark">เรื่องส่วนตัว</span><h2>${P[w].name}</h2><p>${txt(x.bt.say)}</p></div></div>
    <h3>คุณจะพูดอย่างไร (ไม่ใช้ช่วงเวลา)</h3><div class="btns">${x.bt.opts.map((o,i)=>`<button class="act" data-a="arcopt" data-i="${i}">${o.l}<small class="fx">${arcOptLbl(o)}</small></button>`).join('')}<button class="act" data-a="back">ยังไม่ใช่ตอนนี้<small class="fx">ไม่ใช้ช่วงเวลา</small></button></div>`:''}
  else if(modal){const {who,st}=modal,tl=CK()?hLbl(tH(who),P[who].off)+' · ':'',thr=S.pw.threat[who],dg=st.g&&st.g[2]&&st.g[2].clue&&gated(who)&&S.trust<GATE,hp=thr&&!st.p&&st.g;
    m=`<div class="talk">${face(who,96,'',talkT(st))}<div class="card" style="flex:1;margin:0"><h2>${P[who].name}</h2><p>${st.say}</p></div></div>
    <h3>คุณจะพูดอย่างไร (${CK()?hLbl(tH(who),P[who].off):'ใช้หนึ่งช่วงเวลา'})</h3><div class="btns">${st.g?`<button class="act" data-a="ans" data-k="g" ${thr?'disabled':''}>${st.g[0]}<small class="fx">${thr?'ไม่ยอมคุยดีๆ กับคุณแล้ว':dg?'ต้องไว้ใจ '+GATE+' ขึ้นไป · ตอนนี้ '+S.trust:tl+talkLbl('ถามดี',gfx(st.g[2]))}</small></button>`:''}${st.p?`<button class="act" data-a="ans" data-k="p">${st.p[0]}<small class="fx">${tl+talkLbl('กดดัน',pfx(st.p[2]))}</small></button>`:''}${hp?`<button class="act" data-a="ans" data-k="h">${harsh(st)[0]}<small class="fx">${tl+talkLbl('กดดัน',pfx(harsh(st)[2]))}</small></button>`:''}${lieOpen()?`<button class="act" data-a="lie" ${S.clues.length?'':'disabled'}>ยื่นหลักฐานแย้ง<small class="fx">${S.clues.length?tl+'ผิดชิ้น: '+(fxLbl(st.lie.bad[1])?'เสียความไว้ใจ ('+fxLbl(st.lie.bad[1])+')':'เขาสบายใจขึ้น'):'ยังไม่มีหลักฐาน'}</small></button>`:''}${memoOn(st)?`<button class="act memo" data-a="ans" data-k="m">${st.memo.label}<small class="fx">${tl+talkLbl('ลางสังหรณ์',gfx(st.memo.r[1]))}</small></button>`:''}<button class="act" data-a="back">ยังไม่คุยตอนนี้<small class="fx">ไม่ใช้ช่วงเวลา</small></button></div>`}
  else if(S.tab==='dorm'){const aw=AW(),pw=!aw&&(K.snoop||K.cam),cw=camWhy();
    m=talkCard(S.last)+guideCard()+(K.panel?K.panel(S):'')+(mapOn()&&!aw?`<div class="btns"><button class="act primary" data-a="map">${MP().title}<small>ดูที่ที่เป็นไปได้ · ไม่ใช้เวลาจนกว่าจะเลือกไป</small></button></div>`:'')+(aw?`<h3>ตรวจสถานที่</h3><p class="empty">${aw}</p><div class="btns">`:`<h3>ตรวจสถานที่ (${CK()?'เวลาบนปุ่ม':'ใช้หนึ่งช่วงเวลา'})</h3><div class="btns">`)+(aw?[]:PLACES).filter(p=>!p.show||p.show(S)).map(p=>{const n=S.place[p.id]||0,st=stepOf(p),done=!st,gone=st&&st.gone&&st.gone(S),lock=!anyOf(p.need)||(st&&!anyOf(st.need));
      const wn=!done&&!gone&&p.warn?p.warn(S):'',pf=!done&&!gone&&!lock&&p.fx?fxLbl(p.fx(S)||{}):'',qw=p.quiet&&!done&&!gone&&!lock?qWhyP(p):'-';
      return `<button class="act" data-a="ins" data-id="${p.id}" ${done||gone||lock||!play||aw?'disabled':''}>${p.name}<small>${aw&&!done?aw:done?'ตรวจครบแล้ว':gone?gone:[!anyOf(p.need)?p.hint:lock?st.hint:(n?'ดูให้ละเอียดขึ้น':'')+(CK()?(n?' · ':'')+hLbl(pH(p),p.off):''),pf,wn].filter(Boolean).join(' · ')}</small></button>`+(qw!=='-'&&!aw?`<button class="act memo" data-a="insq" data-id="${p.id}" ${qw||!play?'disabled':''}>${p.quiet.l}<small>${qw||'ใช้สองช่วง · '+p.quiet.s}</small></button>`:'')}).join('')+`</div>
     `+acts()+(K.noCare||aw||fold1()?'':`<h3>ดูแลหอ (${CK()?'เวลาบนปุ่ม':'ใช้หนึ่งช่วงเวลา'})</h3><div class="btns">
     <button class="act" data-a="mg" data-k="fix" ${S.money<800||!play?'disabled':''}>ซ่อมแซมหอ<small>−800 · สภาพหอ +12 · ไว้ใจ +3${hx(MH.fix)}</small></button>
     <button class="act" data-a="mg" data-k="meal" ${S.money<400||!play?'disabled':''}>${TX('mealTitle')}<small>−400 · ความไว้ใจ +8${hx(MH.meal)}</small></button>
     <button class="act" data-a="mg" data-k="rent" ${!play?'disabled':''}>${TX('rentTitle')}<small>+1,500 · ความไว้ใจ −6${hx(MH.rent)}</small></button>
     <button class="act" data-a="mg" data-k="low" ${!play||S.heat<10?'disabled':''}>${CK()?'ทำตัวเงียบๆ สักพัก':'ทำตัวเงียบๆ หนึ่งช่วง'}<small>ถูกจับตา −12 · ไว้ใจ +2${hx(MH.low)}</small></button></div>`)+
     (CK()&&CK().tire!==0?`<h3>พักผ่อน (สายที่นัดไว้จะปลุกคุณเสมอ)</h3><div class="btns">`+Object.keys(RESTS).map(k=>`<button class="act" data-a="rest" data-k="${k}" ${!play?'disabled':''}>${RESTS[k].l}<small>${restLbl(k)}</small></button>`).join('')+`</div>`:'')+
     (K.chat&&!fold1()?`<h3>${K.chat.group||'ไลน์กลุ่มหอ'}</h3><div class="btns"><button class="act" data-a="sheet" data-s="chatlog" ${S.chatLog.length?'':'disabled'}>อ่านย้อนหลัง<small>${S.chatLog.length?S.chatLog.length+' คืน · ไม่ใช้ช่วงเวลา':'แชตกลุ่มเริ่มคืนนี้'}</small></button></div>`:'')+
     (fold1()?`<div class="btns" style="margin-top:14px"><button class="act" data-a="unfold">งานอื่นในหอ<small>ซ่อมหอ ทำกับข้าว เก็บค่าเช่า ค้นห้อง ติดกล้อง · วันแรกยังไม่จำเป็น</small></button></div>`:pw?`<h3>${TX('powers')}</h3><div class="btns">`+
      (K.snoop?`<button class="act" data-a="sheet" data-s="snoop" ${!play||!snoopWho().some(snoopNext)?'disabled':''}>ใช้กุญแจสำรองค้นห้อง<small>${snoopRisk()?'ตอนนี้จะถูกจับได้':'ไว้ใจ −3 ถ้าไม่มีใครเห็น'}${hx(1)}</small></button>`:'')+
      `<button class="act" data-a="sheet" data-s="threat" ${!play?'disabled':''}>${TX('threatTitle')}<small>ไว้ใจทั้งตึก −10${hx(1)}</small></button>`+
      (K.cam?`<button class="act" data-a="sheet" data-s="cam" ${cw?'disabled':''}>${camL().l}<small>${cw&&cw!=='-'?cw:'−1,500 · ไว้ใจ −5 · ครั้งเดียว'+hx(2)}</small></button>`:'')+`</div>`:'')+
     `<div class="btns" style="margin-top:14px"><button class="act" data-a="howto">วิธีเล่น<small>ดูการสอนห้าขั้นอีกครั้ง · ไม่ใช้ช่วงเวลา</small></button></div>`}
  else if(S.tab==='people'){
    const row=w=>{const p=P[w];if(p.show&&!p.show(S))return'';const st=stage(w),done=!st;let why='';
      if(done)why='เล่าหมดแล้ว';else if(p.avail&&!p.avail(S))why=p.lock(S);else if(st.until&&S.day>st.until)why=st.gone;else if(!anyOf(st.need))why='ยังไม่มีเรื่องจะถามเพิ่ม';else if(st.cond&&!st.cond(S))why=st.lock;else if(S.trust<25&&gated(w))why='ไม่ยอมคุยด้วย';
      const hw=K.hint&&K.hint.who===w?hintWhy():null;
      return `<div class="person">${face(w,72)}<div class="info"><b>${p.name} · ${p.room}</b><span>${p.role}</span><span style="color:var(--lamp)">${why}${S.pw.threat[w]?(why?' · ':'')+'ถูกคุณขู่ ไม่ยอมคุยดีๆ':''}</span>${CK()&&!why?`<span>คุยครั้งละ ${UT(tH(w)+tired())}${p.off?' · ไม่มีสัญญาณ':''}</span>`:''}${hw!==null?`<span>${K.hint.label||TX('hintLabel')} ${hintCost().toLocaleString()} บาท · ${CK()?(({60:'ชั่วโมงละครั้ง',90:'ชั่วโมงครึ่งละครั้ง',120:'สองชั่วโมงละครั้ง',180:'สามชั่วโมงละครั้ง'})[Math.max(60,CK().block*(CK().step||60))]||'ครึ่งวันละครั้ง')+hx(K.hint.hr||1):'วันละครั้ง'}${hw&&hw!=='-'?' · '+hw:''}</span>`:''}</div><div style="display:grid;gap:6px"><button data-a="talk" data-w="${w}" ${why||!play?'disabled':''}>${p.phone?'โทร':'คุย'}</button>${hw!==null?`<button data-a="hint" ${hw?'disabled':''}>${TX('hintBtn')}</button>`:''}${arcBeat(w)&&(!p.avail||p.avail(S))?`<button class="arcb" data-a="arc" data-w="${w}" ${play?'':'disabled'}>เรื่องส่วนตัว</button>`:''}${delFor(w)&&(!p.avail||p.avail(S))?`<button class="arcb" data-a="delq" data-w="${w}" ${play?'':'disabled'}>ถามเรื่องที่ลบ</button>`:''}</div></div>`};
    const ks=Object.keys(P);
    m=lastIn('people')+(S.trust<25?`<div class="card"><h2>ไม่มีใครอยากคุยด้วย</h2><p>${TX('lowTrust')}</p></div>`:'')+
      `<h3>ผู้ต้องสงสัย</h3>`+ks.filter(w=>P[w].kind==='s').map(row).join('')+`<h3>พยาน</h3>`+ks.filter(w=>P[w].kind==='w').map(row).join('')}
  else if(S.tab==='file'){
    const can=canAccuse(),bl=allLies().filter(l=>S.broke.includes(l.id)),strike=new Set(bl.map(l=>l.L.stmt).filter(Boolean));
    const grp=k=>{const a=S.clues.filter(c=>C[c].k===k);return a.length?`<h3>${KN[k]} (${a.length})</h3>`+a.map(c=>`<div class="clue ${C[c].boss?'boss':C[c].hand?'hand':''} ${fresh_clues.includes(c)?'new':''} ${strike.has(c)?'broken':''}"><b>${C[c].t}</b>${docHtml([c])}${C[c].d}${strike.has(c)?'<em>หักล้างแล้ว</em>':''}${reTag(c)}</div>`).join(''):''};
    const old=mem().clues.filter(c=>C[c]&&!has(c));
    m=(S.phase==='accuse'?card(S.last,KW('lastH','คืนสุดท้าย'),1):lastIn('file'))+`<div class="btns rcb">${rcBtn('ทบทวนคดี')}</div>`+`<div class="tagrow"><span>หลักฐาน ${S.clues.length}/${TOTAL}</span>${SIDES().length||VL()?'':`<span><i style="background:var(--lamp)"></i>${K.tags.hand} ${K.cnt(S,'hand')}/${NEED('hand')}</span><span><i style="background:var(--stamp)"></i>${K.tags.boss} ${K.cnt(S,'boss')}/${NEED('boss')}</span>`}</div>`+gapFile()+
     (S.clues.length?grp('obj')+grp('doc')+grp('say'):`<p class="empty">${K.emptyFile}</p>`)+
     (mapOn()?`<h3>ที่ซ่อน</h3><div class="btns"><button class="act" data-a="map">${MP().title}<small>ไปแล้ว ${S.mapTry.length} ที่ · ตัดออกเอง ${S.mapX.length} ที่</small></button></div>`:'')+
     (BD()&&Object.keys(BD().rows).some(bRow)?`<h3>เทียบคำให้การ</h3><div class="btns"><button class="act" data-a="sheet" data-s="board">${BD().title||'กระดานเทียบคำให้การ'}<small>ให้การแล้ว ${Object.keys(BD().rows).filter(bRow).length}/${Object.keys(BD().rows).length} คน · หักล้าง ${S.brd.length}/${BD().lies.length} ช่อง</small></button></div>`:'')+
     (CH()?`<h3>${CH().title}</h3>`+chStrip()+(CH().acts.some(a=>chOpen(a)||chDone(a.id))?`<div class="btns"><button class="act" data-a="sheet" data-s="chain">เปิดกระดาน<small>โยงแล้ว ${S.chain.length}/${CH().acts.length} ชิ้น · ${S.phase==='play'?'โยงหนึ่งครั้งใช้หนึ่งช่วง':'อ่านได้อย่างเดียว'}</small></button></div>`:`<p class="empty">${CH().none||'ยังไม่มีหลักฐานพอให้เริ่มโยงชิ้นแรก'}</p>`):'')+
     (bl.length?`<h3>คำโกหกที่หักล้างแล้ว (${bl.length})</h3>`+bl.map(l=>`<div class="clue lie"><b><s>${l.L.t||P[l.w].name}</s></b>${P[l.w].name} · หักล้างแล้ว</div>`).join(''):'')+
     (old.length?`<h3>เคยรู้ในรอบก่อน (${old.length}) ไม่นับเป็นหลักฐาน</h3>`+old.map(c=>`<div class="clue mem"><b>${C[c].t}</b>เคยรู้ในรอบก่อน รอบนี้ยังต้องหาใหม่</div>`).join(''):'')+
     (CO()?concl():`<h3>ชี้ตัว</h3>`+(can?`<p class="empty">${K.accuseHint}</p>${pgWarn()}<div class="btns">${sus().map(w=>`<button class="act danger" data-a="acc" data-w="${w}">${P[w].name} · ${P[w].room}</button>`).join('')}</div>`:`<p class="empty">ชี้ตัวได้ตั้งแต่วันที่ ${AD()} เป็นต้นไป</p>`));
    fresh_clues=[]}
  if(CK())m=m.replace(/ไม่ใช้ช่วงเวลา/g,'ไม่ใช้เวลา');
  $('main').innerHTML=m;viewFx([K.id,S.phase,S.node,S.day,S.slot,S.hr,S.tab,modal?1:0,S.last&&S.last.title].join('|'));fitChat();renderSheet();paint();SFX.ambient({scene:S.scene,night:ng,heat:S.heat,open:(K.open||(seasonOf(K)>1?['u_dorm','u_canteen']:['ext','park','shop'])).includes(S.scene),on:inGame,tense:S.phase==='node'&&ng});
}
// ปุ่มในแผ่นของคดี (data-a="kx"): K.ui(S,data,sheet,api) คืน 'sheet' วาดแผ่นใหม่ที่ตำแหน่งเดิม หรือ true วาดทั้งจอ (ตอนที่ 7)
// api.spend(title,text,fx,h) ใช้หนึ่งช่วงเหมือนการกระทำอื่น (h = จำนวนหน่วยเวลา เฉพาะตอนที่มีนาฬิกา) · api.sheet(o) เปลี่ยนแผ่นที่เปิดอยู่
function kx(d){if(!K.ui||!S)return;const api={apply:e=>apply(e),fxLbl,sheet:o=>{sheet=o},spend:(t,x,fx,h)=>{costH(h||1);spend(t,x,apply(fx))},done:0};
  const r=K.ui(S,{...d},sheet,api);if(!r)return;if(r==='spent')return;save();
  if(r==='sheet'&&sheet){const bx=document.querySelector('.sheetbox'),y=bx?bx.scrollTop:0;renderSheet();const b2=document.querySelector('.sheetbox');if(b2)b2.scrollTop=y}else render()}
const STILL=new Set(['sea','kx','aska','aske','nextgo','chsel','chpick','map','mapx','slot','opt','close','sheet','lie','bcell','mute','forget','qans','dmans','pmans','tutnext','tutskip','unfold','iabx','pcopy','pimp','pok','port']);
document.addEventListener('click',ev=>{const b=ev.target.closest('button,[data-a=close]');if(!b||b.disabled||b.closest('#mgbox')||b.dataset.sf!=null||b.dataset.sup!=null||b.dataset.acct!=null)return;const d=b.dataset;SFX.unlock();// ปุ่ม data-sf / data-sup: files.js และ support.js ดักเอง

  if(d.a==='mute'){SFX.toggle();muteBtn();return}
  // แผ่นทบทวน (และไลน์ย้อนหลังที่เปิดจากแผ่นนั้น) อ่านทับการ์ดเรื่องที่ผ่านมาได้ ปิดแล้วกลับหน้าเดิม
  const rk=(d.a==='sheet'&&(d.s==='recap'||d.s==='chatlog'))||d.a==='close';
  SFX.play('click');if(!rk)back=false;
  if(d.tab){S.tab=d.tab;modal=null;sheet=null;if(d.tab==='dorm'&&S.phase==='play')S.scene=S.scene||(seasonOf(K)>1?HOME():'ext');render();return}
  switch(d.a){
   case'resume':menu=false;if(inPlay())stat('first','r.'+K.id);back=!RCV&&AWAY>=BACKH*36e5&&inPlay();if(!back)AWAY=0;render();break;
   case'backgo':back=false;AWAY=0;render();break;
   case'start':menu=false;stat('first',K.id);S.phase='play';if(CK())S.slot=slotOf(S.hr);S.last={title:K.first[0],text:K.first[1],delta:'',_dj:1};{const nw=!LS.get('dormcase_tut',0)&&!returning()&&!window.__noTut,op=nw&&K.op0&&NODE(K.op0)?K.op0:K.firstNode;if(nw){if(K.op0)S.gd=1;else S.tw=1}if(op&&NODE(op)){if(op===K.firstNode)S.last.chain=1;else S.last=null;enter(op,CK()?'flow':'play')}}save();render();break;
   case'unfold':S.gd=2;save();render();break;
   case'menu':EP=null;menu=true;book=false;sheet=null;seaTab=0;render();break;
   case'sea':seaTab=+d.n;render();break;
   case'tutnext':if(tut&&typeof tut==='object'){S.gs=GUIDE.indexOf(tut)+1;tut=null;if(S.gs>=GUIDE.length)LS.set('dormcase_tut',1);save();renderTut();guide()}else if(tut!=null){if(tut<TUT.length-1){tut++;renderTut()}else tutEnd()}break;case'tutskip':tutEnd();break;
   case'howto':menu=false;book=false;sheet=null;render();tutStart();break;
   case'iabx':LS.set('dormcase_iab',1);render();break;
   case'port':PU={code:'',msg:'',input:'',pend:null};sheet={kind:'port'};render();exportCode().then(c=>{PU.code=c;if(sheet&&sheet.kind==='port')render()});break;
   case'pcopy':{const ta=$('pcode');(navigator.clipboard?navigator.clipboard.writeText(PU.code):Promise.reject()).then(()=>{b.querySelector('small').textContent='คัดลอกแล้ว'},()=>{ta.select();try{document.execCommand('copy');b.querySelector('small').textContent='คัดลอกแล้ว'}catch(e){}});break}
   case'pimp':PU.input=$('pin').value;PU.pend=null;importCode(PU.input).then(o=>{PU.pend=o;PU.msg='';render()},e=>{PU.msg=e.message;render()});break;
   case'pok':if(PU.pend)applyImport(PU.pend);break;
   case'book':bookFrom=menu?'menu':'game';book=true;render();break;
   case'bookback':book=false;menu=bookFrom==='menu';render();break;
   case'forget':try{localStorage.removeItem(CASES[d.id].save+'_mem')}catch(e){}render();break;
   case'season':{const id=d.id;AWAY=0;if(d.next||d.s2)stat('next',id);ensure(id,()=>{menu=false;book=false;load(id);modal=null;sheet=null;S=seeded(fresh());restore();render()});break}
   case'epretry':if(EP){const x=EP;EP=null;ensure(x.id,x.ok,x.n+1)}break;
   case'pick':pick(+d.i);break;
   case'dusk':openChat();save();render();break;
   case'qans':qAns(d.k);break;case'dmans':dmAns(+d.i);break;case'chatdone':chatDone();break;
   case'arc':arcTalk(d.w);break;case'arcopt':arcPick(+d.i);break;
   case'sleep':nextDay();break;
   case'talk':talk(d.w);break;case'ans':answer(d.k);break;case'back':modal=null;sheet=null;render();break;
   case'lie':sheet={kind:'lie'};render();break;case'lieopt':present(d.c);break;
   case'slot':sheet={kind:'slot',k:d.k};render();break;
   case'opt':S.concl[sheet.k]=d.v;sheet=null;save();render();break;
   case'close':sheet=null;render();break;
   case'sheet':if(d.s==='recap')RCV=1;if(d.s==='oldlog'&&!ready(d.id)){const id=d.id;ensure(id,()=>{sheet={kind:'oldlog',id};render()});break}sheet={kind:d.s,id:d.id,w:d.w};render();break;
   case'pmans':pmAns(+d.i);break;case'delq':delAsk(d.w);break;case'deltalk':delTalk();break;case'delopt':delShow(d.c);break;
   case'bcell':if(sheet&&sheet.kind==='board'){sheet.cell={w:d.w,at:d.t};renderSheet();const bx=document.querySelector('.sheetbox .risk');if(bx)bx.scrollIntoView({block:'nearest'})}break;
   case'bopt':boardTry(d.c);break;
   case'chsel':if(sheet&&sheet.kind==='chain'){sheet={kind:'chain',a:d.id};renderSheet();const bx=document.querySelector('.sheetbox .chh');if(bx)bx.scrollIntoView({block:'nearest'})}break;
   case'chpick':if(sheet&&sheet.kind==='chain'&&sheet.a){sheet[d.k]=sheet[d.k]===d.v?null:d.v;const y=document.querySelector('.sheetbox').scrollTop;renderSheet();document.querySelector('.sheetbox').scrollTop=y}break;
   case'chgo':chainTry();break;case'kx':kx(d);break;case'askgo':askGo();break;case'nextgo':nextGo();break;case'aska':case'aske':{const q=akNow();if(!q||S.phase!=='play')break;const x=akS(q.id);if(d.a==='aska'){if(q.opts.some(o=>o.id===d.v))x.a=d.v}else if(q.pool.includes(d.v)&&has(d.v))x.e=d.v;save();const bx=document.querySelector('.sheetbox'),y=bx?bx.scrollTop:0;renderSheet();const b2=document.querySelector('.sheetbox');if(b2)b2.scrollTop=y;break}case'recheck':recheck(d.c);break;
   case'snoop':snoop(d.w);break;case'threat':threaten(d.w);break;case'camok':cam();break;
   case'review':review();break;case'submit':submit();break;
   case'ins':inspect(d.id);break;case'insq':inspect(d.id,1);break;case'rest':rest(d.k);break;case'act':act(d.id);break;
   case'map':if(mapOn()){S.scene=MP().scene||S.scene;sheet={kind:'map'};render()}break;
   case'mapx':{const i=S.mapX.indexOf(d.id);if(i<0)S.mapX.push(d.id);else S.mapX.splice(i,1);save();renderSheet();break}
   case'mapgo':mapGo(d.id);break;case'hint':hint();break;case'mg':manage(d.k);break;case'acc':accuse(d.w);break;
   case'rewind':rewind(+d.d);break;
   case'restart':menu=false;S=seeded(fresh());modal=null;sheet=null;save();render();break;
   case'share':share();break;
   case'copy':{const sc=S.sub&&CO()?` สรุปถูก ${score(S.sub).n}/${NSL()}`:'',t=`${K.title} ${K.season}: ฉันได้ตอนจบ “${K.ENDS[S.end.id][0]}” ${TX('gradeMe')}${grade()} เก็บหลักฐานได้ ${S.clues.length}/${TOTAL}${sc}${/\.workers\.dev$/.test(location.hostname)?' เล่นตอนนี้ได้ที่ '+location.origin+'/'+K.id:''}`;
     (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>$('toast').textContent='คัดลอกแล้ว',()=>$('toast').textContent=t);break}
  }
  if(!STILL.has(d.a))window.scrollTo({top:0,behavior:'smooth'});
});
const g=$('cv').getContext('2d');g.setTransform(2,0,0,2,0,0);let tick=0;
function paint(){if(window.SF&&SF.on){const s=SF.scene();window.drawScene(g,s.id,tick,s.night,2);return}if(!S||!K)return;const cv=COVER[K.id];window.drawScene(g,menu&&!book?(COVER[heroEp()]||[0,0,HOME()])[2]:!book&&!back&&S.phase==='intro'&&cv?cv[2]:book||back||S.phase==='intro'||S.phase==='end'?HOME():S.scene,tick,isNight(),S.slot)}
window.onScene=()=>paint();// ภาพฉากโหลดเสร็จ
// ฉากละเอียด (canvas.hi) วาดถี่เท่าตัวด้วยจังหวะครึ่งก้าว ฉากเดิมยังจังหวะละ 110 ms
let halfT=0;if(!CALM)setInterval(()=>{if(document.hidden||!$('cv').offsetParent)return;halfT^=1;if($('cv').classList.contains('hi'))tick+=.5;else{if(halfT)return;tick=Math.floor(tick)+1}paint()},55);
// เซฟเก่าอาจไม่มีตัวละคร หลักฐาน หรือช่องข้อมูลใหม่: เติมค่าเริ่มต้นและตัดหลักฐานที่ไม่รู้จักทิ้ง
function revive(s){const f=fresh(),o=Object.assign(f,s);o.talk={...f.talk,...(s.talk||{})};o.flags={...(s.flags||{})};o.place={...(s.place||{})};
  o.concl={...fresh().concl,...(s.concl||{})};const pw=s.pw||{};o.pw={...fresh().pw,...pw,threat:{...(pw.threat||{})}};o.used={...fresh().used,...(s.used||{})};
  o.broke=Array.isArray(s.broke)?s.broke.slice():[];o.dlog=Array.isArray(s.dlog)?s.dlog:[];
  o.clues=(s.clues||[]).filter(c=>C[c]);if(o.node&&!NODE(o.node)){o.node=null;o.phase='play'}
  o.today={...newToday(),...(s.today||{})};['hist','gentle','arc','arcR'].forEach(k=>o[k]={...(s[k]||{})});['chatLog','chatUsed','evUsed','due','pmUsed','pmLog','tells','brd','re','mapX','mapTry'].forEach(k=>o[k]=Array.isArray(s[k])?s[k].slice():[]);o.del={...(s.del||{})};
  o.stk={...f.stk,...(s.stk||{})};o.plan={...f.plan,...(s.plan||{})};o.chain=Array.isArray(s.chain)?s.chain.slice():[];o.chainTry=Array.isArray(s.chainTry)?s.chainTry.slice():[];
  o.mgs={...(s.mgs||{})};o.calls={...(s.calls||{})};if(typeof o.hr!=='number')o.hr=0;o.mga=s.mga&&s.mga.id&&mgHook(s.mga.id)?{...s.mga}:null;if(o.phase==='mg'&&!o.mga)o.phase='play';
  // เซฟก่อนมีบันทึกทบทวนคดี: เริ่มจดจากวันที่โหลด วันก่อนหน้าใช้หลักฐานรายวันจาก dlog
  if(Array.isArray(s.diary))o.diary=s.diary.filter(x=>x&&typeof x.t==='string');else{o.diary=[];o.djFrom=o.phase==='intro'?1:(o.day||1)}
  if(s.seed==null){seeded(o)}if(o.phase==='chat'&&!o.chat)o.phase='dusk';return o}
function restore(){try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(s&&s.v===2)S=revive(s)}catch(e){}}
// เมนูและสมุดคดี: มีซีซั่น 2 แล้วจัดกลุ่มตามซีซั่น ซีซั่นใหม่อยู่บน (ยังไม่มีก็เหมือนเดิมทุกตัวอักษร)
const SEAS=()=>[...new Set(ORDER.map(id=>seasonOf(CASES[id])))].sort((a,b)=>a-b);
const grouped=()=>SEAS().length>1;
const listOrder=()=>grouped()?SEAS().reverse().flatMap(n=>ORDER.filter(id=>seasonOf(CASES[id])===n)):ORDER;
const seaHead=(id,i,L)=>{const n=seasonOf(CASES[id]);return grouped()&&(!i||seasonOf(CASES[L[i-1]])!==n)?`<h3 class="sea">ซีซั่น ${n} · ${SERIES[n]}</h3>`:''};
// ---------- หน้าแรก ----------
// เปิดเกมมาแล้วเจอหน้านี้ก่อน (และจากปุ่ม "ทุกตอน" บนแถบหัว): คดีที่ค้างหรือคดีถัดไปหนึ่งใบบนสุด แล้วแยกแท็บซีซั่น ในแท็บเป็นชั้นโปสเตอร์ของแต่ละตอน เครื่องมืออยู่ล่างสุด
let seaTab=0;// 0 = ตามตอนที่เปิดอยู่
const hubSea=()=>grouped()?seaTab||(K?seasonOf(K):1):1;
const SEAD={8:['ที่ว่าการอำเภอเล็ก ๆ','หนึ่งอำเภอ หนึ่งคืนต่อหนึ่งตอน เริ่มได้เลยโดยไม่ต้องเล่นเรื่องก่อนหน้า'],7:['กองถ่ายหนังผี','หนึ่งกองถ่าย หนึ่งคืนต่อหนึ่งตอน เริ่มได้เลยโดยไม่ต้องเล่นเรื่องก่อนหน้า'],6:['รถนอนสายเก่า','หนึ่งขบวน หนึ่งคืนต่อหนึ่งตอน เริ่มได้เลยโดยไม่ต้องเล่นเรื่องก่อนหน้า'],1:['หอพักเก่าในซอย','เรื่องเดินต่อกันทุกตอน แนะนำให้เล่นเรียงจากตอนที่ 1'],2:['หอพักในมหาวิทยาลัย','คดีใหม่ เริ่มได้เลยโดยไม่ต้องเล่นซีซั่น 1 · แนะนำให้เล่นเรียงตอน'],3:['ห้องรับสายกะดึก','เรื่องใหม่ คนใหม่ เริ่มได้เลยโดยไม่ต้องเล่นเรื่องก่อนหน้า'],5:['ซอยจันทร์แรม','กลับมาที่ซอยเดิม เริ่มได้เลยโดยไม่ต้องเล่นเรื่องก่อนหน้า แต่ถ้าเคยเล่นจะเจอคนที่รู้จัก'],4:['โรงแรมริมอ่างเก็บน้ำ','หมู่บ้านที่จมมายี่สิบปี เริ่มได้เลยโดยไม่ต้องเล่นเรื่องก่อนหน้า']};
// สถานะของตอนจากที่เก็บ (ตอนที่เปิดอยู่ใช้สถานะในหน่วยความจำ)
function epSt(id){const c=CASES[id],s=K&&id===K.id?S:LS.get(c.save,null),f=endsOf(c.save),mid=!!(s&&s.v===2&&s.phase&&!['intro','end'].includes(s.phase));
  return {mid,day:s&&s.day||1,hr:s&&typeof s.hr==='number'?s.hr:0,f:f.length,n:Object.keys(c.ENDS).length,good:f.some(x=>c.good.includes(x))}}
function tile(id){const c=CASES[id],x=epSt(id),st=x.mid?(c.clock||x.hr||id===K.id&&CK()?'':'ค้างวันที่ '+x.day):x.good?'ปิดคดีแล้ว':x.f?'ยังไม่ปิดคดี':'';
  return `<button class="tile" data-a="season" data-id="${id}" data-ep="${id}" data-sea="${seasonOf(c)}"><span class="tpic" style="${coverStyle(id)}"><i class="tno">${epNo(c)}</i>${x.mid?'<i class="tnow">เล่นค้างไว้</i>':''}</span><span class="tbody"><b>${c.title}</b>${COVER[id]?`<span class="ttag">${COVER[id][3]}</span>`:''}${st?`<span class="tst"><span class="${x.good?'ok':''}">${st}</span>${x.f?`<span>ตอนจบ ${x.f}/${x.n}</span>`:''}</span>`:''}${x.f?`<span class="tbar"><i style="width:${Math.round(x.f/x.n*100)}%"></i></span>`:''}</span></button>`}
// การ์ดบนสุด: คดีที่เปิดอยู่ ถ้าปิดคดีได้ดีแล้วชี้ไปตอนถัดไปที่ยังไม่ปิด
function heroEp(){if(S&&S.phase==='end'&&K.good.includes((S.end||{}).id)){const nx=ORDER.slice(ORDER.indexOf(K.id)+1).find(id=>!epSt(id).good);if(nx)return nx}return K.id}
function heroHtml(){let c=K,tag='',b='';const li=t=>`<p class="hl">${t}</p>`;
  if(inPlay()){tag='เล่นค้างไว้';b=li(`${CK()?'ผ่านไป '+DUR(S.hr,1):'วันที่ '+S.day+' จาก '+K.days} · หลักฐาน ${S.clues.length}/${TOTAL}`)+`<div class="btns"><button class="act primary big" data-a="resume">เล่นต่อ<small>กลับไปตรงที่ค้างไว้</small></button>${rcBtn('ทบทวนเรื่องก่อนเล่นต่อ')}</div>`}
  else if(S.phase==='end'){const nx=heroEp();
    if(nx!==K.id){c=CASES[nx];tag=epSt(nx).mid?'เล่นค้างไว้':'ตอนต่อไป';b=`<p class="hb">${c.blurb}</p><div class="btns"><button class="act primary big" data-a="season" data-id="${nx}">เปิดคดีนี้<small>${c.season}</small></button><button class="act" data-a="resume">ดูตอนจบล่าสุดของคุณ<small>${K.title}</small></button></div>`}
    else{tag='เล่นจบแล้ว';b=li(`ตอนจบที่เจอแล้ว ${ends().length}/${Object.keys(K.ENDS).length}`)+`<div class="btns"><button class="act primary big" data-a="restart">เล่นตอนนี้อีกรอบ<small>${TX('againFrom')} ตอนจบที่เจอแล้วยังอยู่</small></button><button class="act" data-a="resume">ดูตอนจบล่าสุดของคุณ<small>${((K.ENDS[(S.end||{}).id]||[''])[0])}${rwOn()?' · ย้อนกลับไปกลางคดีได้จากหน้านั้น':''}</small></button></div>`}}
  else{tag=endsOf(K.save).length?'':K.id===ORDER[0]&&!returning()?'เริ่มที่นี่':'ยังไม่เริ่ม';b=`<p class="hb">${K.blurb}</p><div class="btns">${startBtn()}<button class="act" data-a="season" data-id="${K.id}">${TX('beforeDay')}<small>เปิดหน้าคดีของตอนนี้</small></button></div>`}
  return `<section class="hero" data-ep="${c.id}" data-sea="${seasonOf(c)}">${eyb(c,tag)}<h2>${c.title}</h2>${b}</section>`}
// ทางเข้าซีซั่นใหม่ใต้การ์ดหลัก (ใหม่สุดอยู่บน): แต่ละใบขึ้นจนกว่าจะเคยเริ่มตอนใดตอนหนึ่งของซีซั่นนั้น
function s2Door(){const hs=seasonOf(CASES[heroEp()]);return SEAS().filter(n=>n>1).reverse().map(n=>{const c=seaFirst(n);if(n===hs||seaEps(n).some(id=>epSt(id).mid||epSt(id).f))return '';
  return `<button class="s2door" data-ep="${c.id}" data-sea="${n}" data-a="season" data-id="${c.id}" data-s2="1"><span class="s2p"></span><span class="s2t"><i>คดีใหม่ · ซีซั่น ${n}</i><b>${c.title}</b><small>${(COVER[c.id]||[])[3]||''} · เริ่มได้เลย ไม่ต้องเล่น${n===2?'ซีซั่น 1':'เรื่องก่อนหน้า'}</small></span></button>`}).join('')}
function renderMenu(){const n0=hubSea(),ns=SEAS();$('chip').textContent=SEAD[seasonOf(CASES[heroEp()])][0];$('pips').innerHTML='';$('stats').innerHTML='';$('nav').style.display='none';renderSheet();
  const eps=n=>ORDER.filter(id=>seasonOf(CASES[id])===n);
  $('main').innerHTML=heroHtml()+s2Door()+iabTip()+
   (ns.length>1?`<div class="seas n${ns.length}" role="tablist" aria-label="เลือกซีซั่น">${ns.map(n=>`<button class="seat" role="tab" id="seat${n}" aria-controls="pane${n}" aria-selected="${n===n0}" data-a="sea" data-n="${n}" data-ep="h${n}" data-sea="${n}"><span>ซีซั่น ${n}</span><b>${SERIES[n]}</b><small>${eps(n).length} ตอน · ปิดคดีแล้ว ${eps(n).filter(id=>epSt(id).good).length}</small></button>`).join('')}</div>`:'')+
   ns.map(n=>`<section class="pane" id="pane${n}" role="tabpanel" data-ep="h${n}" data-sea="${n}" ${n===n0?'':'hidden'}><p class="paneh">${SEAD[n][1]}</p><div class="tiles">${eps(n).map(tile).join('')}</div>${n===1&&window.SF?SF.menuBtn():''}</section>`).join('')+
   `<h3>เมนูอื่น</h3><div class="tools">${window.ACC?ACC.line():''}<button class="act" data-a="book">สมุดคดี<small>ตอนจบและความสำเร็จ</small></button><button class="act" data-a="howto">วิธีเล่น<small>สอนห้าขั้นบนหน้าจอ</small></button><button class="act" data-a="port">ย้ายเครื่อง<small>สำรองเซฟเป็นรหัส</small></button>${donBtn('menu')}${window.FB?FB.menuBtn():''}${GR()?GRP.menuBtn():''}${window.RANK?RANK.menuBtn():''}</div>`;paint()}
function arcBookRows(c){if(!c.arcs)return '';const a=LS.get(c.save+'_arcs',{}),ks=Object.keys(c.arcs);
  return `<h3>เรื่องของคนในหอ · จบแล้ว ${ks.filter(w=>a[w]&&a[w].done).length}/${ks.length}</h3><div class="ends arcs">`+ks.map(w=>{const x=a[w]||{},n=c.arcs[w].beats.length;
    return `<div class="endc ${x.done?'on':''}"><b>${x.m?c.P[w].name:'???'}</b><span>${x.m?c.arcs[w].t+' · '+(x.done?'จบเรื่องแล้ว':'ผ่านไป '+(x.b||0)+'/'+n+' ตอน'):'ยังไม่เคยเล่าเรื่องส่วนตัว'}</span></div>`}).join('')+`</div>`}
function renderBook(){$('chip').textContent='สมุดคดี';$('pips').innerHTML='';$('stats').innerHTML='';$('nav').style.display='none';renderSheet();
  const got=achAll(),ach=a=>`<div class="ach ${got[a.key]?'on':''}"><b>${got[a.key]?a.t:a.t}</b><span>${a.d}</span><i>${got[a.key]?'ได้แล้ว':'ยังไม่ได้'}</i></div>`;
  $('main').innerHTML=`<div class="btns" style="margin-bottom:10px"><button class="act" data-a="bookback" style="justify-content:center">กลับ</button></div>`+
   listOrder().map((id,i,L)=>{const c=CASES[id],f=endsOf(c.save),gs=LS.get(c.save+'_goats',[]),hints=c.endHints||{};
    return seaHead(id,i,L)+`<h3>${seShort(c)} · ${c.title} · ตอนจบ ${f.length}/${Object.keys(c.ENDS).length}</h3><div class="ends">`+Object.keys(c.ENDS).map(k=>`<div class="endc ${f.includes(k)?'on':''}"><b>${f.includes(k)?c.ENDS[k][0]:'???'}</b><span>${f.includes(k)?(c.good.includes(k)?'ตอนจบดี':k==='goat'?'ชี้ผิดตัวแล้ว '+gs.filter(w=>c.GOAT[w]).length+' จาก '+Object.keys(c.GOAT).length+' คน':'เจอแล้ว'):(hints[k]||'ยังไม่เคยเจอ')}</span></div>`).join('')+`</div>`+
     ((c.ach||[]).length?`<div class="achs">${c.ach.map(a=>ach({...a,key:c.id+'_'+a.id})).join('')}</div>`:'')+arcBookRows(c)+
     (memN(id)?`<div class="btns" style="margin-top:8px">${forgetBtn(id)}</div>`:'')+(c.chat&&LS.get(c.save+'_lastchat',null)?`<div class="btns" style="margin-top:8px"><button class="act" data-a="sheet" data-s="oldlog" data-id="${id}">อ่านไลน์กลุ่มรอบล่าสุด<small>รอบที่จบไปแล้ว · อ่านซ้ำหาสิ่งที่พลาด</small></button></div>`:'')}).join('')+
   `<h3>ความสำเร็จ ${ACH.filter(a=>got[a.id]).length}/${ACH.length}</h3><div class="achs">${ACH.map(a=>ach({...a,key:a.id})).join('')}</div>`;paint()}
// เปิดหน้ามา: เริ่มที่หน้าแรกเสมอ (window.__noWelcome = ตัวทดสอบ เข้าเกมตรงๆ)
// เข้ามาจากลิงก์ของตอน (/s17 หรือ ?ep=s17 ตั้ง EPLINK ใน episodes.js): ตอนที่ยังไม่เริ่มเปิดหน้าคดีของตอนนั้นเลย ใช้ครั้งเดียว
let LNK=window.EPLINK||'';if(LNK&&/^https?:$/.test(location.protocol)){try{const q=new URLSearchParams(location.search);q.delete('ep');const x=q.toString();history.replaceState(null,'',location.pathname.replace(/s\d+$/,'')+(x?'?'+x:'')+location.hash)}catch(e){}}
const wel=()=>{menu=!!S&&!window.__noWelcome&&!(LNK===K.id&&S.phase==='intro');LNK='';AWAY=!inPlay()?0:S.lp?Date.now()-S.lp:Infinity};
function start(d){if(BOOT)return ensure(BOOT,()=>{load(BOOT);S=seeded(fresh());restore();wel();render()});
  if(d&&d.v===2&&d._case&&d._case!==K.id&&!ready(d._case))return ensure(d._case,()=>start(d));
  try{if(d&&d.v===2&&d._case){load(d._case);S=revive(d);delete S._case}else{restore();wel()}}catch(e){}render()}
window.__mg={open:()=>S.mga?{id:S.mga.id,type:(mgHook(S.mga.id)||{}).type,n:S.mga.n}:null,solve:k=>MGC&&MGC.solve(k),fail:k=>MGC&&MGC.fail(k),skip:()=>MGC&&MGC.skip(),ok:()=>MGC&&MGC.ok(),ctl:()=>MGC,state:()=>MGC&&MGC.state(),hooks:()=>(K.mg||[]).map(h=>({id:h.id,type:h.type,at:h.at})),out:id=>mgOut(mgHook(id)),nomg:NOMG,lbl:fx=>fxLbl(fx),
  // ทดสอบเท่านั้น: ทำการกระทำที่ผูกกับมินิเกมนี้ (ตรวจสถานที่ คุยแล้วเลือกคำตอบ หรือตรวจซ้ำ) เหมือนกดปุ่มเอง
  go:id=>{const h=mgHook(id),t=h&&h.at;if(t&&t.pick){if(S.phase!=='node'||S.node!==t.pick)return false;const i=NODE(S.node)(S).choices.findIndex(c=>c.mg===id&&!(c.off&&c.off(S)));if(i<0)return false;pick(i);return true}if(!t||S.phase!=='play')return false;if(t.ins){inspect(t.ins);return true}if(t.re){recheck(t.re);return true}
    const st=stage(t.talk);if(!st)return false;modal={who:t.talk,st,i:S.talk[t.talk]};const k=t.a&&!t.a.includes('g')?(st.p?'p':'h'):'g';answer(k);return true}};
// เปิดเกมใหม่จากเซฟในที่เก็บ (account.js หลังรับเซฟจากบัญชี ในเบราว์เซอร์ที่รีโหลดแล้วตั๋วเข้าสู่ระบบหาย)
function reboot(){let id=cur;try{id=localStorage.getItem('dormcase_cur')||id}catch(e){}if(!CASES[id])id=ORDER[0];MGC=null;EP=null;ensure(id,()=>{book=false;modal=null;sheet=null;load(id);S=seeded(fresh());restore();wel();render()})}
window.__game={reboot,head,get hub(){return menu},set hub(v){menu=!!v},get S(){return S},pmNights,pmPick,pmOf,delOf,delFor,tellNight,tier:()=>K.chat&&K.chat.tier?K.chat.tier(S):null,render:()=>render(),node:id=>NODE(id)&&NODE(id)(S),evIds:()=>Object.keys(RN),hintTarget:()=>K.hint?hintTarget():null,gap:s=>gapLine(s),need:NEED,score:c=>CO()?score(c||S.concl):null,lies:allLies,mem,shareCard,achAll,ACH};
muteBtn();
window.claude?.hot?.snapshot?.(()=>({...S,_case:K&&K.id}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
})();
