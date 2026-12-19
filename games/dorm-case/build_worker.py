"""Bundle the game into a single Cloudflare Worker script: python3 build_worker.py <out_dir>"""
import base64, json, os, sys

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
WORKER = r"""
const DAY=()=>new Date(Date.now()+7*3600e3).toISOString().slice(0,10); // วันตามเวลาไทย
const clean=(s,n)=>String(s||'').replace(/[^a-zA-Z0-9._-]/g,'').slice(0,n);
export class Stats{constructor(state){this.st=state.storage}
  async fetch(req){const u=new URL(req.url);
    if(u.pathname==='/hit'){const b=await req.json(),day=DAY(),ev=clean(b.e,8),d=clean(b.d,40),uid=clean(b.u,24);
      if(!['visit','start','end','don'].includes(ev)||uid.length<8)return new Response('bad',{status:400});
      const inc=async k=>this.st.put(k,((await this.st.get(k))||0)+1);
      await inc('c|'+day+'|'+ev+'|'+d);
      if(ev==='visit'){if(!(await this.st.get('u|'+day+'|'+uid))){await this.st.put('u|'+day+'|'+uid,1);await inc('c|'+day+'|uniq|')}
        if(!(await this.st.get('p|'+uid))){await this.st.put('p|'+uid,day);await inc('c|'+day+'|new|');await inc('c|all|players|')}}
      if(ev==='start'&&!(await this.st.get('s|'+d+'|'+uid))){await this.st.put('s|'+d+'|'+uid,1);await inc('c|all|played|'+d)}
      return new Response('ok')}
    const m=await this.st.list({prefix:'c|'}),o={};for(const [k,v] of m)o[k.slice(2)]=v;return Response.json(o)}}
const EPN={s1:'ตอน 1',s2:'ตอน 2',s3:'ตอน 3',s4:'ตอน 4',s5:'ตอน 5',s6:'ตอน 6',s7:'ตอน 7',s8:'ตอน 8',s9:'ตอน 9',s10:'ตอน 10'};
function page(o){const days={},all={};for(const k in o){const [day,ev,d]=k.split('|');if(day==='all'){all[ev+'|'+d]=o[k];continue}(days[day]=days[day]||{})[ev+'|'+d]=o[k]}
  const sum=(r,p)=>Object.keys(r).filter(k=>k.startsWith(p)).reduce((a,k)=>a+r[k],0),list=(r,p,f)=>Object.keys(r).filter(k=>k.startsWith(p)).sort((a,b)=>r[b]-r[a]).map(k=>(f?f(k.slice(p.length)):k.slice(p.length))+' '+r[k]).join(' · ')||'-';
  const ds=Object.keys(days).sort().reverse(),tot={};ds.forEach(d=>{for(const k in days[d])tot[k]=(tot[k]||0)+days[d][k]});
  const epn=x=>EPN[x]||x,row=(n,r)=>`<tr><td>${n}</td><td>${r['uniq|']||0}</td><td>${r['new|']||0}</td><td>${sum(r,'visit|')}</td><td>${sum(r,'start|')}</td><td>${sum(r,'end|')}</td><td>${r['don|open']||0}</td><td>${list(r,'visit|')}</td></tr>`;
  return `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><title>สถิติคนเล่น</title>
<style>body{font-family:system-ui,sans-serif;background:#0d171d;color:#e8e0cf;margin:0;padding:16px;max-width:900px;margin:auto}h1{font-size:20px;color:#f4a742}h2{font-size:15px;color:#f4a742;margin-top:24px}
.k{display:flex;gap:8px;flex-wrap:wrap}.k div{background:#172730;border:1px solid #2b4250;border-radius:6px;padding:10px 14px;min-width:110px}.k b{display:block;font-size:24px;font-variant-numeric:tabular-nums}
.w{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #2b4250;padding:6px 8px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}td:first-child,th:first-child,td:last-child,th:last-child{text-align:left;white-space:normal;min-width:220px}th{color:#9fb3bd;font-weight:500}p{color:#9fb3bd;font-size:13px;line-height:1.6}</style>
<h1>สถิติคนเล่น คดีหอจันทร์แรม</h1><div class=k><div>ผู้เล่นทั้งหมด<b>${all['players|']||0}</b></div><div>วันนี้ (คน)<b>${(days[DAY()]||{})['uniq|']||0}</b></div><div>เปิดเกมทั้งหมด (ครั้ง)<b>${sum(tot,'visit|')}</b></div><div>เล่นจนจบ (ครั้ง)<b>${sum(tot,'end|')}</b></div><div>เปิดคิวอาร์กาแฟ<b>${tot['don|open']||0}</b></div><div>กดบันทึกคิวอาร์<b>${tot['don|save']||0}</b></div></div>
<h2>แต่ละตอน</h2><div class=w><table><tr><th>ตอน</th><th>คนที่เริ่มเล่น</th><th>จบ (ครั้ง)</th><th>ตอนจบที่ได้</th></tr>${Object.keys(EPN).filter(e=>all['played|'+e]||sum(tot,'end|'+e+'.')).map(e=>`<tr><td>${EPN[e]}</td><td>${all['played|'+e]||0}</td><td>${sum(tot,'end|'+e+'.')}</td><td>${list(tot,'end|'+e+'.')}</td></tr>`).join('')||'<tr><td colspan=4>ยังไม่มีข้อมูล</td></tr>'}</table></div>
<h2>รายวัน (เวลาไทย)</h2><div class=w><table><tr><th>วัน</th><th>คน</th><th>คนใหม่</th><th>เปิดเกม</th><th>เริ่มตอน</th><th>จบ</th><th>เปิดคิวอาร์</th><th>มาจาก</th></tr>${ds.map(d=>row(d,days[d])).join('')||'<tr><td colspan=8>ยังไม่มีข้อมูล</td></tr>'}</table></div>
<p>คน = เครื่องที่ไม่ซ้ำกันในวันนั้น (เบราว์เซอร์เดียวกันนับหนึ่ง ล้างข้อมูลหรือเปลี่ยนเบราว์เซอร์นับใหม่) · มาจาก direct = เปิดลิงก์ตรงหรือแอปที่ไม่บอกที่มา · เริ่มนับตั้งแต่วันที่ติดตั้งตัวนับ</p>`}
export default{async fetch(req,env){const url=new URL(req.url);let p=url.pathname;
  const S=()=>env.STATS.get(env.STATS.idFromName('main'));
  if(p==='/api/hit'){if(req.method!=='POST')return new Response('',{status:405});try{const t=await req.text();if(t.length>300)return new Response('',{status:413});return await S().fetch('https://s/hit',{method:'POST',body:t})}catch(e){return new Response('',{status:204})}}
  if(p==='/stats'){if(!env.STATS_KEY||url.searchParams.get('k')!==env.STATS_KEY)return new Response('Not found',{status:404});
    const o=await (await S().fetch('https://s/all')).json();return new Response(page(o),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})}
  if(p==='/')p='/index.html';const f=F[p];
  if(!f)return new Response('Not found',{status:404});
  return new Response(Uint8Array.from(atob(f[1]),c=>c.charCodeAt(0)),{headers:{'content-type':f[0],'cache-control':p.endsWith('.png')?'public,max-age=86400':'no-cache'}})}};"""
js = "const F=" + json.dumps(files) + ";" + WORKER
open(os.path.join(out, 'index.js'), 'w').write(js)
open(os.path.join(out, 'wrangler.toml'), 'w').write('name="dorm-case"\nmain="index.js"\ncompatibility_date="2026-06-01"\nworkers_dev=true\n'
  '[[durable_objects.bindings]]\nname="STATS"\nclass_name="Stats"\n[[migrations]]\ntag="v1"\nnew_sqlite_classes=["Stats"]\n')
