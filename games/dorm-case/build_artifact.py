#!/usr/bin/env python3
"""สร้างโฟลเดอร์สำหรับหน้าสำรองใน claude.ai: python3 build_artifact.py <โฟลเดอร์ปลายทาง>
หน้าสำรองเก็บได้ไม่เกิน 512 ไฟล์ จึงต่อ lifeN.js ท้าย caseN.js ของทุกตอน และแก้รายการไฟล์ใน episodes.js ให้ตรงกัน เนื้อหาเหมือนลิงก์จริงทุกอย่าง
ไฟล์ที่เขียน: caseN.js ที่รวมแล้วและ episodes.js เท่านั้น ไฟล์อื่นส่งจากโฟลเดอร์เกมตามเดิม และต้องเอา lifeN.js เก่าออกจากหน้าสำรอง"""
import sys,re,os
here=os.path.dirname(os.path.abspath(__file__));out=sys.argv[1];os.makedirs(out,exist_ok=True)
rd=lambda f:open(os.path.join(here,f),encoding='utf-8').read()
ep=rd('episodes.js');n=0
def one(m):
    global n
    k=m.group(1);n+=1
    open(os.path.join(out,f'case{k}.js'),'w',encoding='utf-8').write(rd(f'case{k}.js').rstrip()+'\n;\n'+rd(f'life{k}.js'))
    return f'"case{k}.js"'
ep=re.sub(r'"case(\d+)\.js",\s*"life\1\.js"',one,ep)
assert n and not re.search(r'"life\d+\.js"',ep),'ยังมีไฟล์ life เหลือใน episodes.js'
open(os.path.join(out,'episodes.js'),'w',encoding='utf-8').write(ep);print('รวมแล้ว',n,'ตอน')
