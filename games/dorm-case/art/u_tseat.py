# ตู้นั่งกลางดึก: เบาะไม้สองฝั่ง คนหลับคอพับ หน้าต่างเปิดลมเข้า พัดลมเพดาน ไฟหรี่ เบาะเดี่ยวว่างหนึ่งที่ มีผ้าห่มพับกับหมวกใบหนึ่ง
from u_s30lib import *
from u_s20lib import sitter
CAM=(-.28,-2.7,2.02);LOOK=(.12,3.2,.88)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=('#7ab0e0','#f8dcb8',1.0) if day else ('#0a1430','#2a3a68',.8),exposure=.45 if day else 1.55,seed=953);r=random.Random(12);W=1.62;cr=mat('#c8d0b8','gloss',rough=.45,var=.14);gn=mat('#3f6e5c','gloss',rough=.4,var=.2);wd=mat('#7a5436','wood',rough=.4,var=.3);st=mat('#b0b6b8','metal',rough=.28,var=.15);y0,y1=-4,9.2;ym=(y0+y1)/2;L=y1-y0
    planks(-W,W,y0,y1,('#5a4636','#52402f','#644e3a'),.22,4,0,.6);n=14;V=[];F=[]
    for i in range(n+1):a=math.pi*i/n;V+=[(W*math.cos(a),y0,2.25+.42*math.sin(a)),(W*math.cos(a),y1,2.25+.42*math.sin(a))]
    mesh(V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],cr,True);[tube([(W*.99*math.cos(math.pi*i/12),j*1.3-3.9,2.24+.41*math.sin(math.pi*i/12)) for i in range(13)],.013,wd) for j in range(11)]
    for q in(-1,1):
        box(q*(W+.02),ym,0,.05,L,.86,gn,0);box(q*(W+.02),ym,1.78,.05,L,.50,cr,0);box(q*(W-.01),ym,.86,.09,L,.05,wd,.01);box(q*(W-.01),ym,1.76,.07,L,.04,wd,.01)
        for j in range(11):box(q*(W+.01),j*1.3-3.9,.86,.07,.12,.92,cr,.01)
        for j in range(10):y=j*1.3-3.25;box(q*(W),y,1.46-.12*(j%3),.03,1.16,.34+.12*(j%3),mat('#5a6a5a','gloss',rough=.3,var=.2),.006)
        k=grp();passing(ph,4.2,-.9,day,3.0,7,1,seed=4+q);endgrp(k,(q*W,2,0),-90*q)
        [tube([(q*(W-.42),y0,2.02),(q*(W-.42),y1,2.02)],.014,st),[tube([(q*(W-.02),j*.32-3.9,2.00),(q*(W-.42),j*.32-3.9,2.02)],.007,st) for j in range(41)]]
        for j in range(9):r.random()<.62 and (lbag if j%2 else lbag)(q*(W-.24),j*1.35-2.4+r.uniform(-.2,.2),2.04,90+r.uniform(-9,9),.52,0,r.choice(('#7a3a30','#3a5a6a','#8a7a4a','#4a4a56','#5a6a3a')))
    # เบาะคู่หันหน้าเข้ากัน
    def bench(x,y,f):
        k=grp();[box(0,-.20+i*.10,.42,.98,.085,.03,wd,.006) for i in range(5)];[box(0,.27+i*.012,.52+i*.115,.98,.03,.095,wd,.006) for i in range(5)];[box(q*.47,.05,0,.05,.50,.44,gn,.01) for q in(-1,1)];tube([(-.49,.32,1.10),(.49,.32,1.10)],.018,st);return endgrp(k,(x,y,0),0 if f>0 else 180)
    C=('#8a5a4a','#4a6a8a','#b89a5a','#5a7a5a','#7a5a8a','#a84a4a','#c8c0a8');n_=0
    for j in range(6):
        y=-.4+j*1.55
        for q in(-1,1):
            bench(q*1.08,y+.62,1);bench(q*1.08,y-.62,-1)
            for s in(0,1):
                if (j,q,s)==(0,1,0):continue
                if r.random()<.62:n_+=1;sitter(q*(1.08+r.choice((-.22,.20))),y+(.52 if s==0 else -.52),20+n_,ph,(0 if s==0 else 180),.45,turn=r.uniform(-12,12),nod=r.uniform(16,30),look=r.uniform(-25,25),shirt=C[n_%7])
    # ที่ว่างของคนคุมโลง: ผ้าห่มพับ หมวกแก๊ป กระติก
    fold(1.20,.12,.45,.34,.30,2,'#8a9a6a',4,.05);k=grp();ball(0,0,.02,.095,mat('#2a3440','fabric',var=.15),(1,1.1,.62));box(0,-.12,.015,.15,.10,.012,mat('#222a34','fabric'),.005);endgrp(k,(.90,.10,.46),24)
    # พัดลมเพดาน โคมหรี่
    for i,y in enumerate((.6,3.6,6.6)):
        cyl(0,y,2.50,.045,.12,st,seg=20);k=grp();[box(math.cos(b*math.tau/3)*.21,math.sin(b*math.tau/3)*.21,0,.36,.09,.008,mat('#d8d4c4','gloss',rough=.4),.003,rot=(9,0,b*120)) for b in range(3)];endgrp(k,(0,y,2.46),ph*120+i*40);cyl(0,y+1.45,2.62,.10,.03,st,seg=26);on=.9+.1*math.sin(a2*2+i*2);cyl(0,y+1.45,2.585,.078,.035,mat('#ffe0a0','emit',emit=round((5.5 if i!=1 else 1.0)*on*(.3 if day else 1),2)),seg=26);lamp(0,y+1.45,2.42,(30 if i!=1 else 5)*(on if not day else .3),'#ffca88',.16)
    sw=.13*math.sin(a2)
    for q in(-1,1):
        tube([(q*.40,y0,2.42),(q*.40,y1,2.42)],.012,st)
        for j in range(12):y=-.6+j*.75;b=sw+.03*math.sin(j);tube([(q*.40,y,2.42),(q*.40+.15*math.sin(b),y,2.42-.15*math.cos(b))],.007,mat('#6a4028','fabric'));ring(q*.40+.20*math.sin(b),y,2.42-.20*math.cos(b),.050,.008,mat('#f0ead8','gloss',rough=.3),rot=(90,0,0))
    box(-1.05,y1,0,1.2,.07,2.7,gn,.01);box(1.05,y1,0,1.2,.07,2.7,gn,.01);box(0,y1,2.05,1.1,.07,.7,gn,.01);box(0,y1+.05,0,1.0,.05,2.05,wd,.01);box(0,y1+.015,1.02,.60,.02,.8,mat('#c8d4e0' if day else '#26406e','emit',emit=.9 if day else .5),0)
    lamp(0,-3.4,2.1,18,'#8aa0e8' if not day else '#ffe8d0',.9,'AREA',look=(0,2,1))
    if day:[lamp(q*3.0,y,2.0,150,'#ffe4c0',1.2,'AREA',look=(0,y,.8)) for q in(-1,1) for y in(1,5)]
    else:[lamp(q*2.6,3,1.9,26,'#8aa8f8',1.2,'AREA',look=(0,3,.8)) for q in(-1,1)]
LAMPS=[('l0',(0,2.05,2.58)),('l1',(0,5.05,2.58)),('l2',(0,8.05,2.58)),('seat',(1.1,.1,.6)),('win',(1.6,1.5,1.2))]
if __name__=='__main__':run2('u_tseat',build,(0,0,640,384),LAMPS,thr=6,feather=4)
