# ห้องผ้าปู: ชั้นผ้าขาวกับผ้าห่มซ้อนถึงเพดานสองฝั่ง โต๊ะพับผ้า เตารีดมีไอ หลอดไฟแกว่ง ปลอกหมอนแขวนราวไหวพร้อมกัน
from u_s30lib import *
CAM=(.0,-2.5,1.62);LOOK=(.0,2.0,1.22)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=('#7aa4d0','#f4e4c8',.9) if day else ('#0a1430','#26345e',.7),exposure=.95 if day else .95,seed=932);r=random.Random(4);wd=mat('#7a4e32','wood',rough=.35,var=.28);cr=mat('#c8bfa4','gloss',rough=.45,var=.14);st=mat('#b0b6b8','metal',rough=.25,var=.15);WC=('#f4f0e4','#ebe6d8','#f0ece2','#e4e0d4')
    planks(-1.9,1.9,-3,2.8,('#5a4232','#4e3828','#644a38'),.16,3);box(0,0,2.76,4,7,.05,cr,0);[box(q*1.80,0,0,.06,7,2.8,cr,0) for q in(-1,1)];wall(2.6,-1.8,1.8,0,2.8,cr,[(-.42,1.30,.42,2.02)],.07);frame(0,2.58,1.30,.84,.72,wd,.07,2,1,.07);passing(ph,7.5,.0,day,3.0,9,1)
    # ชั้นสองฝั่ง
    for q in(-1,1):
        x=q*1.38
        for y in(-1.3,.05,1.35,2.5):[box(x+a*.32,y,0,.05,.05,2.72,wd,.008) for a in(-1,1)]
        for i,z in enumerate((.12,.62,1.12,1.62,2.10)):
            box(x,.6,z,.74,3.9,.035,wd,.004)
            for j in range(6):
                y=-1.02+j*.62;c=WC if (i+j)%4 else ('#8a3a40','#7a323a','#944a4a') if q<0 else ('#4a6a8a','#3e5c7c')
                k=grp();fold(0,0,0,.52,.58,{0:8,1:8,2:8,3:8,4:11}[i]+r.choice((0,0,-1,-2)),c,seed=i*9+j+q*3,h=.046);endgrp(k,(x-q*.06,y,z+.035),90)
    # โต๊ะพับผ้ากลางห้อง
    box(0,.95,.80,1.02,.78,.045,wd,.012);[tube([(a*.46,.95+b*.33,.80),(a*.46,.95+b*.33,0)],.022,st) for a in(-1,1) for b in(-1,1)];box(0,.95,.844,.98,.74,.012,mat('#f4f0e4','fabric',var=.05),.004);fold(-.28,1.08,.856,.34,.30,5,WC,seed=5);fold(.02,1.15,.856,.26,.22,3,('#8a3a40',),seed=8);fold(-.30,.76,.856,.16,.12,1,('#f8f4ea',),seed=9,h=.02)
    k=grp();ib=mat('#c8cccc','metal',rough=.18);ir=mat('#a8302c','gloss',rough=.25);loft([(0,0,0,.055,.115,0,4,0),(.022,0,0,.055,.115,0,4,0)],ib,28);loft([(.022,0,.01,.050,.100,0,4,0),(.070,0,.02,.036,.070,0,4,0)],ir,28);tube([(0,-.05,.075),(0,-.045,.125),(0,.07,.130),(0,.075,.07)],.012,mat('#1a1a1e','gloss'));e=endgrp(k,(.30,.86,.862),62);tube([(.36,.95,.93),(.50,1.15,.95),(.52,1.6,1.4),(.60,2.55,1.9)],.006,mat('#1a1a1e','fabric'))
    for i in range(5):t=(ph+i/5)%1;mist_card(.30+.04*math.sin(a2+i),.86,1.02+t*.55,.10+.22*t,.16+.20*t,'#fff4e0',.34*math.sin(math.pi*t)**.8+.01,1.2,seed=i,scale=2.4)
    # ราวปลอกหมอน แกว่งพร้อมกัน
    tube([(-1.0,1.75,2.42),(1.0,1.75,2.42)],.010,st);sw=5*math.sin(a2)
    for i in range(5):
        if i==2:continue
        g=grp();k0=mat(WC[i%4],'fabric',rough=.8,var=.06);curtain(-.15,.15,0,-.52,0,k0,2,ph,.018,i);e=endgrp(g,(-.80+i*.40,1.75,2.42));e.rotation_euler[0]=math.radians(sw+i)
    # หลอดไฟแกว่ง ถุงผ้า ตะกร้า
    b=hanging(0,.45,2.74,.46,(26 if day else 48),'#ffcf90',.10*math.sin(a2),'#3a5a4a',.050,26)
    for x,y,s,c in((-.72,-.55,.9,'#d8d0bc'),(.78,-.75,.8,'#c8c0ac')):k=grp();loft([(0,0,0,.20,.18,.04,5,1),(.16,0,0,.27,.24,.05,5,2),(.36,0,0,.24,.22,.06,6,3),(.47,0,0,.09,.09,.10,7,3),(.56,0,0,.15,.14,.14,9,4)],mat(c,'fabric',rough=.85,var=.14,scale=5),36);ring(0,0,.475,.092,.012,mat('#6a4a30','fabric'),rot=(0,0,0));endgrp(k,(x,y,0),0,s)
    lamp(0,-2.2,2.3,11,'#c8b8e8' if not day else '#ffe8d0',.9,'AREA',look=(0,1,1));day and lamp(0,2.3,1.7,60,'#ffeccc',(.8,.7),'AREA',look=(0,0,.8));s=max(0,math.sin(a2+.6))**2;day or lamp(-1.6+ph*3.2,3.4,1.9,20*s+.1,'#b8ccff',.3)
LAMPS=[('bulb',(0,.45,2.24)),('win',(0,2.6,1.66)),('iron',(.30,.86,1.0))]
if __name__=='__main__':run2('u_tlinen',build,(0,0,640,384),LAMPS,thr=6,feather=4)
