"""Bundle the game into a single Cloudflare Worker script: python3 build_worker.py <out_dir>

Routes: game files · POST /api/hit (anonymous counters) · GET /stats?k=<STATS_KEY> (private stats page)
Storage: Durable Object `Stats`, keys `c|<day>|<ev>|<detail>` (counters, day in Thai time) and `c|all|...` (all-time);
`u|` `p|` `s|` `r|` `f|` mark a random device id once per day / ever / episode / day reached / episode finished.
No IP address or user agent is stored."""
import base64, json, os, re, sys

src = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png'}
files = {}
for root, dirs, names in os.walk(src):
    dirs[:] = [d for d in dirs if d != 'tests']  # tests are not part of the deployed game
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
META = 'const EPN=' + json.dumps(EPN, ensure_ascii=False) + ',ENDN=' + json.dumps(ENDN, ensure_ascii=False) + ';'

WORKER = r"""
const DAY=()=>new Date(Date.now()+7*3600e3).toISOString().slice(0,10); // วันตามเวลาไทย
const clean=(s,n)=>String(s||'').replace(/[^a-zA-Z0-9._-]/g,'').slice(0,n);
const J=o=>new Response(JSON.stringify(o),{headers:{'content-type':'application/json'}});
const EVS=['visit','start','end','don','day','first','next'];
export class Stats{constructor(state){this.st=state.storage}
  async inc(k){await this.st.put(k,((await this.st.get(k))||0)+1)}
  async once(k){if(await this.st.get(k))return false;await this.st.put(k,1);return true}
  async fetch(req){const u=new URL(req.url);let b={};
    if(req.method==='POST'){try{b=await req.json()}catch(e){return new Response('bad',{status:400})}if(!b||typeof b!=='object')return new Response('bad',{status:400})}
    if(u.pathname==='/hit'){const day=DAY(),ev=clean(b.e,8),d=clean(b.d,40),uid=clean(b.u,24);
      if(!EVS.includes(ev)||uid.length<8)return new Response('bad',{status:400});
      await this.inc('c|'+day+'|'+ev+'|'+d);
      if(ev==='visit'){if(await this.once('u|'+day+'|'+uid))await this.inc('c|'+day+'|uniq|');
        if(!(await this.st.get('p|'+uid))){await this.st.put('p|'+uid,day);await this.inc('c|'+day+'|new|');await this.inc('c|all|players|')}}
      if(ev==='start'&&await this.once('s|'+d+'|'+uid))await this.inc('c|all|played|'+d);
      // เครื่องที่ไปถึงวันนั้นของตอน และเครื่องที่จบตอน (นับเครื่องละครั้ง) ใช้ทำกรวยรายตอน
      if(ev==='day'&&d&&await this.once('r|'+d+'|'+uid)){await this.inc('c|all|reach|'+d);if(!(await this.st.get('m|since')))await this.st.put('m|since',day)}
      if(ev==='end'){const ep=d.split('.')[0];if(ep&&await this.once('f|'+ep+'|'+uid)){await this.inc('c|all|fin|'+ep);if(!(await this.st.get('m|since')))await this.st.put('m|since',day)}}
      return new Response('ok')}
    const o={};for(const [k,v] of await this.st.list({prefix:'c|'}))o[k.slice(2)]=v;
    return J({c:o,since:(await this.st.get('m|since'))||''})}}
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function page(data){const o=data.c||data,since=data.since||'',days={},all={};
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
  const row=(d,r)=>`<tr><td>${d.slice(5)}</td><td>${r['uniq|']||0}</td><td>${r['new|']||0}</td><td>${sum(r,'visit|')}</td><td>${sum(r,'first|')}</td><td>${sum(r,'start|')}</td><td>${sum(r,'end|')}</td><td>${sum(r,'don|open')}</td></tr><tr class=src><td colspan=8>มาจาก ${list(r,'visit|')}</td></tr>`;
  const don=(a,w)=>w?tot['don|'+a+'.'+w]||0:(tot['don|'+a]||0); // ก่อนแยกที่ เก็บเป็น open / save เฉยๆ
  return `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><title>สถิติคนเล่น</title>
<style>body{font-family:system-ui,sans-serif;background:#0d171d;color:#e8e0cf;margin:0 auto;padding:14px;max-width:900px}h1{font-size:20px;color:#f4a742;margin:4px 0 12px}h2{font-size:15px;color:#f4a742;margin-top:24px}h3{font-size:14px;margin:0 0 8px;color:#e8e0cf}
.k{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}.k div{background:#172730;border:1px solid #2b4250;border-radius:6px;padding:8px 10px;font-size:12.5px;color:#9fb3bd}.k b{display:block;font-size:22px;color:#e8e0cf;font-variant-numeric:tabular-nums}
.ep{background:#172730;border:1px solid #2b4250;border-radius:6px;padding:10px 12px;margin-bottom:10px}.ep p{margin:6px 0 0}.fun{display:flex;flex-wrap:wrap;gap:4px}.f{display:flex;flex-direction:column;align-items:center;min-width:52px;background:#0d171d;border-radius:4px;padding:4px 6px}.f b{font-size:17px;font-variant-numeric:tabular-nums}.f small{font-size:11px;color:#9fb3bd}
.w{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:12.5px}td,th{padding:5px 4px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}th{color:#9fb3bd;font-weight:500;border-bottom:1px solid #2b4250}td:first-child,th:first-child{text-align:left}
tr.src td{text-align:left;white-space:normal;color:#9fb3bd;border-bottom:1px solid #2b4250;padding-bottom:8px;word-break:break-word}p{color:#9fb3bd;font-size:13px;line-height:1.6}
</style>
<h1>สถิติคนเล่น คดีหอจันทร์แรม</h1><div class=k><div>ผู้เล่นทั้งหมด<b>${all['players|']||0}</b></div><div>วันนี้ (คน)<b>${(days[DAY()]||{})['uniq|']||0}</b></div><div>เปิดเกม (ครั้ง)<b>${sum(tot,'visit|')}</b></div><div>กดปุ่มหน้าแรก<b>${sum(tot,'first|')}</b></div><div>เล่นจนจบ (ครั้ง)<b>${sum(tot,'end|')}</b></div><div>เปิดคิวอาร์กาแฟ<b>${sum(tot,'don|open')}</b></div><div>บันทึกคิวอาร์<b>${sum(tot,'don|save')}</b></div></div>
<h2>แต่ละตอน: เริ่ม → วันที่ไปถึง → จบ (นับเป็นเครื่อง)</h2>${eps.map(epCard).join('')||'<p>ยังไม่มีข้อมูล</p>'}
<p>เริ่ม = เครื่องที่กดเริ่มตอนนั้น · วันและจบ = เครื่องที่ไปถึง${since?' (เริ่มนับตั้งแต่ '+esc(since)+' เครื่องที่เล่นก่อนหน้านั้นไม่อยู่ในช่องวันและจบ)':''} · ตอนนาฬิกาชั่วโมงแสดงเป็นชั่วโมงที่ผ่านไป · จบทั้งหมด = จำนวนรอบที่จบ (เล่นซ้ำนับทุกรอบ)</p>
<h2>เลี้ยงกาแฟ</h2><div class=w><table><tr><th>ที่กด</th><th>เปิดคิวอาร์</th><th>บันทึกรูป</th></tr><tr><td>เมนูเลือกตอน</td><td>${don('open','menu')}</td><td>${don('save','menu')}</td></tr><tr><td>หน้าตอนจบ</td><td>${don('open','end')}</td><td>${don('save','end')}</td></tr>${don('open')||don('save')?`<tr><td>ก่อนแยกที่</td><td>${don('open')}</td><td>${don('save')}</td></tr>`:''}</table></div>
<p>นับเป็นครั้ง (ครั้งเดียวต่อการเปิดหน้า) · บันทึกรูป = กดบันทึกรูปคิวอาร์ไปสแกนในแอปธนาคาร (เกมไม่รู้ว่าโอนจริงหรือไม่)</p>
<h2>รายวัน (เวลาไทย)</h2><div class=w><table><tr><th>วัน</th><th>คน</th><th>ใหม่</th><th>เปิด</th><th>กดเริ่ม</th><th>เริ่มตอน</th><th>จบ</th><th>กาแฟ</th></tr>${ds.map(d=>row(d,days[d])).join('')||'<tr><td colspan=8>ยังไม่มีข้อมูล</td></tr>'}</table></div>
<p>คน = เครื่องที่ไม่ซ้ำกันในวันนั้น (เบราว์เซอร์เดียวกันนับหนึ่ง ล้างข้อมูลหรือเปลี่ยนเบราว์เซอร์นับใหม่) · เปิด = เปิดหน้าเกม · กดเริ่ม = กดปุ่มหลักของหน้าแรก (เริ่มคดีหรือเล่นต่อ) · เริ่มตอน = รอบที่เริ่มเล่นตอนใดตอนหนึ่ง · กาแฟ = เปิดคิวอาร์ · มาจาก direct = เปิดลิงก์ตรงหรือแอปที่ไม่บอกที่มา</p>`}
export default{async fetch(req,env){const url=new URL(req.url);let p=url.pathname;
  const S=()=>env.STATS.get(env.STATS.idFromName('main'));
  const fwd=async(path,max)=>{if(req.method!=='POST')return new Response('',{status:405});const t=await req.text();if(t.length>max)return new Response('',{status:413});return S().fetch('https://s'+path,{method:'POST',body:t})};
  if(p==='/api/hit'){try{return await fwd('/hit',300)}catch(e){return new Response('',{status:204})}}
  if(p==='/stats'){if(!env.STATS_KEY||url.searchParams.get('k')!==env.STATS_KEY)return new Response('Not found',{status:404});
    const o=await (await S().fetch('https://s/all')).json();return new Response(page(o),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})}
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
emit('main', "const F=" + json.dumps(code) + ";" + META + WORKER,
     '[[services]]\nbinding="IMG"\nservice="dorm-case-img"\n[[services]]\nbinding="BG"\nservice="dorm-case-bg"\n'
     '[[durable_objects.bindings]]\nname="STATS"\nclass_name="Stats"\n[[migrations]]\ntag="v1"\nnew_sqlite_classes=["Stats"]\n')
