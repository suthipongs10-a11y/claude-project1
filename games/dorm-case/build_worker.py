"""Bundle the game into a single Cloudflare Worker script: python3 build_worker.py <out_dir>

Routes: game files · POST /api/hit (anonymous counters, events in EVS incl. grp = group link taps) · POST /api/fb (player messages) · GET /stats?k=<STATS_KEY> (private stats page)
· POST /stats/fb-del and /stats/fb-read (form fields k, id, f: delete a message / mark it read)
· GET/POST /api/lb (leaderboard, score recomputed here from LBP) · POST /stats/lb-hide and /stats/lb-del (form fields k, id=uid, v)
· POST /api/sup (supporters, support.js: {a:'send',u,tm,ref,note,c?} {a:'code',u,c} {a:'check',u,c}) · POST /stats/sup-set (form k, id=code, v=ok|no|new)
Storage: Durable Object `Stats`, keys `c|<day>|<ev>|<detail>` (counters, day in Thai time) and `c|all|...` (all-time);
`u|` `p|` `s|` `r|` `f|` mark a random device id once per day / ever / episode / day reached / episode finished.
Player messages: `fb|<ISO time>|<random>` (`f|` is taken by the finished markers) · rate limits `l|<day>|u|<uid>` and
`l|<day>|i|<hash>` (lists of send times, deleted when the day changes) · `m|fbsalt` the day's random salt for hashing the IP.
Leaderboard: `lb|<uid>` {n,s,e,t,c,h,g,bt} · `lbf|<ep>` {u,n,t} first signed entry seen with that episode's best ending ·
limits `l|<day>|lu|<uid>` `l|<day>|li|<hash>` (update times) `l|<day>|lr|<uid>` (renames) `l|<day>|le|<uid>` (new endings accepted today).
Supporters: `sup|<code>` {c,u,st:'new'|'ok'|'no',ts,at,tm,ref,note,devs:[uid..max 5],dt,nn} · `supu|<uid>` the code that device submitted ·
limits `l|<day>|ssu|<uid>` `l|<day>|ssi|<hash>` (submissions) `l|<day>|scu|<uid>` `l|<day>|sci|<hash>` (wrong codes) · `sf|<detail>|<uid>` marks a device
once per secret-file event, counted in `c|all|sf|<detail>`.
Accounts (account.js, POST /api/acc {a:'reg'|'login'|'recover'|'sync'|'logout'|'del'|'newrc',n,..}): one Durable Object of the same class per account, named
`acc|<name>`, keys `a` {n,s,h,rs,rh,ts} (salted hashes of the client-derived key and the recovery code) `tk` [{h,ts}] (hashed session tickets, max 10)
`ix` {key:[rev,size]} `d|<key>` {v} (saves) `fl` [times] (failed passwords). The main object keeps limits `l|<day>|a*|<iphash>` and the count `c|all|acc|reg`.
No IP address or user agent is stored (the IP only as a salted hash for one day, for rate limiting)."""
import base64, json, os, re, sys

src = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png'}
files = {}
for root, dirs, names in os.walk(src):
    dirs[:] = [d for d in dirs if d not in ('tests', 'wip', 'art')]  # tests, drafts and render scripts are not part of the deployed game
    for n in names:
        ext = os.path.splitext(n)[1]
        if ext in TYPES:
            path = os.path.join(root, n)
            rel = '/' + os.path.relpath(path, src).replace(os.sep, '/')
            files[rel] = [TYPES[ext], base64.b64encode(open(path, 'rb').read()).decode()]

# ชื่อตอนและชื่อตอนจบภาษาไทยสำหรับหน้าสถิติ อ่านจากสารบัญ episodes.js (สร้างจากไฟล์ตอนด้วย tests/manifest.js)
EPN, ENDN = {}, {}
m = re.search(r'window\.EPMAN=(\{.*?\});\n', open(os.path.join(src, 'episodes.js'), encoding='utf-8').read())
if m:
    for k, e in json.loads(m.group(1)).items():
        EPN[k] = e.get('season', k) + ' · ' + e.get('title', '')
        ENDN[k] = {x: v[0] for x, v in (e.get('ENDS') or {}).items()}
# ทำเนียบนักสืบ: ตารางแต้มต่อตอนจบจาก episodes.js (tests/manifest.js สร้าง) และชื่อตำแหน่งจาก leaderboard.js ที่เดียวกับที่เกมใช้
LBP, LBT = {}, []
m2 = re.search(r'window\.LBPTS=(\{.*?\});\n', open(os.path.join(src, 'episodes.js'), encoding='utf-8').read())
if m2:
    LBP = json.loads(m2.group(1))
m3 = re.search(r'var TITLES=(\[.*?\]);', open(os.path.join(src, 'leaderboard.js'), encoding='utf-8').read())
if m3:
    LBT = json.loads(m3.group(1))
if not LBP or not LBT:
    sys.exit('build_worker.py: LBPTS in episodes.js or TITLES in leaderboard.js not found')
# ไฟล์ของแฟ้มลับและระบบผู้สนับสนุนต้องมีครบ ขาดตัวใดตัวหนึ่งไม่สร้าง (ขึ้นลิงก์แบบครึ่ง ๆ แล้วคนจ่ายเงินเปิดอ่านไม่ได้)
missing = [f for f in ('files.js', 'sf1.js', 'support.js', 'store.js', 'account.js') if '/' + f not in files]
if missing:
    sys.exit('build_worker.py: missing game file(s): ' + ', '.join(missing))
LBMETA = 'const LBP=' + json.dumps(LBP, ensure_ascii=False) + ',LBT=' + json.dumps(LBT, ensure_ascii=False) + ';'
META = 'const EPN=' + json.dumps(EPN, ensure_ascii=False) + ',ENDN=' + json.dumps(ENDN, ensure_ascii=False) + ';'

WORKER = r"""
const DAY=()=>new Date(Date.now()+7*3600e3).toISOString().slice(0,10); // วันตามเวลาไทย
const clean=(s,n)=>String(s||'').replace(/[^a-zA-Z0-9._-]/g,'').slice(0,n);
const J=(o,s)=>new Response(JSON.stringify(o),{status:s||200,headers:{'content-type':'application/json','cache-control':'no-store'}});
const EVS=['visit','start','end','don','day','first','next','fb','grp','lb','sf'];
// ข้อความจากผู้เล่น (feedback.js): หัวข้อ คะแนน 1-4 (0 หรือไม่ส่ง = ไม่ให้คะแนน) ข้อความ 600 ช่องติดต่อ 80 · ส่งได้ 5 ครั้งต่อ 10 นาที 20 ครั้งต่อวัน ต่อเครื่องและต่อไอพี
const FBT=['like','stuck','want','bug','ask','other','rating'],FBD=['ios','android','desktop'],FBA=['facebook','line','messenger','other'];
const FBL={like:'ชอบ / ไม่ชอบตรงไหน',stuck:'ติดอยู่ ไปต่อไม่ได้',want:'อยากเล่นแนวไหนต่อ',bug:'เจอข้อผิดพลาด',ask:'ถามทีมงาน',other:'อื่น ๆ',rating:'ให้คะแนนตอนจบ'},FBR=['','ไม่ชอบ','เฉย ๆ','ชอบ','ชอบมาก'];
const LIM={win:600e3,nWin:5,nDay:20};
const num=(v,a,b)=>{v=Math.round(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):a};
// ตัดอักขระควบคุมและอักขระกลับทิศ/มองไม่เห็น เก็บขึ้นบรรทัดใหม่ได้เฉพาะช่องข้อความ
const txt=(s,n,nl)=>{s=String(s==null?'':s).replace(/\r\n?/g,'\n').replace(/\t/g,' ').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB]/g,'');
  s=nl?s.replace(/\n{3,}/g,'\n\n'):s.replace(/\n/g,' ');return s.trim().slice(0,n).replace(/[\uD800-\uDBFF]$/,'')};
const FBID=/^fb\|\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z\|[a-z0-9]{4,12}$/;
const hex=a=>[...new Uint8Array(a)].map(x=>x.toString(16).padStart(2,'0')).join('');
// ---------- ทำเนียบนักสืบ (leaderboard.js) ----------
// แต้มคิดที่นี่จาก LBP เสมอ ไม่เชื่อตัวเลขจากเครื่องผู้เล่น · ตอนจบดีที่สุด 50 ตอนจบดีอื่น 25 ตอนจบอื่น 10 นับแต่ละแบบครั้งเดียว
// อัปเดตได้ 20 ครั้งต่อชั่วโมง ต่อเครื่องและต่อไอพี · รับตอนจบใหม่ไม่เกิน 25 ต่อครั้ง 60 ต่อวันต่อเครื่อง (เกินนั้นทิ้งและนับ c|<วัน>|lb|capped) · เปลี่ยนชื่อ 3 ครั้งต่อวัน
const LBL={hr:3600e3,nHr:20,perUp:25,perDay:60,ren:3,top:50};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const LBB=Object.fromEntries(Object.keys(LBP).map(ep=>[ep,Object.keys(LBP[ep]).find(x=>LBP[ep][x]===50)]));
const lbTitle=s=>{let t=LBT[0][1];for(const x of LBT)if(s>=x[0])t=x[1];return t};
const lbScore=e=>{let s=0,k=0,b=0;for(const ep of Object.keys(LBP)){const a=own(e,ep)&&Array.isArray(e[ep])?e[ep]:[];for(const x of a)if(own(LBP[ep],x)){s+=LBP[ep][x];k++}if(a.includes(LBB[ep]))b++}return {s,k,b}};
// ตอนจบจากเครื่องผู้เล่น: เฉพาะตอนและรหัสตอนจบที่มีในตาราง ไม่ซ้ำ ที่เหลือทิ้ง
const lbEnds=e=>{const o={};if(!e||typeof e!=='object'||Array.isArray(e))return o;
  for(const ep of Object.keys(LBP)){const a=own(e,ep)?e[ep]:null;if(!Array.isArray(a))continue;const r=[];for(const x of a.slice(0,60))if(typeof x==='string'&&own(LBP[ep],x)&&!r.includes(x))r.push(x);if(r.length)o[ep]=r}return o};
// ---------- ชื่อในทำเนียบ: 2–20 ตัว ไทย อังกฤษ ตัวเลข เว้นวรรค . _ - (leaderboard.js ตรวจกฎเดียวกันก่อนส่ง ยกเว้นรายการคำต้องห้าม) ----------
const lbNorm=s=>String(s==null?'':s).replace(/[\u0000-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g,'').replace(/\s+/g,' ').trim();
const LBURL=/https?:|:\/\/|www\.|\.(com|net|org|info|biz|xyz|io|gg|ly|link|shop|site|online|club|asia|co\.th|in\.th|ac\.th|go\.th|or\.th)(?![a-z])/i;
// คำต้องห้าม: แก้ได้ที่นี่ที่เดียว (ไม่อยู่ในไฟล์ของเกม ผู้เล่นเห็นแค่ "ชื่อนี้ใช้ไม่ได้ ลองตั้งชื่อเล่นอื่น" ไม่บอกว่าติดคำไหน)
// เทียบแบบมีอยู่ในชื่อ (substring) หลังทำให้เป็นรูปเดียวกันทั้งสองฝั่ง: ตัวเล็ก ตัดเว้นวรรค . _ - ตัดวรรณยุกต์ ไม้ไต่คู้ การันต์
// แทนตัวเลขและ @ ที่ใช้แทนตัวอักษร (0→o 1→i หรือ l 3→e 4→a 5→s @→a) และยุบตัวอักษรซ้ำติดกัน (fuuuck → fuck, เหี้ยยย → เหี้ย)
// คำที่มีตัวเลข (เช่น 112 ร.10) เทียบกับรูปที่ยังเก็บตัวเลขไว้ (เลขไทยเป็นเลขอารบิก) และไม่ยุบตัวซ้ำ · ขึ้นต้นด้วย = : เทียบแบบนั้นเหมือนกัน (เช่น xxx ที่ยุบแล้วเหลือ x)
// ขึ้นต้นด้วย w: : ต้องเป็นต้นคำ (ufa168 ufabet ติด แต่ Mufasa ไม่ติด)
// ตั้งใจไม่ใส่เพราะชนชื่อเล่นหรือคำทั่วไป (บันทึกใน CLAUDE.md ด้วย): ไอซ์ ตู่ ป้อม แม้ว (ตัดวรรณยุกต์แล้วเป็น แมว) กู หี สัด ร่าน แม่ง ควาย โป๊ ทรง นายก พรรค หวย
// king queen prince princess royal ice meth bet sex ass fuk hee และชื่อจริงทั่วไปอย่าง ณัฐพงษ์
const LBBLOCK=[
  // คำหยาบ ภาษาไทย
  'ควย','เหี้ย','เย็ด','สัส','ไอ้สัตว์','อีสัตว์','หน้าหี','แตด','ส้นตีน','ระยำ','จัญไร','ชาติหมา','ดอกทอง','อีดอก','กะหรี่','มึง','เงี่ยน','อีควาย','ไอ้ควาย','ขี้ข้า','เสือก','ไอ้สัด','อีสัด','อีหี',
  // คำหยาบ ภาษาอังกฤษ
  'fuck','shit','bitch','cunt','dick','pussy','porn','asshole','bastard','whore','slut','nigger','nigga','faggot','kuy','=xxx',
  // สถาบันพระมหากษัตริย์และราชวงศ์ (คำเรียก ราชาศัพท์ พระนาม และคำล้อที่ใช้กันในเน็ต)
  'ในหลวง','พ่อหลวง','เจ้าฟ้า','พระราชา','ราชวงศ์','กษัตริย์','ราชินี','รัชกาล','พระองค์','เสด็จ','สถาบัน','ล้มเจ้า','ทรงเอ','ทรงพระเจริญ','ภูมิพล','วชิราลงกรณ์','สิริกิติ์','สุทิดา','พัชรกิติยาภา',
  'ร10','ร9','112','rama10','=ramax','vajiralongkorn','bhumibol','monarchy','royalist',
  // การเมือง: พรรค นักการเมือง คำด่าและคำขวัญทุกฝ่าย (ไม่ตัดสินฝ่าย แค่ไม่ให้ทำเนียบมีเรื่องการเมือง)
  'เพื่อไทย','ก้าวไกล','อนาคตใหม่','พรรคประชาชน','ภูมิใจไทย','พลังประชารัฐ','รวมไทยสร้างชาติ','ประชาธิปัตย์','ไทยสร้างไทย','ชาติไทยพัฒนา','กล้าธรรม','ไทยรักษาชาติ',
  'ทักษิณ','ยิ่งลักษณ์','แพทองธาร','อุ๊งอิ๊ง','เศรษฐา','ประยุทธ์','ประวิตร','ลุงตู่','ไอ้ตู่','ลุงป้อม','พิธา','ธนาธร','อนุทิน','อภิสิทธิ์','นายกรัฐมนตรี','รัฐประหาร','เผด็จการ',
  'สลิ่ม','ควายแดง','สามกีบ','ด้อมส้ม','ติ่งส้ม','ชังชาติ','เสื้อแดง','เสื้อเหลือง','กปปส','นปช','คณะราษฎร','สามนิ้ว',
  'thaksin','yingluck','paetongtarn','srettha','prayut','prayuth','prawit','thanathorn','anutin','abhisit','pheuthai','moveforward','peoplesparty',
  // การพนันออนไลน์
  'บาคาร่า','สล็อต','พนัน','แทงบอล','แทงหวย','หวยออนไลน์','คาสิโน','เว็บตรง','ฝากถอน','เครดิตฟรี','baccarat','slot','casino','betflix','sbobet','xbet','w:ufa','w:lsm',
  // ยาเสพติด
  'ยาบ้า','ยาไอซ์','ขายไอซ์','ไอซ์ขาย','ขายยา','กัญชาขาย','ขายกัญชา','เฮโรอีน','โคเคน','ยาเค','cocaine','heroin','ketamine','methamphetamine',
  // บริการทางเพศ
  'ไซด์ไลน์','รับงาน','ขายตัว','เด็กเอ็น','คลิปหลุด','หนังโป๊','sideline','onlyfans','escort',
  // โฆษณาไอดีไลน์และช่องทางติดต่อ
  'ไอดีไลน์','ไลน์ไอดี','แอดไลน์','ทักไลน์','idline','lineid','addline'];
const lbPlain=s=>String(s).toLowerCase().replace(/[\u0E50-\u0E59]/g,c=>String(c.charCodeAt(0)-0x0E50)).replace(/[\s._-]+/g,'').replace(/[\u0E47-\u0E4E]/g,'');
const LBSW={'0':'o','3':'e','4':'a','5':'s','@':'a'};
const lbFold=(s,one)=>lbPlain(s).replace(/[01345@]/g,c=>c==='1'?one:LBSW[c]).replace(/(.)\1+/g,'$1');
const LBRULES=LBBLOCK.map(t=>t.startsWith('w:')?{w:lbPlain(t.slice(2))}:t.startsWith('=')||/\d/.test(t)?{p:lbPlain(t.replace(/^=/,''))}:{f:lbFold(t,'i')});
function lbRude(x){const p=lbPlain(x),f=[lbFold(x,'i'),lbFold(x,'l')],w=String(x).toLowerCase().split(/[^a-z\u0E00-\u0E7F]+/).filter(Boolean).map(lbPlain);
  return LBRULES.some(r=>r.p?p.includes(r.p):r.w?w.some(t=>t.startsWith(r.w)):f.some(y=>y.includes(r.f)))}
function lbWhy(x){if(x.length<2||x.length>20)return 'len';if(/[^\s@]+@[^\s@]+\.[^\s@]+/.test(x))return 'email';if(LBURL.test(x))return 'url';if(x.includes('@'))return 'at';
  if((x.match(/[0-9\u0E50-\u0E59]/g)||[]).length>=6)return 'phone';if(/[^\u0E00-\u0E7FA-Za-z0-9 ._-]/.test(x))return 'chars';if(lbRude(x))return 'rude';return ''}
// ---------- บัญชีผู้เล่น (account.js) · ชื่อ: กฎเดียวกับ okName ใน account.js ----------
const ACN=/^[a-z0-9\u0E01-\u0E3A\u0E40-\u0E4E_.-]{3,20}$/,ACK=/^dormcase[a-z0-9_]{0,32}$/,ACX=/^dormcase_(acc|accm|iab|mute|supd|sup_ck|probe)$/;
const ACL={keys:80,val:600e3,total:4e6,body:2e6,tk:10,life:365*864e5,win:15*60e3,fails:10,ip:{reg:[20,60],login:[60,400]}};
const accHash=async(salt,x)=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+'|'+x)));
const accRnd=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const accSame=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const accRc=()=>'GK-'+supNew().slice(3),accRcN=x=>{const s=String(x||'').slice(0,40).toUpperCase().replace(/[^A-Z0-9]/g,'');return s.length===14&&s.startsWith('GK')?s.slice(2):s.length===12?s:''};
const lbCmp=(a,b)=>b.s-a.s||a.t-b.t||a.c-b.c;
// ---------- ผู้สนับสนุน (support.js) ----------
// รหัส JR-XXXX-XXXX-XXXX จากตัวอักษร 31 ตัว (ไม่มี 0 O 1 I L) สุ่ม 12 ตัว = ราว 59 บิต · ใช้ได้ไม่เกิน 5 เครื่อง
// ส่งข้อมูลโอน: เครื่องละ 5 ครั้งต่อ 10 นาที 20 ต่อวัน (ไอพี 15 และ 60) · ใส่รหัสผิด: เครื่องละ 8 ครั้งต่อ 10 นาที 30 ต่อวัน (ไอพี 30 และ 100)
const SUPA='23456789ABCDEFGHJKMNPQRSTUVWXYZ',SUPDEV=5,PRICE=49,SUPSTAT=['new','ok','no'];
const SUPLIM={s:{win:600e3,n:5,day:20,ipn:15,ipday:60},c:{win:600e3,n:8,day:30,ipn:30,ipday:100}};
const supNew=()=>{let s='';while(s.length<12)for(const b of crypto.getRandomValues(new Uint8Array(24)))if(b<248&&s.length<12)s+=SUPA[b%31];return 'JR-'+s.slice(0,4)+'-'+s.slice(4,8)+'-'+s.slice(8)};
const supNorm=x=>{if(typeof x!=='string'||x.length>40)return '';let s=x.toUpperCase().replace(/[^A-Z0-9]/g,'');if(s.length===14&&s.startsWith('JR'))s=s.slice(2);
  return /^[2-9A-HJKMNP-Z]{12}$/.test(s)?'JR-'+s.slice(0,4)+'-'+s.slice(4,8)+'-'+s.slice(8):''};
export class Stats{constructor(state){this.st=state.storage;this.lbc=null}
  async inc(k){await this.st.put(k,((await this.st.get(k))||0)+1)}
  async once(k){if(await this.st.get(k))return false;await this.st.put(k,1);return true}
  // เกลือของวัน: สุ่มใหม่ทุกวัน (เวลาไทย) แล้วลบตัวนับส่งข้อความของวันก่อน ไอพีเก็บเป็นแฮชที่ใช้ได้แค่วันเดียว
  async ipHash(ip,day){if(!ip)return '';let s=await this.st.get('m|fbsalt');
    if(!s||s.d!==day){s={d:day,v:hex(crypto.getRandomValues(new Uint8Array(16)))};await this.st.put('m|fbsalt',s);
      const old=[...(await this.st.list({prefix:'l|'})).keys()].filter(k=>!k.startsWith('l|'+day+'|'));for(let i=0;i<old.length;i+=128)await this.st.delete(old.slice(i,i+128))}
    return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s.v+'|'+ip))).slice(0,20)}
  async fb(b,ip){const now=Date.now(),day=DAY(),uid=clean(b.u,24),t=typeof b.t==='string'?b.t:'';
    if(uid.length<8)return [{ok:false,why:'bad'},400];if(!FBT.includes(t))return [{ok:false,why:'topic'},400];
    const r=b.r==null||b.r===''?0:num(b.r,0,4),x=txt(b.x,600,1),c=txt(b.c,80,0);
    if(t==='rating'?!r:(x.replace(/\s/g,'').length<3&&!r))return [{ok:false,why:'empty'},400];
    const ih=await this.ipHash(String(ip||'').slice(0,64),day),who=['l|'+day+'|u|'+uid].concat(ih?['l|'+day+'|i|'+ih]:[]),seen=[];
    for(const k of who){const a=((await this.st.get(k))||[]).filter(x=>typeof x==='number');seen.push(a);
      if(a.length>=LIM.nDay||a.filter(x=>now-x<LIM.win).length>=LIM.nWin)return [{ok:false,why:'rate'},429]}
    for(let i=0;i<who.length;i++)await this.st.put(who[i],seen[i].concat(now).slice(-LIM.nDay));
    const en=(Array.isArray(b.ends)?b.ends:[]).map(x=>clean(x,16)).filter(Boolean).slice(0,20);
    const m={ts:new Date(now).toISOString(),day,t,r,x,c,u:uid,ep:clean(b.ep,8),dy:num(b.day,0,99),hr:num(b.hr,0,999),go:b.go?1:0,en,dn:b.done?1:0,e:clean(b.end,16),
      sw:num(b.sw,0,9999),dv:FBD.includes(b.dev)?b.dev:'',ap:FBA.includes(b.app)?b.app:'',rd:0};
    const id='fb|'+m.ts+'|'+hex(crypto.getRandomValues(new Uint8Array(4)));await this.st.put(id,m);return [{ok:true},200]}
  // สรุปข้อความสำหรับหน้าสถิติ: ใหม่สุด 200 ข้อความตามตัวกรอง (ยังไม่อ่านขึ้นก่อน) จำนวนตามหัวข้อ และคะแนน (เครื่องละหนึ่งเสียงต่อตอน ใช้ครั้งล่าสุด)
  async fbAll(f){const all=[...(await this.st.list({prefix:'fb|',reverse:true}))].map(([id,v])=>({...v,id}));
    const topics=Object.create(null),rate=Object.create(null),voted=Object.create(null),us=new Set();let unread=0;
    const TX=m=>!!(m.x||m.c);let typed=0;
    for(const m of all){topics[m.t]=(topics[m.t]||0)+1;if(TX(m)){typed++;if(!m.rd)unread++}us.add(m.u);
      if(m.r>=1&&m.r<=4){const k=m.u+'|'+m.ep;if(!voted[k]){voted[k]=1;for(const e of ['all',m.ep||'-']){(rate[e]=rate[e]||[0,0,0,0,0])[m.r]++}}}}
    const pick=all.filter(m=>!f||(f==='unread'?!m.rd&&TX(m):m.t===f));pick.sort((a,b)=>(TX(a)?0:2)+(a.rd?1:0)-(TX(b)?0:2)-(b.rd?1:0));
    return {n:all.length,typed,unread,devs:us.size,topics,rate,shown:pick.length,list:pick.slice(0,200)}}
  // ---------- ทำเนียบนักสืบ ----------
  // ทุกรายการเรียงแล้ว (แต้มมากก่อน แต้มเท่ากัน: ถึงแต้มนั้นก่อนขึ้นก่อน) เก็บไว้ในหน่วยความจำจนกว่าจะมีการเขียน
  async lbAll(){if(this.lbc)return this.lbc;const a=[...(await this.st.list({prefix:'lb|'}))].map(([k,v])=>({...v,u:k.slice(3)}));a.sort(lbCmp);
    const m=Object.create(null);for(const x of a)m[x.u]=x;this.lbc={a,m};return this.lbc}
  async lbTag(uid){return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('lbtag|'+uid))).slice(0,4)}
  // คนแรกที่ได้ตอนจบดีที่สุดของแต่ละตอน: คนที่ถูกซ่อนหรือถูกลบ ส่งต่อให้คนถัดไป (เวลาที่เห็นตอนจบนั้นครั้งแรกใน bt) หรือไม่มีเลย
  async lbFix(eps){this.lbc=null;const {a}=await this.lbAll();
    for(const ep of eps){let w=null;for(const x of a)if(!x.h&&x.bt&&x.bt[ep]&&(!w||x.bt[ep]<w.bt[ep]))w=x;
      if(w)await this.st.put('lbf|'+ep,{u:w.u,n:w.n,t:w.bt[ep]});else await this.st.delete('lbf|'+ep)}}
  async lbView(uid){let {a,m}=await this.lbAll();const key=n=>String(n).toLowerCase(),fs=[];
    for(const ep of Object.keys(LBP)){let f=await this.st.get('lbf|'+ep);if(f&&(!m[f.u]||m[f.u].h)){await this.lbFix([ep]);({a,m}=await this.lbAll());f=await this.st.get('lbf|'+ep)}fs.push([ep,f])}
    const vis=a.filter(x=>!x.h),cnt=Object.create(null);for(const x of vis)cnt[key(x.n)]=(cnt[key(x.n)]||0)+1;
    const tag=x=>cnt[key(x.n)]>1?x.g:'';
    const row=x=>{const sc=lbScore(x.e||{});return {n:x.n,g:tag(x),s:x.s,ti:lbTitle(x.s),k:sc.k,b:sc.b,me:uid&&x.u===uid?1:0}};
    const first=fs.map(([ep,f])=>{const x=f&&m[f.u];return x&&!x.h?{ep,n:x.n,g:tag(x),t:f.t,me:x.u===uid?1:0}:{ep}});
    const x=uid&&m[uid];let me=null;if(x){const sc=lbScore(x.e||{});me={n:x.n,g:tag(x),s:x.s,ti:lbTitle(x.s),k:sc.k,b:sc.b,h:x.h?1:0,rank:x.h?0:vis.indexOf(x)+1}}
    return {top:vis.slice(0,LBL.top).map(row),first,me,total:vis.length}}
  async lb(b,ip){const now=Date.now(),day=DAY(),uid=clean(b.u,24);
    if(uid.length<8||b.v!==1)return [{ok:false,why:'bad'},400];
    const key='lb|'+uid,old=await this.st.get(key),sign=b.sign===1||b.sign===true;
    if(!old&&!sign)return [{ok:false,why:'gone'},404];
    const ih=await this.ipHash(String(ip||'').slice(0,64),day),who=['l|'+day+'|lu|'+uid].concat(ih?['l|'+day+'|li|'+ih]:[]),seen=[];
    for(const k of who){const a=((await this.st.get(k))||[]).filter(x=>typeof x==='number'&&now-x<LBL.hr);seen.push(a);if(a.length>=LBL.nHr)return [{ok:false,why:'rate'},429]}
    for(let i=0;i<who.length;i++)await this.st.put(who[i],seen[i].concat(now).slice(-LBL.nHr));
    let n=old?old.n:'',ren=0;
    if(sign){const nn=lbNorm(b.n),w=lbWhy(nn);if(w)return [{ok:false,why:w},400];
      if(old&&nn!==old.n){const rk='l|'+day+'|lr|'+uid,rc=(await this.st.get(rk))||0;if(rc>=LBL.ren)return [{ok:false,why:'rename'},429];await this.st.put(rk,rc+1);ren=1}
      n=nn}
    // รวมกับที่เก็บไว้ เพิ่มได้อย่างเดียว ไม่ลบ · เพดานตอนจบใหม่ต่อครั้งและต่อวัน
    const inc=lbEnds(b.e),e=old&&old.e?old.e:{},ek='l|'+day+'|le|'+uid,today=(await this.st.get(ek))||0,room=Math.max(0,Math.min(LBL.perUp,LBL.perDay-today));let added=0,capped=0;
    for(const ep of Object.keys(LBP))for(const x of inc[ep]||[]){if((e[ep]||[]).includes(x))continue;if(added>=room){capped=1;continue}(e[ep]=e[ep]||[]).push(x);added++}
    if(added)await this.st.put(ek,today+added);if(capped)await this.inc('c|'+day+'|lb|capped');
    const sc=lbScore(e),bt=old&&old.bt?old.bt:{},nb=[];
    for(const ep of Object.keys(LBP))if((e[ep]||[]).includes(LBB[ep])&&!bt[ep]){bt[ep]=now;nb.push(ep)}
    const ent={n,s:sc.s,e,t:old?(sc.s>old.s?now:old.t):now,c:old?old.c:now,h:old&&old.h?1:0,g:old&&old.g?old.g:await this.lbTag(uid),bt};
    await this.st.put(key,ent);this.lbc=null;
    if(!ent.h){for(const ep of nb)if(!(await this.st.get('lbf|'+ep)))await this.st.put('lbf|'+ep,{u:uid,n,t:now});
      if(ren)for(const ep of Object.keys(LBP)){const f=await this.st.get('lbf|'+ep);if(f&&f.u===uid)await this.st.put('lbf|'+ep,{...f,n})}}
    return [{ok:true,added,capped,...await this.lbView(uid)},200]}
  // ---------- ผู้สนับสนุน ----------
  // คืน null เมื่อเกินเพดาน ไม่งั้นคืนฟังก์ชันสำหรับจดว่าใช้ไปหนึ่งครั้ง
  async supLimit(kind,uid,ih,day){const L=SUPLIM[kind],now=Date.now(),seen=[];
    for(const [k,n,d] of [['l|'+day+'|s'+kind+'u|'+uid,L.n,L.day]].concat(ih?[['l|'+day+'|s'+kind+'i|'+ih,L.ipn,L.ipday]]:[])){
      const a=((await this.st.get(k))||[]).filter(x=>typeof x==='number');if(a.length>=d||a.filter(x=>now-x<L.win).length>=n)return null;seen.push([k,a,d])}
    return async()=>{for(const [k,a,d] of seen)await this.st.put(k,a.concat(now).slice(-d))}}
  async sup(b,ip){const now=new Date(Date.now()).toISOString(),day=DAY(),uid=typeof b.u==='string'?clean(b.u,24):'',bad=(why,s)=>[{ok:false,why},s||400];
    if(uid.length<8||!['send','code','check'].includes(b.a))return bad('bad');
    // แฮชไอพีก่อนอ่านรายการ: หลังจากนี้มีแต่การอ่านเขียนที่เก็บ คำขอสองตัวจึงไม่สอดกันกลางทาง
    const ih=b.a==='check'?'':await this.ipHash(String(ip||'').slice(0,64),day),c=supNorm(b.c),x=c?await this.st.get('sup|'+c):undefined,mine=!!x&&x.devs.includes(uid);
    // เช็กสถานะ: ตอบเฉพาะเครื่องที่ผูกกับรหัสแล้ว คนอื่นได้ invalid เสมอ จึงใช้เดารหัสไม่ได้
    if(b.a==='check')return mine?[{ok:true,s:x.st},200]:bad('invalid',404);
    if(b.a==='code'){const hit=await this.supLimit('c',uid,ih,day);if(!hit)return bad('rate',429);
      if(!x||(!mine&&x.devs.length>=SUPDEV)){await hit();return bad('invalid',404)}
      if(!mine){x.devs.push(uid);await this.st.put('sup|'+c,x)}return [{ok:true,c,s:x.st},200]}
    const tm=typeof b.tm==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(b.tm)?b.tm:'',ref=typeof b.ref==='string'&&/^[0-9]{4}$/.test(b.ref)?b.ref:'';
    if(!tm)return bad('time');if(!ref)return bad('ref');if(b.note!=null&&typeof b.note!=='string')return bad('bad');
    const note=txt(b.note,80,0),hit=await this.supLimit('s',uid,ih,day);if(!hit)return bad('rate',429);await hit();
    // เครื่องหนึ่งมีรายการรอตรวจได้รายการเดียว: ส่งซ้ำ = แก้รายการเดิม (รหัสเดิม) · รายการที่ไม่พบยอดกลับเป็นรอตรวจ · ยืนยันแล้วไม่แตะ
    let e=mine?x:null;if(!e){const m=await this.st.get('supu|'+uid);if(m)e=await this.st.get('sup|'+m)||null}
    if(e&&e.st==='ok')return [{ok:true,c:e.c,s:'ok'},200];
    if(e){Object.assign(e,{tm,ref,note,at:now});if(e.st==='no'){e.st='new';e.dt=''}}
    else{let code=supNew();while(await this.st.get('sup|'+code))code=supNew();
      e={c:code,u:uid,st:'new',ts:now,at:now,tm,ref,note,devs:[uid],dt:'',nn:0};await this.st.put('supu|'+uid,code)}
    await this.st.put('sup|'+e.c,e);return [{ok:true,c:e.c,s:e.st},200]}
  async supSet(id,v){const c=supNorm(id);if(!c||!SUPSTAT.includes(v))return 400;const x=await this.st.get('sup|'+c);if(!x)return 404;
    if(v!==x.st){if(v==='no')x.nn=(x.nn||0)+1;else if(x.st==='no'&&v==='new')x.nn=Math.max(0,(x.nn||0)-1);x.st=v;x.dt=v==='new'?'':new Date(Date.now()).toISOString();await this.st.put('sup|'+c,x)}return 200}
  async supAdmin(){const a=[...(await this.st.list({prefix:'sup|'})).values()],n={new:0,ok:0,no:0};for(const x of a)n[x.st]++;
    const by=k=>(p,q)=>String(q[k]).localeCompare(String(p[k])),wait=a.filter(x=>x.st==='new').sort(by('at')),done=a.filter(x=>x.st!=='new').sort(by('dt'));
    return {n,wait:wait.slice(0,200),done:done.slice(0,200),more:Math.max(0,wait.length-200)+Math.max(0,done.length-200)}}
  // ---------- บัญชี: อ็อบเจกต์ main เก็บเพดานต่อไอพีและจำนวนบัญชี ที่เหลืออยู่ในอ็อบเจกต์ของบัญชีนั้น ----------
  async accGate(b,ip){const L=ACL.ip[b.g],day=DAY(),now=Date.now(),ih=await this.ipHash(String(ip||'').slice(0,64),day);if(!L)return false;if(!ih)return true;
    const k='l|'+day+'|a'+b.g[0]+'|'+ih,a=((await this.st.get(k))||[]).filter(x=>typeof x==='number');if(a.length>=L[1]||a.filter(x=>now-x<ACL.win).length>=L[0])return false;await this.st.put(k,a.concat(now));return true}
  async accTicket(){const t=accRnd(32),h=await accHash('t',t),now=Date.now(),a=((await this.st.get('tk'))||[]).filter(x=>now-x.ts<ACL.life);a.push({h,ts:now});await this.st.put('tk',a.slice(-ACL.tk));return t}
  async acc(b){const bad=(why,s)=>[{ok:false,why},s||400],hx=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x),now=Date.now();
    if(b.a==='reg'){if(!hx(b.k))return bad('server');const s=accRnd(16),rs=accRnd(16),rc=accRc(),h=await accHash(s,b.k),rh=await accHash(rs,accRcN(rc));
      if(await this.st.get('a'))return bad('taken',409);await this.st.put('a',{n:b.n,s,h,rs,rh,ts:now});return [{ok:true,t:await this.accTicket(),rc},200]}
    const A=await this.st.get('a');if(!A)return bad(b.t?'auth':'bad',401);
    // รหัสผ่านหรือรหัสกู้: จองครั้งที่ผิดไว้ก่อนตรวจ ถูกแล้วค่อยล้าง คำขอพร้อมกันหลายตัวจึงเดาเกินเพดานไม่ได้
    const guard=async f=>{const fl=((await this.st.get('fl'))||[]).filter(x=>now-x<ACL.win);if(fl.length>=ACL.fails)return 'rate';fl.push(now);await this.st.put('fl',fl);if(!await f())return 'bad';await this.st.delete('fl');return ''};
    if(b.a==='login'){const w=await guard(async()=>hx(b.k)&&accSame(await accHash(A.s,b.k),A.h));if(w)return bad(w,w==='rate'?429:401);return [{ok:true,t:await this.accTicket()},200]}
    if(b.a==='recover'){if(!hx(b.k))return bad('server');const c=accRcN(b.rc),w=await guard(async()=>!!c&&accSame(await accHash(A.rs,c),A.rh));if(w)return bad(w,w==='rate'?429:401);
      const s=accRnd(16),rs=accRnd(16),rc=accRc(),h=await accHash(s,b.k),rh=await accHash(rs,accRcN(rc));await this.st.put('a',{...A,s,h,rs,rh});await this.st.put('tk',[]);return [{ok:true,t:await this.accTicket(),rc},200]}
    const th=await accHash('t',typeof b.t==='string'?b.t.slice(0,80):''),tk=(await this.st.get('tk'))||[],T=tk.find(x=>x.h===th&&now-x.ts<ACL.life);if(!T)return bad('auth',401);
    if(b.a==='logout'){await this.st.put('tk',tk.filter(x=>x!==T));return [{ok:true},200]}
    if(b.a==='del'||b.a==='newrc'){const w=await guard(async()=>hx(b.k)&&accSame(await accHash(A.s,b.k),A.h));if(w)return bad(w,w==='rate'?429:403);
      if(b.a==='del'){await this.st.deleteAll();return [{ok:true},200]}
      const rs=accRnd(16),rc=accRc(),rh=await accHash(rs,accRcN(rc));await this.st.put('a',{...A,rs,rh});return [{ok:true,rc},200]}
    if(b.a!=='sync')return bad('bad');
    if(!this.sy||now-this.sy[0]>60e3)this.sy=[now,0];if(++this.sy[1]>90)return bad('rate',429);
    const have=b.have&&typeof b.have==='object'&&!Array.isArray(b.have)?b.have:{},P=Array.isArray(b.put)?b.put:[];
    if(P.length>ACL.keys||P.some(p=>!p||typeof p.k!=='string'||!ACK.test(p.k)||ACX.test(p.k)||!(p.v===null||typeof p.v==='string')))return bad('bad');
    if(now-T.ts>864e5){T.ts=now;await this.st.put('tk',tk)}
    const ix={...((await this.st.get('ix'))||{})},ok2={},w={};let dirty=0;
    for(const p of P){const c=own(ix,p.k)?ix[p.k]:null,r=c?c[0]:0;
      if(c&&(Number(p.r)||0)!==r){const v=((await this.st.get('d|'+p.k))||{v:null}).v;if(v===p.v)ok2[p.k]=r;continue}
      const n=p.v===null?0:new TextEncoder().encode(p.v).length;if(n>ACL.val)return bad('full',413);ix[p.k]=[r+1,n];w[p.k]=p.v;ok2[p.k]=r+1;dirty=1}
    if(Object.keys(ix).length>ACL.keys||Object.values(ix).reduce((s,x)=>s+x[1],0)>ACL.total)return bad('full',413);
    // เขียนทุกค่าต่อกันโดยไม่รออย่างอื่นคั่น ที่เก็บรวมเป็นครั้งเดียว: ได้ครบหรือไม่ได้เลย
    if(dirty)await Promise.all([...Object.keys(w).map(k=>this.st.put('d|'+k,{v:w[k]})),this.st.put('ix',ix)]);
    const ch=[];for(const k of Object.keys(ix))if(!own(ok2,k)&&(own(have,k)?Number(have[k])||0:0)!==ix[k][0])ch.push({k,r:ix[k][0],v:((await this.st.get('d|'+k))||{v:null}).v});
    return [{ok:true,ok2,ch},200]}
  // หน้าสถิติ: 50 อันดับแรก (รวมที่ซ่อน) คนแรกที่ได้ตอนจบดีที่สุด และทุกชื่อที่ซ่อนอยู่
  async lbAdmin(){const {a}=await this.lbAll(),hid=a.filter(x=>x.h),fu=new Set();for(const ep of Object.keys(LBP)){const f=await this.st.get('lbf|'+ep);if(f)fu.add(f.u)}
    let r=0;const rank=new Map();for(const x of a)if(!x.h)rank.set(x.u,++r);
    const pick=[...new Set([...a.slice(0,LBL.top),...a.filter(x=>fu.has(x.u)),...hid])];
    return {n:a.length,hidden:hid.length,list:pick.map(x=>{const sc=lbScore(x.e||{});return {u:x.u,n:x.n,g:x.g,s:x.s,k:sc.k,b:sc.b,c:x.c,t:x.t,h:x.h?1:0,r:rank.get(x.u)||0,f:fu.has(x.u)?1:0}})}}
  async fetch(req){const u=new URL(req.url);let b={};
    if(req.method==='POST'){const bad=()=>u.pathname==='/fb'||u.pathname==='/lb'||u.pathname==='/sup'?J({ok:false,why:'bad'},400):new Response('bad',{status:400});try{b=await req.json()}catch(e){return bad()}if(!b||typeof b!=='object'||Array.isArray(b))return bad()}
    if(u.pathname==='/accgate')return J({ok:await this.accGate(b,req.headers.get('x-ip'))});
    if(u.pathname==='/accinc'){await this.inc('c|all|acc|'+(b.g==='del'?'del':'reg'));return J({ok:true})}
    if(u.pathname==='/acc'){const [o,s]=await this.acc(b);return J(o,s)}
    if(u.pathname==='/fb'){if(req.method!=='POST')return J({ok:false,why:'bad'},405);const [o,s]=await this.fb(b,req.headers.get('x-ip'));return J(o,s)}
    if(u.pathname==='/lb'){if(req.method==='POST'){const [o,s]=await this.lb(b,req.headers.get('x-ip'));return J(o,s)}return J({ok:true,...await this.lbView(clean(u.searchParams.get('u'),24))})}
    if(u.pathname==='/sup'){if(req.method!=='POST')return J({ok:false,why:'bad'},405);const [o,s]=await this.sup(b,req.headers.get('x-ip'));return J(o,s)}
    if(u.pathname==='/supset'){const s=await this.supSet(b.id,b.v);return J({ok:s===200},s)}
    if(u.pathname==='/lbhide'||u.pathname==='/lbdel'){const uid=clean(b.id,24),x=uid.length>=8&&await this.st.get('lb|'+uid);if(!x)return J({ok:false},404);
      if(u.pathname==='/lbdel')await this.st.delete('lb|'+uid);else await this.st.put('lb|'+uid,{...x,h:b.v===0?0:1});await this.lbFix(Object.keys(LBP));return J({ok:true})}
    if(u.pathname==='/fbdel'||u.pathname==='/fbread'){const id=String(b.id||'');if(!FBID.test(id))return J({ok:false},400);const m=await this.st.get(id);if(!m)return J({ok:false},404);
      if(u.pathname==='/fbdel')await this.st.delete(id);else await this.st.put(id,{...m,rd:b.v===0?0:1});return J({ok:true})}
    if(u.pathname==='/hit'){const day=DAY(),ev=clean(b.e,8),d=clean(b.d,40),uid=clean(b.u,24);
      if(!EVS.includes(ev)||uid.length<8||(ev==='sf'&&!/^(see|open|gate|end|buy)\.[a-z0-9]{1,16}(\.[a-z0-9]{1,16})?$/.test(d)))return new Response('bad',{status:400});
      await this.inc('c|'+day+'|'+ev+'|'+d);
      if(ev==='visit'){if(await this.once('u|'+day+'|'+uid))await this.inc('c|'+day+'|uniq|');
        if(!(await this.st.get('p|'+uid))){await this.st.put('p|'+uid,day);await this.inc('c|'+day+'|new|');await this.inc('c|all|players|')}}
      if(ev==='start'&&await this.once('s|'+d+'|'+uid))await this.inc('c|all|played|'+d);
      // เครื่องที่ไปถึงวันนั้นของตอน และเครื่องที่จบตอน (นับเครื่องละครั้ง) ใช้ทำกรวยรายตอน
      if(ev==='day'&&d&&await this.once('r|'+d+'|'+uid)){await this.inc('c|all|reach|'+d);if(!(await this.st.get('m|since')))await this.st.put('m|since',day)}
      if(ev==='end'){const ep=d.split('.')[0];if(ep&&await this.once('f|'+ep+'|'+uid)){await this.inc('c|all|fin|'+ep);if(!(await this.st.get('m|since')))await this.st.put('m|since',day)}}
      // แฟ้มลับ: นับเครื่องละครั้งต่อเหตุ ใช้ทำกรวย
      if(ev==='sf'&&await this.once('sf|'+d+'|'+uid))await this.inc('c|all|sf|'+d);
      return new Response('ok')}
    const o={};for(const [k,v] of await this.st.list({prefix:'c|'}))o[k.slice(2)]=v;
    return J({c:o,since:(await this.st.get('m|since'))||'',fb:await this.fbAll(u.searchParams.get('fb')||''),lb:await this.lbAdmin(),sup:await this.supAdmin()})}}
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// ส่วน "ข้อความจากผู้เล่น": ทุกช่องที่ผู้เล่นพิมพ์หรือส่งมาผ่าน esc() · ตัวกรองเป็นลิงก์ ลบและอ่านแล้วเป็นฟอร์ม POST ไม่ต้องใช้ JS
const nm=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:k;
const thTime=iso=>{const d=new Date(Date.parse(iso)+7*3600e3);return isNaN(d)?'':d.toISOString().slice(0,16).replace('T',' ')};
const DVN={ios:'iOS',android:'Android',desktop:'คอมพิวเตอร์'},APN={facebook:'แอป Facebook',line:'แอป LINE',messenger:'แอป Messenger',other:'แอปอื่น'};
function fbSec(F,key,f){F=F||{n:0,unread:0,devs:0,topics:{},rate:{},shown:0,list:[]};const q=x=>'/stats?k='+encodeURIComponent(key)+(x?'&amp;fb='+encodeURIComponent(x):'')+'#fb';
  const tab=(x,l,n)=>`<a class="fbf${f===x?' on':''}" href="${q(x)}">${esc(l)} <b>${n||0}</b></a>`;
  const rrow=(l,a)=>{const n=a[1]+a[2]+a[3]+a[4],av=n?(a[1]+2*a[2]+3*a[3]+4*a[4])/n:0;return `<tr><td>${esc(l)}</td>${[1,2,3,4].map(i=>`<td>${a[i]}${n?' <small>'+Math.round(a[i]*100/n)+'%</small>':''}</td>`).join('')}<td>${n}</td><td>${n?av.toFixed(2):'-'}</td></tr>`};
  const reps=Object.keys(F.rate).filter(e=>e!=='all').sort();
  const form=(path,m,lbl,extra)=>`<form method=post action="${path}"${extra||''}><input type=hidden name=k value="${esc(key)}"><input type=hidden name=id value="${esc(m.id)}"><input type=hidden name=f value="${esc(f)}">${path.endsWith('read')?`<input type=hidden name=v value="${m.rd?0:1}">`:''}<button>${lbl}</button></form>`;
  const where=m=>{const en=nm(ENDN,m.ep);return [m.ep?esc(nm(EPN,m.ep)):'ไม่ทราบตอน',!m.go?'ยังไม่เริ่ม':m.hr?'ชั่วโมงที่ '+m.hr:m.dy?'วันที่ '+m.dy:'',m.dn?'จบแล้ว: '+esc(nm(en,m.e)):'',
    (m.en||[]).length?'ตอนจบที่เคยได้ '+m.en.length+' แบบ ('+m.en.map(x=>esc(nm(en,x))).join(', ')+')':m.dn?'':'ยังไม่เคยจบตอนนี้'].filter(Boolean).join(' · ')};
  const card=m=>`<div class="fbm${m.rd?'':' new'}"><div class=fbh><b>${esc(nm(FBL,m.t))}</b>${m.r?`<span class="fbr r${m.r}">${FBR[m.r]}</span>`:''}${m.rd?'':'<span class=fbn>ยังไม่อ่าน</span>'}<time>${thTime(m.ts)}</time></div>
    <p class=fbw>${where(m)}</p>${m.x?`<p class=fbx>${esc(m.x)}</p>`:`<p class=fbc>ผู้เล่นกดให้คะแนนอย่างเดียว ไม่ได้พิมพ์ข้อความ ข้อมูลทั้งหมดอยู่บนการ์ดนี้แล้ว</p>`}${m.c?`<p class=fbc>ติดต่อกลับ: <b>${esc(m.c)}</b></p>`:''}
    <div class=fbft><span>${esc(m.dv?nm(DVN,m.dv):'-')}${m.ap?' · '+esc(nm(APN,m.ap)):''}${m.sw?' · จอ '+m.sw+'px':''} · เครื่อง ${esc(String(m.u||'').slice(0,8))}</span>${form('/stats/fb-read',m,m.rd?'ทำเป็นยังไม่อ่าน':'อ่านแล้ว')}${form('/stats/fb-del',m,'ลบ',` onsubmit="return confirm('ลบข้อความนี้?')"`)}</div></div>`;
  const TX=m=>!!(m.x||m.c),tx=F.list.filter(TX),ro=F.list.filter(m=>!TX(m));
  const mini=m=>`<div class=fbmini><div><span class="fbr r${m.r}">${FBR[m.r]||'-'}</span> <time>${thTime(m.ts)}</time></div><p class=fbw>${where(m)} · ${esc(m.dv?nm(DVN,m.dv):'-')}${m.ap?' · '+esc(nm(APN,m.ap)):''}</p>${form('/stats/fb-del',m,'ลบ',` onsubmit="return confirm('ลบรายการนี้?')"`)}</div>`;
  return `<h2 id=fb>ข้อความจากผู้เล่น</h2><p>ข้อความที่พิมพ์มา ${F.typed||0} · ยังไม่อ่าน ${F.unread} · กดคะแนนอย่างเดียว ${F.n-(F.typed||0)} · จาก ${F.devs} เครื่อง</p>
<div class=fbfs>${tab('','ทั้งหมด',F.n)}${tab('unread','ยังไม่อ่าน',F.unread)}${FBT.map(t=>tab(t,FBL[t],F.topics[t])).join('')}</div>
<h3 style="margin-top:12px">ชอบแค่ไหน (เครื่องละหนึ่งเสียงต่อตอน ใช้ครั้งล่าสุด)</h3><div class=w><table><tr><th>ตอน</th>${FBR.slice(1).map(x=>`<th>${x}</th>`).join('')}<th>เครื่อง</th><th>เฉลี่ย 1-4</th></tr>${rrow('ทุกตอน',F.rate.all||[0,0,0,0,0])}${reps.map(e=>rrow(nm(EPN,e),F.rate[e])).join('')}</table></div>
<h3 style="margin-top:12px">${f?esc(f==='unread'?'ยังไม่อ่าน':FBL[f]||f)+' · ':''}ข้อความที่ผู้เล่นพิมพ์มา ${tx.length} (ยังไม่อ่านขึ้นก่อน)</h3>${tx.map(card).join('')||'<p>ยังไม่มีข้อความที่พิมพ์มา</p>'}
${ro.length?`<details class=fbro><summary>กดคะแนนอย่างเดียว ไม่ได้พิมพ์ ${ro.length} รายการ · แตะเพื่อเปิดดู</summary>${ro.map(mini).join('')}</details>`:''}${F.shown>200?`<p><small>แสดง 200 จาก ${F.shown} รายการ</small></p>`:''}`}
// ส่วน "ทำเนียบนักสืบ": ชื่อทุกชื่อผ่าน esc() · ซ่อน/แสดง และลบ เป็นฟอร์ม POST ใช้รหัสเดียวกัน (ลบแล้วกู้ไม่ได้ ผู้เล่นลงชื่อใหม่ได้ ถ้าไม่อยากให้กลับมาใช้ซ่อน)
function lbSec(L,key,tot){L=L||{n:0,hidden:0,list:[]};const n=k=>tot['lb|'+k]||0;
  const form=(path,x,lbl,extra)=>`<form method=post action="${path}"${extra||''}><input type=hidden name=k value="${esc(key)}"><input type=hidden name=id value="${esc(x.u)}">${path.endsWith('hide')?`<input type=hidden name=v value="${x.h?0:1}">`:''}<button>${lbl}</button></form>`;
  const tm=ms=>{const d=new Date(+ms||0);return isNaN(d)?'':thTime(d.toISOString())};
  const row=x=>`<div class="lbo${x.h?' hid':''}"><div class=lboh><b>${x.h?'ซ่อน':x.r+'.'} ${esc(x.n)}</b>${x.f?'<span class=fbn>คนแรกที่ได้ตอนจบดีที่สุด</span>':''}<time>${tm(x.c)}</time></div>
    <div class=fbft><span>${x.s} แต้ม · ${esc(lbTitle(x.s))} · ตอนจบ ${x.k} แบบ · ดีที่สุด ${x.b} ตอน · #${esc(x.g||'')} · เครื่อง ${esc(String(x.u||'').slice(0,8))}</span>${form('/stats/lb-hide',x,x.h?'แสดง':'ซ่อน')}${form('/stats/lb-del',x,'ลบ',` onsubmit="return confirm('ลบชื่อนี้ออกจากทำเนียบ? ผู้เล่นลงชื่อใหม่ได้ ถ้าไม่อยากให้กลับมาให้ใช้ซ่อน')"`)}</div></div>`;
  return `<h2 id=lb>ทำเนียบนักสืบ</h2><p>ลงชื่อแล้ว ${L.n} เครื่อง · ซ่อนอยู่ ${L.hidden} · เปิดดูทำเนียบ ${n('view')} · ลงชื่อ ${n('sign')} · เปลี่ยนชื่อ ${n('rename')} · ตอนจบเกินเพดานที่ถูกตัด ${n('capped')} ครั้ง</p>
${L.list.map(row).join('')||'<p>ยังไม่มีใครลงชื่อ</p>'}
<p>แสดง 50 อันดับแรก (รวมชื่อที่ซ่อน) คนแรกที่ได้ตอนจบดีที่สุดของแต่ละตอน และทุกชื่อที่ซ่อนอยู่ · ลงชื่อเมื่อ = เวลาที่ลงชื่อครั้งแรก · ซ่อน = ไม่ขึ้นในทำเนียบทุกหน้า ผู้เล่นยังเห็นแต้มตัวเองพร้อมบอกว่าถูกซ่อน · ลบ = ลบรายการทิ้ง</p>`}
// ส่วน "ผู้สนับสนุน": รอตรวจก่อน ทุกช่องผ่าน esc() · ปุ่มเป็นฟอร์ม POST ใช้รหัสเดียวกับส่วนอื่น · กรวยแฟ้มลับนับเป็นเครื่อง
const SFEND={best:'เวรที่ไม่มีใครเซ็นแทนใคร',quiet:'ย้ายตึกเงียบ ๆ',hand:'คนที่ถือปากกา',goat:'ชื่อที่ผิดคน',cover:'สมุดที่ยอดตรง',late:'หกโมงเช้า'};
function supSec(P,key,all){P=P||{n:{new:0,ok:0,no:0},wait:[],done:[],more:0};
  const form=(x,v,l,ask)=>`<form method=post action="/stats/sup-set"${ask?` onsubmit="return confirm('${ask}')"`:''}><input type=hidden name=k value="${esc(key)}"><input type=hidden name=id value="${esc(x.c)}"><input type=hidden name=v value="${v}"><button class="sup-${v}">${l}</button></form>`;
  const card=x=>`<div class="fbm${x.st==='new'?' new':''}"><div class=fbh><b>${x.st==='new'?'รอตรวจ':x.st==='ok'?'ยืนยันแล้ว':'ไม่พบยอด'}</b><span class=supc>${esc(x.c)}</span><time>ได้รับ ${thTime(x.at)}</time></div>
    <p class=supl>ผู้เล่นแจ้งว่าโอนเวลา <b>${esc(x.tm)}</b> · เลขท้าย <b>${esc(x.ref)}</b></p>${x.note?`<p class=fbx>${esc(x.note)}</p>`:''}
    <p class=fbc>ใช้อยู่ ${(x.devs||[]).length}/${SUPDEV} เครื่อง · เครื่อง ${esc(String(x.u||'').slice(0,8))}${x.at!==x.ts?' · ส่งครั้งแรก '+thTime(x.ts):''}${x.nn?' · เคยกดไม่พบยอด '+x.nn+' ครั้ง':''}${x.dt?' · ตัดสินเมื่อ '+thTime(x.dt):''}</p>
    <div class=fbft>${x.st==='new'?form(x,'ok','ยืนยัน')+form(x,'no','ไม่พบยอด','ไม่พบยอดนี้? แฟ้มของผู้เล่นคนนี้จะถูกล็อก กดย้อนกลับได้'):form(x,'new','ย้อนกลับ (เป็นรอตรวจ)')}</div></div>`;
  const sf=d=>all['sf|'+d]||0,base=sf('open.f1'),pc=v=>base?' <small>'+Math.round(v*100/base)+'%</small>':'';
  const ends=Object.keys(all).filter(k=>k.startsWith('sf|end.f1.')).map(k=>k.slice(10)).sort();
  const rows=[['see.end','เห็นการ์ดบนหน้าตอนจบ',0],['see.menu','เห็นปุ่มในเมนู',0],['open.f1','เปิดแฟ้มลับที่ 1',1],['gate.f1','อ่านถึงจุดล็อก',1],['buy.open','เปิดคิวอาร์สนับสนุน',1],['buy.sent','กดโอนแล้ว',1],['buy.code','เปิดด้วยรหัส',1]]
    .concat(ends.map(e=>['end.f1.'+e,'จบ: '+nm(SFEND,e),1]));
  return `<h2 id=sup>ผู้สนับสนุน</h2><div class=k><div>รอตรวจ<b>${P.n.new}</b></div><div>ยืนยันแล้ว<b>${P.n.ok}</b></div><div>ไม่พบยอด<b>${P.n.no}</b></div><div>ยอดที่ยืนยัน (บาท)<b>${P.n.ok*PRICE}</b></div></div>
<p>เปิดแอปธนาคาร หารายการ ${PRICE} บาทที่เวลาและเลขท้ายตรงกัน แล้วกดยืนยันหรือไม่พบยอด ผู้เล่นได้อ่านไปแล้วตั้งแต่กดโอนแล้ว</p>
${P.wait.map(card).join('')||'<p>ไม่มีรายการรอตรวจ</p>'}
${P.done.length?`<details class=fbro${P.done.length<=10?' open':''}><summary>ตัดสินแล้ว ${P.done.length} รายการ</summary>${P.done.map(card).join('')}</details>`:''}${P.more?`<p><small>ยังมีอีก ${P.more} รายการที่ไม่ได้แสดง</small></p>`:''}
<h3 style="margin-top:14px">กรวยแฟ้มลับ (นับเป็นเครื่อง)</h3><div class=w><table class=supf><tr><th>ขั้น</th><th>เครื่อง</th></tr>${rows.map(r=>`<tr><td>${esc(r[1])}</td><td>${sf(r[0])}${r[2]?pc(sf(r[0])):''}</td></tr>`).join('')}</table></div>
<p>เปอร์เซ็นต์เทียบกับเครื่องที่เปิดแฟ้มลับที่ 1 · ยอดบาทนับเฉพาะรายการที่กดยืนยัน</p>`}
function page(data,key,fbf){const o=data.c||data,since=data.since||'',days={},all={};
  for(const k in o){const [day,ev,d]=k.split('|');if(day==='all'){all[ev+'|'+d]=o[k];continue}(days[day]=days[day]||{})[ev+'|'+d]=o[k]}
  const sum=(r,p)=>Object.keys(r).filter(k=>k.startsWith(p)).reduce((a,k)=>a+r[k],0),
    list=(r,p,f)=>Object.keys(r).filter(k=>k.startsWith(p)).sort((a,b)=>r[b]-r[a]).map(k=>esc(f?f(k.slice(p.length)):k.slice(p.length))+' '+r[k]).join(' · ')||'-';
  const ds=Object.keys(days).sort().reverse(),tot={};ds.forEach(d=>{for(const k in days[d])tot[k]=(tot[k]||0)+days[d][k]});
  const epn=x=>EPN[x]||x,pc=(a,b)=>b?' ('+Math.round(a*100/b)+'%)':'';
  const eps=[...new Set([...Object.keys(EPN),...Object.keys(all).filter(k=>/^(played|fin)\|/.test(k)).map(k=>k.split('|')[1])])]
    .filter(e=>all['played|'+e]||sum(tot,'end|'+e+'.')||sum(all,'reach|'+e+'.'));
  const epCard=e=>{const st=all['played|'+e]||0,cps=Object.keys(all).filter(k=>k.startsWith('reach|'+e+'.')).map(k=>k.slice(7+e.length))
      .sort((a,b)=>parseInt(a.replace('h',''))-parseInt(b.replace('h',''))),fin=all['fin|'+e]||0,runs=sum(tot,'end|'+e+'.'),nx=tot['next|'+e]||0;
    const chip=(l,n)=>`<span class=f><small>${l}</small><b>${n}</b><small>${pc(n,st).trim()||'&nbsp;'}</small></span>`;
    return `<div class=ep><h3>${esc(epn(e))}</h3><div class=fun>${chip('เริ่ม',st)}${cps.map(c=>chip(c[0]==='h'?'ชม. '+c.slice(1):'วัน '+c,all['reach|'+e+'.'+c])).join('')}${chip('จบ',fin)}</div>
      <p>จบทั้งหมด ${runs} ครั้ง: ${list(tot,'end|'+e+'.',x=>(ENDN[e]||{})[x]||x)}</p>${nx?`<p>มาจากปุ่มตอนต่อไปบนหน้าตอนจบ ${nx} ครั้ง</p>`:''}</div>`};
  const row=(d,r)=>`<tr><td>${d.slice(5)}</td><td>${r['uniq|']||0}</td><td>${r['new|']||0}</td><td>${sum(r,'visit|')}</td><td>${sum(r,'first|')}</td><td>${sum(r,'start|')}</td><td>${sum(r,'end|')}</td><td>${sum(r,'don|open')}</td><td>${sum(r,'fb|')}</td><td>${gj(r)}</td></tr><tr class=src><td colspan=10>มาจาก ${list(r,'visit|')}</td></tr>`;
  const don=(a,w)=>w?tot['don|'+a+'.'+w]||0:(tot['don|'+a]||0); // ก่อนแยกที่ เก็บเป็น open / save เฉยๆ
  // กลุ่มคนเล่น: grp|<ที่>.<ชนิด> (ชนิด facebook line other) และ grp|<ที่>.copy คัดลอกลิงก์โอเพนแชต · กดเข้ากลุ่ม = ทุกชนิดยกเว้น copy
  const gj=r=>Object.keys(r).filter(k=>k.startsWith('grp|')&&!k.endsWith('.copy')).reduce((a,k)=>a+r[k],0);
  const GW=[['end','หน้าตอนจบ'],['rate','หลังกดชอบ'],['close','ปิดเรื่องตอน 10'],['menu','เมนู']],GK=['facebook','line','other','copy'];
  const gOther=Object.keys(tot).filter(k=>k.startsWith('grp|')&&!GW.some(w=>k.startsWith('grp|'+w[0]+'.'))).reduce((a,k)=>a+tot[k],0);
  const grow=(w,l)=>`<tr><td>${l}</td>${GK.map(k=>`<td>${tot['grp|'+w+'.'+k]||0}</td>`).join('')}<td>${GK.slice(0,3).reduce((a,k)=>a+(tot['grp|'+w+'.'+k]||0),0)}</td></tr>`;
  return `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><title>สถิติคนเล่น</title>
<style>body{font-family:system-ui,sans-serif;background:#0d171d;color:#e8e0cf;margin:0 auto;padding:14px;max-width:900px}h1{font-size:20px;color:#f4a742;margin:4px 0 12px}h2{font-size:15px;color:#f4a742;margin-top:24px}h3{font-size:14px;margin:0 0 8px;color:#e8e0cf}
.k{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}.k div{background:#172730;border:1px solid #2b4250;border-radius:6px;padding:8px 10px;font-size:12.5px;color:#9fb3bd}.k b{display:block;font-size:22px;color:#e8e0cf;font-variant-numeric:tabular-nums}
.ep{background:#172730;border:1px solid #2b4250;border-radius:6px;padding:10px 12px;margin-bottom:10px}.ep p{margin:6px 0 0}.fun{display:flex;flex-wrap:wrap;gap:4px}.f{display:flex;flex-direction:column;align-items:center;min-width:52px;background:#0d171d;border-radius:4px;padding:4px 6px}.f b{font-size:17px;font-variant-numeric:tabular-nums}.f small{font-size:11px;color:#9fb3bd}
.w{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:12.5px}td,th{padding:5px 4px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}th{color:#9fb3bd;font-weight:500;border-bottom:1px solid #2b4250}td:first-child,th:first-child{text-align:left}
tr.src td{text-align:left;white-space:normal;color:#9fb3bd;border-bottom:1px solid #2b4250;padding-bottom:8px;word-break:break-word}p{color:#9fb3bd;font-size:13px;line-height:1.6}
.fbfs{display:flex;flex-wrap:wrap;gap:6px}.fbf{background:#172730;border:1px solid #2b4250;border-radius:14px;padding:3px 10px;font-size:12.5px;color:#9fb3bd;text-decoration:none}.fbf b{color:#e8e0cf}.fbf.on{border-color:#f4a742;color:#f4a742}
td small{color:#9fb3bd}.fbm{background:#172730;border:1px solid #2b4250;border-radius:6px;padding:8px 12px;margin-bottom:8px}.fbm.new{border-color:#f4a742;box-shadow:inset 4px 0 0 #f4a742}
.fbh{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:baseline;font-size:13.5px}.fbh time{margin-left:auto;color:#9fb3bd;font-size:12px;font-variant-numeric:tabular-nums}.fbr{font-size:12px;border-radius:3px;padding:0 6px;background:#2b4250}.fbr.r1{background:#7a2b1f}.fbr.r4{background:#2f6b55}.fbn{font-size:11.5px;color:#f4a742}
.fbm p{margin:4px 0}.fbro{margin-top:14px;background:#111e25;border:1px solid #2b4250;border-radius:6px;padding:0 12px}.fbro summary{cursor:pointer;padding:12px 0;font-size:14px;color:#e8e0cf}.fbmini{border-top:1px solid #2b4250;padding:6px 0;display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center}.fbmini>div{grid-column:1}.fbmini .fbw{grid-column:1;margin:0;color:#9fb3bd}.fbmini form{grid-column:2;grid-row:1/3}.fbmini time{font-size:12px;color:#9fb3bd}.fbw{font-size:12.5px}.fbx{color:#e8e0cf!important;font-size:14.5px!important;white-space:pre-wrap;overflow-wrap:anywhere;background:#0d171d;border-radius:4px;padding:6px 8px}.fbc{font-size:13px}.fbc b{color:#e8e0cf;overflow-wrap:anywhere}
.lbo{background:#172730;border:1px solid #2b4250;border-radius:6px;padding:6px 12px;margin-bottom:6px}.lbo.hid{opacity:.7;border-style:dashed}.lboh{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:baseline;font-size:13.5px;overflow-wrap:anywhere}.lboh time{margin-left:auto;color:#9fb3bd;font-size:12px}
.fbft{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;color:#9fb3bd}.fbft span{flex:1 1 180px}.fbft form{margin:0}.fbft button{font:inherit;font-size:14px;background:none;border:1px solid #2b4250;color:#9fb3bd;border-radius:6px;padding:9px 16px;min-height:40px;cursor:pointer;touch-action:manipulation}
.supc{font-family:monospace;font-size:13px;color:#9fb3bd;overflow-wrap:anywhere}.supl{font-size:14.5px;color:#e8e0cf}.supl b{font-size:18px;color:#f4a742;font-variant-numeric:tabular-nums}.fbft button.sup-ok,.fbft button.sup-no{min-height:44px;color:#e8e0cf}.fbft button.sup-ok{background:#2f6b55;border-color:#2f6b55}.fbft button.sup-no{border-color:#cf4a32}.fbro .fbm{margin:0 0 8px}.supf{width:auto;min-width:240px}.supf td:last-child{padding-left:20px}
</style>
<h1>สถิติคนเล่น คดีหอจันทร์แรม</h1><div class=k><div>ผู้เล่นทั้งหมด<b>${all['players|']||0}</b></div><div>วันนี้ (คน)<b>${(days[DAY()]||{})['uniq|']||0}</b></div><div>เปิดเกม (ครั้ง)<b>${sum(tot,'visit|')}</b></div><div>กดปุ่มหน้าแรก<b>${sum(tot,'first|')}</b></div><div>เล่นจนจบ (ครั้ง)<b>${sum(tot,'end|')}</b></div><div>บัญชีผู้เล่น<b>${(all['acc|reg']||0)-(all['acc|del']||0)}</b></div><div>เปิดคิวอาร์กาแฟ<b>${sum(tot,'don|open')}</b></div><div>บันทึกคิวอาร์<b>${sum(tot,'don|save')}</b></div><div>ข้อความยังไม่อ่าน<b>${(data.fb||{}).unread||0}</b></div><div>กดเข้ากลุ่ม<b>${gj(tot)}</b></div></div>
${supSec(data.sup,key||'',all)}
${fbSec(data.fb,key||'',fbf||'')}
${lbSec(data.lb,key||'',tot)}
<h2>แต่ละตอน: เริ่ม → วันที่ไปถึง → จบ (นับเป็นเครื่อง)</h2>${eps.map(epCard).join('')||'<p>ยังไม่มีข้อมูล</p>'}
<p>เริ่ม = เครื่องที่กดเริ่มตอนนั้น · วันและจบ = เครื่องที่ไปถึง${since?' (เริ่มนับตั้งแต่ '+esc(since)+' เครื่องที่เล่นก่อนหน้านั้นไม่อยู่ในช่องวันและจบ)':''} · ตอนนาฬิกาชั่วโมงแสดงเป็นชั่วโมงที่ผ่านไป · จบทั้งหมด = จำนวนรอบที่จบ (เล่นซ้ำนับทุกรอบ)</p>
<h2>เลี้ยงกาแฟ</h2><div class=w><table><tr><th>ที่กด</th><th>เปิดคิวอาร์</th><th>บันทึกรูป</th></tr><tr><td>เมนูเลือกตอน</td><td>${don('open','menu')}</td><td>${don('save','menu')}</td></tr><tr><td>หน้าตอนจบ</td><td>${don('open','end')}</td><td>${don('save','end')}</td></tr>${don('open')||don('save')?`<tr><td>ก่อนแยกที่</td><td>${don('open')}</td><td>${don('save')}</td></tr>`:''}</table></div>
<p>นับเป็นครั้ง (ครั้งเดียวต่อการเปิดหน้า) · บันทึกรูป = กดบันทึกรูปคิวอาร์ไปสแกนในแอปธนาคาร (เกมไม่รู้ว่าโอนจริงหรือไม่)</p>
<h2 id=grp>กลุ่มคนเล่น</h2><div class=w><table><tr><th>ที่กด</th><th>เฟซบุ๊ก</th><th>ไลน์</th><th>อื่น</th><th>คัดลอก</th><th>รวม</th></tr>${GW.map(w=>grow(w[0],w[1])).join('')}${gOther?`<tr><td>ที่อื่น</td><td colspan=4></td><td>${gOther}</td></tr>`:''}</table></div>
<p>นับเป็นครั้ง (ครั้งเดียวต่อการเปิดหน้า) · รวม = กดลิงก์เข้ากลุ่ม เฟซบุ๊ก ไลน์ หรืออื่น (เกมไม่รู้ว่าเข้ากลุ่มจริงหรือไม่) · คัดลอก = กดคัดลอกลิงก์โอเพนแชตไปวางในไลน์ ไม่นับในรวม · หลังกดชอบ = ในหน้าขอบคุณหลังให้คะแนนชอบหรือชอบมาก · ยังไม่ได้ตั้งกลุ่มใน config.js ตารางนี้เป็นศูนย์</p>
<h2>รายวัน (เวลาไทย)</h2><div class=w><table><tr><th>วัน</th><th>คน</th><th>ใหม่</th><th>เปิด</th><th>กดเริ่ม</th><th>เริ่มตอน</th><th>จบ</th><th>กาแฟ</th><th>ข้อความ</th><th>กลุ่ม</th></tr>${ds.map(d=>row(d,days[d])).join('')||'<tr><td colspan=10>ยังไม่มีข้อมูล</td></tr>'}</table></div>
<p>คน = เครื่องที่ไม่ซ้ำกันในวันนั้น (เบราว์เซอร์เดียวกันนับหนึ่ง ล้างข้อมูลหรือเปลี่ยนเบราว์เซอร์นับใหม่) · เปิด = เปิดหน้าเกม · กดเริ่ม = กดปุ่มหลักของหน้าแรก (เริ่มคดีหรือเล่นต่อ) · เริ่มตอน = รอบที่เริ่มเล่นตอนใดตอนหนึ่ง · กาแฟ = เปิดคิวอาร์ · ข้อความ = รอบเปิดหน้าที่ส่งข้อความถึงทีมงานสำเร็จ · กลุ่ม = กดเข้ากลุ่มคนเล่น · มาจาก direct = เปิดลิงก์ตรงหรือแอปที่ไม่บอกที่มา</p>`}
export default{async fetch(req,env){const url=new URL(req.url);let p=url.pathname;
  const S=()=>env.STATS.get(env.STATS.idFromName('main'));
  const fwd=async(path,max)=>{if(req.method!=='POST')return new Response('',{status:405});const t=await req.text();if(t.length>max)return new Response('',{status:413});return S().fetch('https://s'+path,{method:'POST',body:t})};
  if(p==='/api/hit'){try{return await fwd('/hit',300)}catch(e){return new Response('',{status:204})}}
  // ข้อความจากผู้เล่น: ตรวจขนาดเป็นไบต์ก่อนส่งต่อ ส่งไอพีให้ DO ไปแฮชกับเกลือของวัน (ไม่เก็บไอพีจริง)
  if(p==='/api/fb'){if(req.method!=='POST')return J({ok:false,why:'bad'},405);
    try{const t=await req.text();if(new TextEncoder().encode(t).length>4096)return J({ok:false,why:'big'},413);
      const r=await S().fetch('https://s/fb',{method:'POST',body:t,headers:{'x-ip':req.headers.get('cf-connecting-ip')||''}});return J(await r.json(),r.status)}catch(e){return J({ok:false,why:'server'},503)}}
  // ทำเนียบนักสืบ: GET ดูอันดับ (u = รหัสเครื่อง ถ้าลงชื่อแล้ว) · POST ลงชื่อหรืออัปเดตตอนจบ ไม่เกิน 4 KB
  if(p==='/api/lb'){try{if(req.method==='GET'){const r=await S().fetch('https://s/lb?u='+encodeURIComponent(clean(url.searchParams.get('u'),24)));return J(await r.json(),r.status)}
      if(req.method!=='POST')return J({ok:false,why:'bad'},405);const t=await req.text();if(new TextEncoder().encode(t).length>4096)return J({ok:false,why:'big'},413);
      const r=await S().fetch('https://s/lb',{method:'POST',body:t,headers:{'x-ip':req.headers.get('cf-connecting-ip')||''}});return J(await r.json(),r.status)}catch(e){return J({ok:false,why:'server'},503)}}
  // ผู้สนับสนุน: ส่งข้อมูลโอน ใช้รหัส เช็กสถานะ ไม่เกิน 1 KB
  if(p==='/api/sup'){if(req.method!=='POST')return J({ok:false,why:'bad'},405);
    try{const t=await req.text();if(new TextEncoder().encode(t).length>1024)return J({ok:false,why:'big'},413);
      const r=await S().fetch('https://s/sup',{method:'POST',body:t,headers:{'x-ip':req.headers.get('cf-connecting-ip')||''}});return J(await r.json(),r.status)}catch(e){return J({ok:false,why:'server'},503)}}
  // บัญชีผู้เล่น: ชื่อเป็นตัวเลือกอ็อบเจกต์ · สมัคร เข้าสู่ระบบ และกู้บัญชีผ่านเพดานต่อไอพีก่อน
  if(p==='/api/acc'){if(req.method!=='POST')return J({ok:false,why:'bad'},405);
    try{if(Number(req.headers.get('content-length')||0)>ACL.body)return J({ok:false,why:'full'},413);const t=await req.text();if(t.length>ACL.body)return J({ok:false,why:'full'},413);
      let b;try{b=JSON.parse(t)}catch(e){return J({ok:false,why:'bad'},400)}if(!b||typeof b!=='object'||Array.isArray(b)||!['reg','login','recover','sync','logout','del','newrc'].includes(b.a))return J({ok:false,why:'bad'},400);
      const n=typeof b.n==='string'?b.n.normalize('NFC').trim().toLowerCase():'';if(!ACN.test(n))return J({ok:false,why:b.a==='login'?'bad':'name'},400);b.n=n;
      const g=b.a==='reg'?'reg':b.a==='login'||b.a==='recover'?'login':'';
      if(g&&!(await (await S().fetch('https://s/accgate',{method:'POST',body:JSON.stringify({g}),headers:{'x-ip':req.headers.get('cf-connecting-ip')||''}})).json()).ok)return J({ok:false,why:'rate'},429);
      const r=await env.STATS.get(env.STATS.idFromName('acc|'+n)).fetch('https://s/acc',{method:'POST',body:JSON.stringify(b)}),j=await r.json();
      if(j.ok&&(b.a==='reg'||b.a==='del'))await S().fetch('https://s/accinc',{method:'POST',body:JSON.stringify({g:b.a})});
      return J(j,r.status)}catch(e){return J({ok:false,why:'server'},503)}}
  const SP={'/stats/sup-set':'supset','/stats/fb-del':'fbdel','/stats/fb-read':'fbread','/stats/lb-hide':'lbhide','/stats/lb-del':'lbdel'};
  if(p==='/stats'||SP[p]){let k=url.searchParams.get('k'),fm=null;
    if(req.method==='POST'){try{fm=await req.formData();k=fm.get('k')}catch(e){k=null}}
    if(!env.STATS_KEY||k!==env.STATS_KEY)return new Response('Not found',{status:404});
    const ff=x=>x==='unread'||FBT.includes(x)?x:'';
    if(p!=='/stats'){if(!fm)return new Response('',{status:405});
      if(p==='/stats/sup-set'){await S().fetch('https://s/supset',{method:'POST',body:JSON.stringify({id:String(fm.get('id')||''),v:String(fm.get('v')||'')})});
        return new Response(null,{status:303,headers:{location:'/stats?k='+encodeURIComponent(k)+'#sup'}})}
      await S().fetch('https://s/'+SP[p],{method:'POST',body:JSON.stringify({id:String(fm.get('id')||''),v:fm.get('v')==='0'?0:1})});
      if(p.startsWith('/stats/lb-'))return new Response(null,{status:303,headers:{location:'/stats?k='+encodeURIComponent(k)+'#lb'}});
      const f=ff(String(fm.get('f')||''));return new Response(null,{status:303,headers:{location:'/stats?k='+encodeURIComponent(k)+(f?'&fb='+f:'')+'#fb'}})}
    const f=ff(url.searchParams.get('fb')||'');
    const o=await (await S().fetch('https://s/all?fb='+f)).json();return new Response(page(o,k,f),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})}
  if(p.startsWith('/img/'))return env.IMG.fetch(req);
  if(p.startsWith('/bg/'))return env.BG.fetch(req);
  if(p==='/')p='/index.html';const f=F[p];
  if(!f)return new Response('Not found',{status:404});
  return new Response(Uint8Array.from(atob(f[1]),c=>c.charCodeAt(0)),{headers:{'content-type':f[0],'cache-control':'no-cache'}})}};"""
# รูปแยกเป็น Worker อีกสองตัว (dorm-case-img, dorm-case-bg) เพราะสคริปต์ตัวเดียวมีเพดานขนาด ตัวหลักเรียกผ่าน service binding
# โฟลเดอร์ที่ได้: <out>/img <out>/bg <out>/main ขึ้นลิงก์ตามลำดับนี้ (ตัวหลักขึ้นทีหลัง)
ASSET = """;export default{fetch(req){const f=F[new URL(req.url).pathname];if(!f)return new Response('Not found',{status:404});
return new Response(Uint8Array.from(atob(f[1]),c=>c.charCodeAt(0)),{headers:{'content-type':f[0],'cache-control':'public,max-age=86400'}})}};"""
def emit(name, js, extra=''):
    d = os.path.join(out, name); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.js'), 'w').write(js)
    wn = 'dorm-case' if name == 'main' else 'dorm-case-' + name
    open(os.path.join(d, 'wrangler.toml'), 'w').write('name="%s"\nmain="index.js"\ncompatibility_date="2026-06-01"\nworkers_dev=%s\n' % (wn, 'true' if name == 'main' else 'false') + extra)
for part in ('img', 'bg'):
    sel = {k: v for k, v in files.items() if k.startswith('/' + part + '/')}
    emit(part, "const F=" + json.dumps(sel) + ASSET)
code = {k: v for k, v in files.items() if not k.startswith(('/img/', '/bg/'))}
emit('main', "const F=" + json.dumps(code) + ";" + META + LBMETA + WORKER,
     '[[services]]\nbinding="IMG"\nservice="dorm-case-img"\n[[services]]\nbinding="BG"\nservice="dorm-case-bg"\n'
     '[[durable_objects.bindings]]\nname="STATS"\nclass_name="Stats"\n[[migrations]]\ntag="v1"\nnew_sqlite_classes=["Stats"]\n')
