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
js = "const F=" + json.dumps(files) + """;
export default{fetch(req){let p=new URL(req.url).pathname;if(p==='/')p='/index.html';const f=F[p];
if(!f)return new Response('Not found',{status:404});
return new Response(Uint8Array.from(atob(f[1]),c=>c.charCodeAt(0)),{headers:{'content-type':f[0],'cache-control':p.endsWith('.png')?'public,max-age=86400':'no-cache'}})}};"""
open(os.path.join(out, 'index.js'), 'w').write(js)
open(os.path.join(out, 'wrangler.toml'), 'w').write('name="dorm-case"\nmain="index.js"\ncompatibility_date="2026-06-01"\nworkers_dev=true\n')
