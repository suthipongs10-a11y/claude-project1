// ที่เก็บเซฟสำรอง: เบราว์เซอร์ที่ไม่ยอมให้เก็บข้อมูล (ปิดคุกกี้ทั้งหมด บางแอปแชต) localStorage จะ error หรือเขียนไม่ติด
// ใช้ที่เก็บจำลองแทน จำไว้ใน window.name ของแท็บนี้ รีเฟรชแล้วเซฟยังอยู่ ปิดแท็บแล้วหาย · window.NOSTORE=true ให้เกมบอกผู้เล่นตรง ๆ
// ต้องเป็นสคริปต์แรกของหน้า · ข้อมูลเข้าสู่ระบบ (dormcase_acc) ไม่เขียนลง window.name
(function(){
  var ok=false;try{var L=window.localStorage,k='dormcase_probe';L.setItem(k,'1');ok=L.getItem(k)==='1';L.removeItem(k)}catch(e){
    // เต็มแต่มีของอยู่แล้ว: ยังอ่านเซฟเดิมได้ ไม่สลับไปที่เก็บจำลอง
    try{ok=window.localStorage.length>0}catch(x){}}
  if(ok)return;
  var TAG='dcs1:',m=new Map();
  try{if(window.name.indexOf(TAG)===0){var o=JSON.parse(window.name.slice(TAG.length));Object.keys(o).forEach(function(k){if(typeof o[k]==='string')m.set(k,o[k])})}}catch(e){}
  function keep(){try{var o={};m.forEach(function(v,k){if(k!=='dormcase_acc')o[k]=v});window.name=TAG+JSON.stringify(o)}catch(e){}}
  var S={getItem:function(k){k=String(k);return m.has(k)?m.get(k):null},setItem:function(k,v){m.set(String(k),String(v));keep()},
    removeItem:function(k){m.delete(String(k));keep()},clear:function(){m.clear();keep()},key:function(i){return Array.from(m.keys())[i]||null}};
  Object.defineProperty(S,'length',{get:function(){return m.size}});
  try{Object.defineProperty(window,'localStorage',{value:S,configurable:true});window.NOSTORE=window.localStorage===S}catch(e){}
})();
