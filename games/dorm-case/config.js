// ตั้งค่าของเจ้าของเกม: ปุ่ม "เลี้ยงกาแฟทีมงาน" ขึ้นที่เมนูเลือกตอนและหน้าตอนจบเมื่อมี window.DONATE เท่านั้น
// เปลี่ยนคิวอาร์: แทนไฟล์ img/qr.png · ปิดปุ่ม: ใส่ // หน้าบรรทัดล่าง
// คิวอาร์เดียวกันใช้ในการ์ดผู้สนับสนุน 49 บาท (support.js) ปิดปุ่มกาแฟแล้วการ์ดนั้นยังใช้ img/qr.png
window.DONATE={qr:'img/qr.png',note:'ขอบคุณที่เล่นมาถึงตรงนี้ ค่าขนม ชา กาแฟ ทุกแก้วช่วยให้มีคดีตอนต่อไป'};
// กลุ่มคนเล่น (group.js): null = ปิด ไม่มีอะไรเกี่ยวกับกลุ่มขึ้นเลย · เปิด: ใส่ลิงก์กลุ่มหนึ่งกลุ่ม หรืออาร์เรย์ไม่เกินสองกลุ่ม ลิงก์ต้องขึ้นต้นด้วย https://
// kind: 'facebook' (กลุ่มเฟซบุ๊ก) 'line' (โอเพนแชตไลน์ มีปุ่มคัดลอกลิงก์ให้ด้วย) 'other' · name ไม่บังคับ แสดงใต้คำอธิบาย
// ตัวอย่าง: window.GROUP={url:'https://www.facebook.com/groups/xxxx',kind:'facebook',name:'กลุ่มคนอ่านคดีจันทร์แรม'};
// สองกลุ่ม: window.GROUP=[{url:'https://www.facebook.com/groups/xxxx',kind:'facebook',name:'กลุ่มคนอ่านคดีจันทร์แรม'},{url:'https://line.me/ti/g2/xxxx',kind:'line',name:'กลุ่มคนอ่านคดีจันทร์แรม'}];
window.GROUP={url:'https://www.facebook.com/groups/rrstudiogame',kind:'facebook',name:'RR Studio Game'};
