// ชุดสีประจำตอน: node art/palette.js <ออก.css>  ได้หนึ่งแถวต่อตอนไว้วางใน index.html (และ <ออก.css>.html ไว้ดูด้วยตา) บอก LOW ถ้าความต่างสีไม่พอ
const lch=(L,C,H)=>{const h=H*Math.PI/180,f=c=>{const a=c*Math.cos(h),b=c*Math.sin(h),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
  return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]};
  let c=C;while(c>0&&f(c).some(x=>x<-.0005||x>1.0005))c-=.004;return '#'+f(Math.max(c,0)).map(x=>{x=Math.min(1,Math.max(0,x));x=x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;return Math.round(x*255).toString(16).padStart(2,'0')}).join('')};
const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
// id: [lampL,lampC,lampH, bgH,bgC, stampH, paperH,paperC]
const P={s1:[.79,.145,68,225,.026,32,85,.035],s2:[.79,.13,352,345,.036,358,30,.02],s3:[.88,.15,98,75,.012,45,95,.045],s4:[.73,.165,28,255,.045,25,75,.02],s5:[.80,.115,200,215,.05,215,200,.018],
 s6:[.80,.15,155,165,.03,160,140,.022],s7:[.87,.17,117,110,.026,130,108,.035],s8:[.83,.075,75,65,.028,48,78,.06],s9:[.76,.15,312,300,.045,315,70,.02],s10:[.80,.09,250,258,.036,255,250,.012],
 s11:[.78,.135,300,295,.045,300,300,.014],s12:[.86,.17,120,165,.034,155,130,.02],s13:[.86,.09,185,220,.03,205,210,.012],s14:[.84,.13,85,272,.05,272,85,.022],s15:[.80,.125,230,262,.05,240,240,.014],s16:[.82,.125,350,325,.045,345,350,.014],
 s17:[.83,.13,172,250,.05,185,190,.014],s18:[.82,.135,62,238,.032,38,72,.022],
 s19:[.79,.135,12,282,.040,12,40,.018],s20:[.83,.13,142,195,.032,150,110,.02],
 s21:[.82,.125,52,222,.034,48,80,.034],s22:[.87,.14,92,290,.044,20,90,.03],s23:[.80,.13,10,165,.022,14,40,.026],s24:[.84,.10,205,255,.036,30,85,.024],
 s25:[.87,.135,84,18,.05,25,80,.036],s26:[.85,.125,162,208,.040,32,150,.018],s27:[.80,.135,36,275,.046,262,88,.030],s28:[.88,.155,108,152,.034,25,85,.032],s29:[.83,.105,240,318,.044,350,75,.026],
 s30:[.84,.135,45,195,.034,28,82,.034],s31:[.77,.170,14,285,.038,20,95,.026],s32:[.86,.105,195,262,.040,240,215,.014],s33:[.87,.140,86,338,.040,350,80,.030],
 s34:[.85,.125,128,232,.030,28,100,.022],s35:[.80,.150,350,205,.036,350,80,.020],s36:[.88,.120,72,312,.046,20,70,.032],s37:[.84,.140,30,250,.044,25,82,.028],
 s38:[.86,.135,74,152,.034,26,88,.032],
 s39:[.79,.150,42,292,.040,25,74,.034],
 s40:[.88,.110,18,48,.034,24,84,.040],
 s41:[.86,.095,305,232,.034,345,90,.022],
 s42:[.92,.125,104,262,.050,22,88,.030]};
const css=[],show=[];for(const [id,[l,c,h,bh,bc,sh,ph,pc]] of Object.entries(P)){const v={night:lch(.205,bc*.8,bh),deep:lch(.165,bc*.65,bh),panel:lch(.275,bc,bh),sheet:lch(.235,bc*.9,bh),line:lch(.40,bc*1.25,bh),dim:lch(.765,bc*.9,bh),lamp:lch(l,c,h),onlamp:lch(.2,.03,h),onlamp2:lch(.34,.05,h),paper:lch(.925,pc,ph),ink:lch(.29,.02,bh),sub:lch(.43,.03,ph),stamp:lch(.50,.16,sh),hot:lch(.62,.17,sh)};
 const T=[['lamp/night',v.lamp,v.night,7],['lamp/panel',v.lamp,v.panel,5],['dim/panel',v.dim,v.panel,5],['dim/night',v.dim,v.night,6],['paper/panel',v.paper,v.panel,9],['ink/paper',v.ink,v.paper,9],['sub/paper',v.sub,v.paper,5.5],['stamp/paper',v.stamp,v.paper,4.5],['onlamp/lamp',v.onlamp,v.lamp,6],['onlamp2/lamp',v.onlamp2,v.lamp,4.5]];
 T.forEach(([n,a,b,m])=>{const r=cr(a,b);if(r<m)console.error('LOW',id,n,r.toFixed(2),'<',m)});
 css.push(`[data-ep=${id}]{`+Object.entries(v).filter(([k])=>k!=='hot').map(([k,x])=>`--${k}:${x}`).join(';')+'}');show.push([id,v])}
require('fs').writeFileSync(process.argv[2],css.join('\n')+'\n');
require('fs').writeFileSync(process.argv[2]+'.html','<body style="margin:0;font:14px sans-serif;display:grid;grid-template-columns:repeat(8,150px);gap:6px;background:#000">'+show.map(([id,v])=>`<div style="background:${v.night};color:${v.paper};padding:8px"><b style="color:${v.lamp}">${id} title</b><div style="background:${v.panel};border:1px solid ${v.line};padding:6px;margin:6px 0">panel <span style="color:${v.dim}">dim</span></div><div style="background:${v.paper};color:${v.ink};padding:6px"><b style="color:${v.stamp}">หัวข้อ</b><br>ink <span style="color:${v.sub}">sub</span></div><div style="background:${v.lamp};color:${v.onlamp};padding:8px;margin-top:6px">ปุ่มหลัก <small style="color:${v.onlamp2}">small</small></div></div>`).join(''));
