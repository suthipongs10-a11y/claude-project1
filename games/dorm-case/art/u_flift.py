# หน้าลิฟต์ชั้นสาม: ช่องลิฟต์เก่ากับประตูยืดแง้ม ปล่องมืดมีสายลวดไหว แสงจากข้างล่าง โคมงานพกพา กลางวัน = ลิฟต์จอดอยู่ ไฟหน้าลิฟต์ติด ราวกั้นยังอยู่
from u_s35lib import *
CAM=(-.15,-3.35,1.68);LOOK=(.12,2.2,1.22)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#0a1218','#16242a',.3) if not day else ('#a8c4d8','#f0e8d4',1.0),exposure=1.75 if not day else .95,seed=1101);hroom(-2.9,2.9,3.2,3.2,-4.5,holes=[(-.95,0,.95,2.35),(-2.6,1.15,-1.7,2.45)],seed=41,floor=('#8b887a','#465450','#827f72'),rough=.13);r=random.Random(5)
    st=mat(GRN,'metal',rough=.42,var=.35);br=mat(BRS,'metal',rough=.3,var=.25);dk=mat('#16191b','gloss',rough=.45)
    # กรอบลิฟต์กับบัวบน
    [box(q*1.06,3.16,0,.22,.20,2.46,st,.02) for q in(-1,1)];box(0,3.16,2.36,2.36,.22,.24,st,.02);box(0,3.10,2.62,2.60,.30,.06,br,.012);[box(q*1.06,3.05,.04,.10,.02,2.28,br,.004) for q in(-1,1)]
    k=grp();[box(math.cos(math.pi*i/12)*.36,0,math.sin(math.pi*i/12)*.36,.03,.04,.045,br,.004,rot=(0,-math.degrees(math.pi*i/12),0)) for i in range(13)];ring(0,.01,0,.40,.020,br);[ball(math.cos(math.pi*i/6)*.27,-.01,.02+math.sin(math.pi*i/6)*.27,.020,mat('#ffd890','emit',emit=1.6 if (int(ph*6)%7)==i and not day else .5)) for i in range(7)];endgrp(k,(0,3.06,2.72))
    # ปล่องหรือตัวลิฟต์
    if day:liftcar(0,4.02,.01,1.72,1.5,2.24,1,ph=ph,roof=0,p=34)
    else:
        cm=mat('#4a4c46','concrete',var=.5);box(0,5.0,-6,2.2,.1,10,cm,0);[box(q*1.06,4.1,-6,.1,1.8,10,cm,0) for q in(-1,1)];[box(q*.86,4.7,-6,.06,.08,10,mat('#5a605e','metal',rough=.35,var=.3),0) for q in(-1,1)];[box(0,4.94,-4+i*.62,2.1,.02,.02,mat('#33352f','concrete'),0) for i in range(12)]
        for i in range(4):x=-.21+i*.14;tube([(x+.014*math.sin(a2+i*1.2)*math.sin(t*math.pi/10),4.2,3.4-t*.55) for t in range(11)],.014,mat('#8a8e90','metal',rough=.3))
        lamp(0,4.0,-2.2,90*(.88+.12*math.sin(a2*2)),'#8ad8c0',.4);[mist_card(0,3.75+i*.35,-.1,1.7,1.1,'#8ac8b8',.26+.10*math.sin(a2+i*2),.7,seed=i,scale=.6) for i in range(2)]
    gatex(-.93,-.42,3.07,2.26,5);box(.90,3.07,0,.03,.05,2.3,st,.004)
    box(1.52,3.17,1.02,.17,.03,.30,br,.008);[ball(1.52,3.14,1.10+i*.13,.030,mat('#ffb060','emit',emit=2.4 if i else .4)) for i in range(2)]
    # หน้าต่างซ้าย ฝน
    frame(-2.15,3.15,1.15,.9,1.3,mat('#5e7066','wood',var=.3),.05,2,3,.1)
    if day:lamp(-2.15,4.8,2.9,620,'#fff0d4',.5,'AREA',look=(.4,0,.4))
    else:lamp(-2.15,4.2,2.2,10,'#8ab0e0',.6);wrain(ph,-2.9,-1.4,4.0,.9,2.8,18,3)
    # โคมหน้าลิฟต์ (กลางวันติด กลางคืนเบ้าเปล่า) + ไฟงานตั้งพื้น
    if day:hanging(0,2.3,3.2,.55,46,'#ffdca4',.03*math.sin(a2),'#2f5a4a',.055,14)
    else:
        g=grp();tube([(0,0,0),(0,0,-.5)],.007,dk);cyl(0,0,-.58,.028,.09,dk,seg=16);e=endgrp(g,(0,2.3,3.2));e.rotation_euler[1]=.05*math.sin(a2);fresnel(1.95,1.0,1.55,54,8,1,1.0,'#ffe8c4',8);hspot(1.75,1.15,1.72,-.4,3.2,1.0,230,'#ffe4bc',72);hspot(.2,-1.2,2.7,.0,3.2,1.2,150,'#ffe0b4',60);fresnel(-2.35,.7,1.25,-46,2,1,.85,'#bfe4ff',5);hspot(-2.2,.85,1.40,.3,3.2,.9,90,'#a8d4f0',70)
    if day:
        rm=mat('#a8adaa','metal',rough=.25,var=.25);[tube([(x,2.05,0),(x,2.05,1.0)],.024,rm) for x in(-1.0,-.33,.33,1.0)];[tube([(-1.0,2.05,z),(1.0,2.05,z)],.022,rm) for z in(.52,1.0)];[cyl(x,2.05,0,.07,.015,rm,seg=20) for x in(-1.0,-.33,.33,1.0)]
    # ของกองถ่าย ลังไฟ เก้าอี้รอ รถเข็น
    fcase(-1.75,1.15,0,10,.9,.55,.46);fcase(-1.75,1.12,.46,4,.55,.40,.26,'#5a2a26');[box(-1.93+i*.13,1.05,.72,.10,.10,.14,mat(('#c8a468','#b8945a','#d0b078')[i],'fabric',var=.12),.004) for i in range(3)]
    ivpole(2.45,2.4,ph,'#b8d0c8');wchair(-2.35,-.35,-148,1.0,0);[(box(2.30,-.05+i*.52,.42,.44,.48,.04,mat('#4a7a72','gloss',rough=.4,var=.3),.02),box(2.52,-.05+i*.52,.50,.04,.48,.42,mat('#4a7a72','gloss',rough=.4,var=.3),.02)) for i in range(0)];wires(5,-1.9,2.1,-4,2.3,9);coil(.95,.35,0,.2,'#c86a1c',4,2);coil(-.75,-.75,0,.19)
    [box(r.uniform(-2,2),r.uniform(-1.8,2.4),.004,r.uniform(.04,.16),r.uniform(.04,.13),.003,mat(('#b8b49e','#8f8c7c')[i%2],'wall',var=.2),0,rot=(0,0,r.uniform(0,90))) for i in range(20)]
    motes(ph,34,-1.8,1.8,.2,3.0,.6,2.6,'#fff0d0',1.2);lamp(0,-3.6,2.7,24 if not day else 60,'#a8b8d8',1.2,'AREA',look=(0,2,.8))
LAMPS=[('shaft',(0,4.0,.6)),('f1',(1.85,1.05,1.72)),('f2',(-2.3,.78,1.40)),('bulb',(0,2.3,2.62)),('btn',(1.52,3.14,1.2)),('win',(-2.15,3.1,1.8))]
if __name__=='__main__':run2('u_flift',build,(0,0,640,384),LAMPS,thr=6,feather=4)
