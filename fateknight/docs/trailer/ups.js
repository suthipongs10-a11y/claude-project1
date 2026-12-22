// ESRGAN x4 in Chromium: node ups.js model outdir files...
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const fs=require('fs'),path=require('path'),http=require('http');
const root=__dirname+'/up/node_modules';
const srv=http.createServer((q,r)=>{const f=root+decodeURIComponent(q.url.split('?')[0]); if(q.url==='/'){r.setHeader('content-type','text/html');return r.end('<html></html>')} if(!fs.existsSync(f)){r.statusCode=404;return r.end()} if(f.endsWith('.js'))r.setHeader('content-type','text/javascript'); if(f.endsWith('.wasm'))r.setHeader('content-type','application/wasm'); r.setHeader('Cross-Origin-Opener-Policy','same-origin'); fs.createReadStream(f).pipe(r)});
(async()=>{ const [,,model,out,...files]=process.argv; fs.mkdirSync(out,{recursive:true}); await new Promise(r=>srv.listen(0,r)); const U='http://localhost:'+srv.address().port;
 const b=await chromium.launch({args:['--no-sandbox']}); const p=await b.newPage(); p.on('console',m=>console.log('>',m.text().slice(0,200))); p.on('pageerror',e=>console.log('ERR',String(e).slice(0,200))); await p.goto(U+'/');
 await p.addScriptTag({url:U+'/@tensorflow/tfjs/dist/tf.min.js'}); await p.addScriptTag({url:U+'/@tensorflow/tfjs-backend-wasm/dist/tf-backend-wasm.min.js'});
 const mdir=root+'/@upscalerjs/'+model.split(':')[0]; const umd=mdir+'/dist/umd'; const want=model.split(':')[1]; 
 const js=execf(umd,want); await p.addScriptTag({path:js}); await p.addScriptTag({url:U+'/upscaler/dist/browser/umd/upscaler.min.js'});
 console.log(js, await p.evaluate(async U=>{tf.wasm.setWasmPaths(U+'/@tensorflow/tfjs-backend-wasm/dist/'); const ok=await tf.setBackend('wasm'); await tf.ready(); return ok+tf.getBackend()+Object.keys(window).filter(k=>/esrgan|upscal/i.test(k))},U));
 for(const f of files){ const t=Date.now(); const r=await p.evaluate(async([d,U,m,w])=>{ const g=Object.keys(window).find(k=>/esrgan/i.test(k)); const M=window[g].default||window[g]; if(!window.up) window.up=new Upscaler({model:{...(typeof M==='function'?M():M), path:U+'/@upscalerjs/'+m+'/models/'+w+'/model.json'}});
   const im=new Image(); im.src=d; await im.decode(); return await window.up.upscale(im,{patchSize:64,padding:6,output:'base64'}) },['data:image/png;base64,'+fs.readFileSync(f).toString('base64'),U,model.split(':')[0],want]);
   fs.writeFileSync(out+'/'+path.basename(f).replace(/\.\w+$/,'')+'.png',Buffer.from(r.split(',')[1],'base64')); console.log(path.basename(f),Date.now()-t,'ms'); }
 await b.close(); srv.close(); })();
function execf(d,w){ const all=[]; (function k(x){for(const e of fs.readdirSync(x,{withFileTypes:true})) e.isDirectory()?k(x+'/'+e.name):/\.min\.js$/.test(e.name)&&all.push(x+'/'+e.name)})(d); return all.find(a=>a.includes(w))||(console.log(all),process.exit(1)); }
