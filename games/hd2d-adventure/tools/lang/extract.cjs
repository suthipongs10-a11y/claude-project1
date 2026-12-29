// Every Thai text of the game a player can see, as { th, where:[file], kind, vars, ctx }. A chain of + with Thai in it counts as one text with {0} {1}: the
// same joining is done when the texts are put behind a table, so the key fits
const fs=require('fs'),ac=require('/tmp/claude-0/s/620104826652/scratchpad/i18n/tool/node_modules/acorn'),G=process.env.G+'/',TH=/[\u0E00-\u0E7F]/;
const NO=/^src\/somsee|^server\/(admin|test|count|limits|might|files|realm|ws)/;
const files=[...fs.readdirSync(G+'src').filter(f=>f.endsWith('.js')).map(f=>'src/'+f),...fs.readdirSync(G+'server').filter(f=>f.endsWith('.mjs')).map(f=>'server/'+f)].filter(f=>!NO.test(f)).sort();
/* these two answer the owner too: only the lines players read */const OWN={'server/guard.mjs':[30,86,89,98,113,146,147],'server/somsee.mjs':[32,86,87,88,89,90,91,107,108,109,...(process.env.SPAN||'').split(',').map(Number)]};const E=new Map(),odd=[];
const isStr=q=>q.type==='Literal'&&typeof q.value==='string'||q.type==='TemplateLiteral';
for(const f of files){const s=fs.readFileSync(G+f,'utf8'),T=ac.parse(s,{ecmaVersion:'latest',sourceType:'module'});
 const cut=q=>s.slice(q.start,q.end).replace(/\s+/g,' ').slice(0,170);
 const add=(th,vars,at,ctx,prop)=>{const ln=s.slice(0,at).split('\n').length,own=OWN[f];if(own&&!own.includes(ln))return;const e=E.get(th)||{th,where:[],vars:vars.map(cut),ctx:null,prop};if(!e.where.includes(f))e.where.push(f);if(ctx&&!e.ctx)e.ctx=ctx;e.n=(e.n||0)+1;e.at||=f+':'+s.slice(0,at).split('\n').length;e.raw||=s.slice(Math.max(0,at-70),at+70);E.set(th,e)};
 /** pieces of a text: strings and expressions */
 const flat=q=>{if(q.type==='Literal'&&typeof q.value==='string')return[q.value];if(q.type==='TemplateLiteral'){const L=[];q.quasis.forEach((x,i)=>{if(x.value.cooked)L.push(x.value.cooked);if(i<q.expressions.length)L.push(q.expressions[i])});return L.length?L:['']}
  if(q.type==='BinaryExpression'&&q.operator==='+'){const a=flat(q.left),b=q.right,strL=a.some(x=>typeof x==='string');if(strL||isStr(b))return[...(strL?a:[q.left]),...flat2(b)]}return[q]};
 const flat2=q=>isStr(q)?flat(q):[q]; // a bracket on the right stays its own
 const walk=(q,ctx,prop)=>{if(!q||typeof q!=='object')return;if(Array.isArray(q))return q.forEach(x=>walk(x,ctx,prop));
  if(q.type==='Literal'&&q.regex){if(TH.test(q.regex.pattern))odd.push(f+' /'+q.regex.pattern+'/');return}
  if(isStr(q)||q.type==='BinaryExpression'&&q.operator==='+'){const L=flat(q);if(L.some(x=>typeof x==='string')){let th='',V=[];for(const x of L)if(typeof x==='string')th+=x.replace(/[{}]/g,'\\$&');else{th+=`{${V.length}}`;V.push(x)}if(TH.test(th))add(th,V,q.start,ctx,prop);V.forEach(x=>walk(x,TH.test(th)?th:ctx,prop));return}}
  if(q.type==='BinaryExpression'&&/==/.test(q.operator)||q.type==='CallExpression'&&/^(includes|startsWith|endsWith|indexOf|split|replace|replaceAll|test|match)$/.test(q.callee?.property?.name||'')){const o=JSON.stringify(q,(k,v)=>k==='start'||k==='end'?undefined:v);if(q.type==='BinaryExpression'?[q.left,q.right].some(x=>isStr(x)&&TH.test(cut(x))):q.arguments.some(x=>isStr(x)&&TH.test(cut(x))))odd.push(f+' '+cut(q))}
  for(const k in q)if(k!=='type'&&q[k]&&typeof q[k]==='object')walk(q[k],ctx,q.type==='Property'&&k==='value'?(q.key.name||q.key.value):prop)};
 walk(T,null,'')}
fs.writeFileSync(process.env.S+'/i18n/js.json',JSON.stringify([...E.values()],null,0));fs.writeFileSync(process.env.S+'/i18n/odd.txt',odd.join('\n'));
console.log(E.size,[...E.keys()].reduce((a,b)=>a+b.length,0),'odd',odd.length);const by={};for(const e of E.values())by[e.where[0]]=(by[e.where[0]]||0)+1;console.log(JSON.stringify(by));
