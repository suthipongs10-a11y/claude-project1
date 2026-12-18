// ตัวช่วยร่วมของชุดทดสอบ: ใส่ลงหน้าเว็บด้วย page.addInitScript(INPAGE)
// __fill({doer,method,motive,boss}) กรอกแบบฟอร์มสรุปคดีผ่านปุ่มจริง (แผ่นเลือกด้านล่าง) คืนรายการช่องที่เลือกไม่ได้
// __submit() กดยื่นสรุปคดี · __opts(k) รายการตัวเลือกที่เปิดอยู่ของช่อง k
const INPAGE=()=>{
  const tabFile=()=>document.querySelector('[data-tab=file]')?.click();
  window.__opts=k=>{tabFile();const b=document.querySelector(`[data-a=slot][data-k=${k}]`);if(!b)return[];b.click();
    const o=[...document.querySelectorAll('[data-a=opt]')].map(x=>x.dataset.v);document.querySelector('#sheet [data-a=close]')?.click();return o};
  window.__fill=c=>{const miss=[];tabFile();
    for(const k of ['doer','method','motive','boss']){if(c[k]==null)continue;const b=document.querySelector(`[data-a=slot][data-k=${k}]`);if(!b){miss.push(k);continue}b.click();
      const o=document.querySelector(`[data-a=opt][data-v="${c[k]}"]`);if(o)o.click();else{miss.push(k+':'+c[k]);document.querySelector('#sheet [data-a=close]')?.click()}}
    return miss};
  window.__submit=()=>{tabFile();const b=document.querySelector('[data-a=submit]');if(!b||b.disabled)return false;b.click();return true};
};
// คำตอบที่ถูกของแต่ละซีซัน (ไว้ทดสอบเท่านั้น)
const TRUE={s1:{doer:'chom',method:'cut',motive:'bill',boss:'wit'},s2:{doer:'thana',method:'watch',motive:'bribe',boss:'kru'}};
module.exports={INPAGE,TRUE};
