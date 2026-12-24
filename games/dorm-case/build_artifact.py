#!/usr/bin/env python3
"""สร้างโฟลเดอร์สำหรับหน้าสำรองใน claude.ai: python3 build_artifact.py <โฟลเดอร์ปลายทาง>
หน้าสำรองเก็บได้ไม่เกิน 512 ไฟล์ จึงต่อ lifeN.js ท้าย caseN.js ของทุกตอน และแก้รายการไฟล์ใน episodes.js ให้ตรงกัน เนื้อหาเหมือนลิงก์จริงทุกอย่าง
ภาพของแฟ้มลับที่ 2 (ฉากและหน้าคน) ฝังเป็นข้อมูลใน sf2x.js ไฟล์เดียว (window.XIMG) files.js โหลดก่อนเปิดแฟ้มเมื่อมี window.XSRC ภาพเหล่านั้นจึงไม่ต้องส่งแยก ยกเว้น bg/u_live.png (ปกบนชั้นแฟ้ม)
ภาพของซีซั่น 3 ฝังหน้า caseN.js ของตอนนั้น และ bg/cover3.png ฝังใน episodes.js (ห้ามส่งไฟล์ภาพเหล่านี้แยก)
ไฟล์ที่เขียน: caseN.js ที่รวมแล้ว episodes.js และ sf2x.js เท่านั้น ไฟล์อื่นส่งจากโฟลเดอร์เกมตามเดิม และต้องเอา lifeN.js เก่าออกจากหน้าสำรอง"""
import sys,re,os
here=os.path.dirname(os.path.abspath(__file__));out=sys.argv[1];os.makedirs(out,exist_ok=True)
sys.dont_write_bytecode=True;sys.path.insert(0,here)
from release import staged
here=staged(here,out)# ตัดตอนที่ยังไม่ปล่อย ถ้ามีโฟลเดอร์ src ให้ส่งไฟล์จากที่นั่นแทนโฟลเดอร์เกม
rd=lambda f:open(os.path.join(here,f),encoding='utf-8').read()
ep=rd('episodes.js');n=0
def one(m):
    global n
    k=m.group(1);n+=1
    open(os.path.join(out,f'case{k}.js'),'w',encoding='utf-8').write(rd(f'case{k}.js').rstrip()+'\n;\n'+rd(f'life{k}.js'))
    return f'"case{k}.js"'
ep=re.sub(r'"case(\d+)\.js",\s*"life\1\.js"',one,ep)
assert n and not re.search(r'"life\d+\.js"',ep),'ยังมีไฟล์ life เหลือใน episodes.js'
open(os.path.join(out,'episodes.js'),'w',encoding='utf-8').write(ep+"\nwindow.XSRC={f2:'sf2x.js'};\n");print('รวมแล้ว',n,'ตอน')
import base64
imgs=[f'bg/u_{k}{a}.png' for k in ('live','box','lot','alley','post','open','tail') for a in ('','_a')]+[f'img/{k}{a}.png' for k in ('tonlive','mon','meng','hom','chok','soem') for a in ('','_a')]
import json
pack=lambda L:{p:'data:image/png;base64,'+base64.b64encode(open(os.path.join(here,p),'rb').read()).decode() for p in L}
setx=lambda X:'window.XIMG=Object.assign(window.XIMG||{},'+json.dumps(X)+');\n'
X=pack(imgs)
open(os.path.join(out,'sf2x.js'),'w').write(setx(X));print('sf2x.js',sum(map(len,X.values()))//1024,'KB')
# ซีซั่น 3: ภาพฉากและหน้าคนของแต่ละตอนฝังไว้หน้าไฟล์ตอนนั้น (โหลดพร้อมตอน) ภาพปกฝังใน episodes.js เพราะหน้าแรกใช้ก่อนโหลดตอน
S3={'17':([f'bg/u_{k}{a}.png' for k in ('desk','qa','srv','glass','pantry','lob','mom','barn','bend') for a in ('','_a')],[f'img/{k}{a}.png' for k in ('wari','phatchara','bird','sasi','chalit','nik','wa','ampai','sajee','phat') for a in ('','_a')])}
for k,(b,i) in S3.items():
    f=os.path.join(out,f'case{k}.js');t=open(f,encoding='utf-8').read();open(f,'w',encoding='utf-8').write(setx(pack(b+i))+t);print(f'case{k}.js',os.path.getsize(f)//1024,'KB')
f=os.path.join(out,'episodes.js');t=open(f,encoding='utf-8').read();open(f,'w',encoding='utf-8').write(setx(pack(['bg/cover3.png']))+t)
