# ห้องเก็บเวชระเบียนเก่า: ชั้นเหล็กสองข้างเต็มแฟ้มเปื่อย ฝุ่นในลำแสงไฟฉาย สมุดรับของเล่มใหญ่เปิดอยู่บนแท่น กระดาษไหว หลอดเดียวแกว่งท้ายห้อง
from u_s34lib import *
CAM=(.05,-2.7,1.72);LOOK=(.0,2.4,1.08)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#0a1218','#1a2632',.3),exposure=1.3,seed=1009);hroom(-2.3,2.3,5.6,2.9,-4,holes=[(-.4,1.75,.4,2.4)],seed=31,floor=('#6a6a5e','#4e524a','#646458'),wains=.0 if False else .7);gm=mat('#5c6a66','metal',rough=.5,var=.45);r=random.Random(12);PC=('#b89a68','#a8885a','#c8b080','#8a7450','#d0bc90','#9a5a44','#6a7a6a');lb=mat('#e4dcc4','fabric',var=.1)
    for q in(-1,1):
        for yb in(-.6,1.5,3.6):
            [tube([(q*w,yb+e,0),(q*w,yb+e,2.5)],.022,gm) for w in(1.22,1.72) for e in(-.95,.95)];[box(q*1.47,yb,.12+j*.52,.56,1.96,.025,gm,.003) for j in range(5)]
            for j in range(4):
                y=yb-.93
                while y<yb+.90:
                    w=r.uniform(.028,.085);h=r.uniform(.30,.42);t=r.random()
                    if t<.06:y+=w*2.4;continue
                    ln=r.uniform(-9,9) if t<.25 else 0;box(q*(1.43+r.uniform(-.02,.03)),y+w/2,.145+j*.52,.36,w*.92,h,mat(PC[r.randrange(7)],'fabric',var=.25,scale=6),.003,rot=(ln,0,0));
                    if t>.45:box(q*(1.243+0),y+w/2,.145+j*.52+h*.55,.004,w*.6,.07,lb,0)
                    y+=w+.004
            for _ in range(4):yy=yb+r.uniform(-.8,.8);box(q*1.23,yy,.145+r.randrange(4)*.52+.02,.20,.21,.003,mat('#d8ccaa','fabric',var=.15),0,rot=(0,q*r.uniform(20,60),r.uniform(-20,20)))
    # แท่นอ่าน สมุดเล่มใหญ่เปิดอยู่
    wd=mat('#5a3a26','wood',rough=.35,var=.3);box(0,.72,0,.62,.46,.88,wd,.02);k=grp();box(0,0,0,.94,.62,.03,wd,.008)
    for q in(-1,1):
        vs=[]
        for i in range(12):
            for j in range(2):t=i/11;vs.append((q*(.01+t*.40),-.27+j*.54,.045+.055*math.sin(math.pi*min(1,t*1.15))**.8*(1-t*.55)))
        mesh(vs,[(i*2,i*2+2,i*2+3,i*2+1) for i in range(11)],mat('#e6d9b6','fabric',var=.12,scale=5),True);[tube([(q*(.07+0*i),.20-i*.040,.096-.0),(q*(.20),.20-i*.040,.093),(q*(.34-.06*((i*7)%3)),.20-i*.040,.078)],.0024,mat('#3a3a52','wall',var=0)) for i in range(11)]
    s=.5+.5*math.sin(a2);mesh([(0,-.27,.06),(0,.27,.06),(.16-.10*s,.27,.20+.05*s),(.16-.10*s,-.27,.20+.05*s),(.34-.24*s,.27,.22+.13*s),(.34-.24*s,-.27,.22+.13*s)],[(0,3,2,1),(3,5,4,2)],mat('#efe4c4','fabric',var=.08),True);tube([(.0,-.29,.05),(.015*math.sin(a2),-.36,-.10),(.03*math.sin(a2),-.37,-.22)],.007,mat('#a8202a','fabric'));e=endgrp(k,(0,.70,.90));e.rotation_euler[0]=math.radians(20)
    hanging(0,3.4,2.9,.70,46,'#ffcf8a',.14*math.sin(a2),None,.05,20);hspot(-.8,-2.2,1.9,.05+.10*math.sin(a2),.8,.95,150,'#e8f0ff',30,.05);lamp(0,6.6,2.3,26,'#6a90c0',.5)
    # กล่องบนพื้น กระดาษเกลื่อน ใยแมงมุม
    crate(-.62,2.6,0,.5,.42,.34,14,'#8a7450',3,0);pile(-.62,2.6,.05,9,.34,.28,.034,['#c8b080','#a8885a','#d8ccaa'],3);pile(.72,1.75,0,6,.34,.28,.05,['#a8885a','#8a7450','#c8b080'],7);[box(r.uniform(-.95,.95),r.uniform(-.9,4.6),.004+i*.0002,.20,.28,.002,mat(('#d8ccaa','#cfc29c')[i%2],'fabric',var=.15),0,rot=(0,0,r.uniform(0,180))) for i in range(26)]
    motes(ph,70,-.9,.9,-1,4.2,.5,2.4,'#fff0d0',1.5);[mist_card(0,2.4+i*1.4,1.2,2.2,1.6,'#c8b890',.13+.04*math.sin(a2+i),.6,seed=i,scale=.6) for i in range(2)];lamp(0,-2.5,2.6,16 if not day else 30,'#a8b8d8',.9,'AREA',look=(0,2,.8))
LAMPS=[('bulb',(0,3.4,2.1)),('book',(0,.7,1.0)),('win',(0,5.6,2.1)),('mid',(0,2.4,1.2))]
if __name__=='__main__':run2('u_fstore',build,(0,0,640,384),LAMPS,thr=6,feather=4)
