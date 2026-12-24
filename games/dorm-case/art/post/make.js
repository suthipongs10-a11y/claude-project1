// ประกอบภาพโปสต์: node art/post/make.js <เลขแบบ> <ภาพจาก art/poster.py> <ไฟล์ออก.jpg>
const {chromium}=require('playwright'),path=require('path');(async()=>{const [n,i,o]=process.argv.slice(2),b=await chromium.launch({args:['--allow-file-access-from-files']}),p=await b.newPage({viewport:{width:1080,height:1350}});
await p.goto('file://'+path.join(__dirname,'poster.html')+'?n='+n+'&i='+encodeURIComponent('file://'+path.resolve(i)));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);await p.screenshot({path:o,type:'jpeg',quality:92});await b.close()})()
