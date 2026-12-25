# กระดานนัดกองในโถง: ไม้ก๊อกแผ่นใหญ่ใบนัดกองซ้อนหลายวัน หมุดสี มุมกระดาษไหว โคมข้างผนัง โทรศัพท์ผนังกองถ่าย โต๊ะกาน้ำ วิทยุสื่อสารชาร์จไฟ ฝนนอกประตูกระจก
from u_s35lib import *
CAM=(.05,-2.5,1.62);LOOK=(.0,1.7,1.32)
def sheet35(x,y,z,w,h,ph,seed,c='#f4eedc',lift=.5,rz=0,n=9):
    r=random.Random(seed);k=grp();m=10;vs=[]
    for i in range(m+1):
        t=i/m;b=max(0,t-.45)/.55;f=-(b*b)*(.05*lift+.035*lift*math.sin(math.tau*ph+seed))
        vs+=[(-w/2,f,-h*t),(w/2,f*.6,-h*t)]
    mesh(vs,[(i*2,i*2+2,i*2+3,i*2+1) for i in range(m)],mat(c,'fabric',var=.05),True);ink=mat('#4a4e5c','wall',var=0)
    box(0,-.004,-h*.10,w*.56,.002,h*.030,ink,0)
    for i in range(n):
        t=.19+i*.072;b=max(0,t-.45)/.55;f=-(b*b)*(.05*lift+.035*lift*math.sin(math.tau*ph+seed))*.85-.004;box(-w*.40,f,-h*t,w*.05,.002,h*.018,ink,0);box(-w*.06-.0,f,-h*t,w*(.40+.16*r.random()),.002,h*.016,mat('#8a8c94','wall',var=0),0)
        if r.random()<.75:box(w*.36,f,-h*t,w*.13,.002,h*.016,mat('#8a8c94','wall',var=0),0)
    [ball(q*w*.42,-.010,-h*.035,.016,mat(('#d83a2a','#2a6ad8','#e8b03a','#3a9a5a')[(seed+(q>0))%4],'gloss',rough=.2)) for q in(-1,1)]
    e=endgrp(k,(x,y,z));e.rotation_euler[1]=math.radians(rz);return e
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=('#0a1218','#1c2a36',.4) if not day else ('#a8c4d8','#f0e8d4',1.0),exposure=1.3 if not day else .85,seed=1107);hroom(-2.9,2.9,2.4,3.1,-4.5,holes=[(2.0,.02,2.8,2.5)],seed=91,floor=('#9a9684','#6a4a40','#8f8b7a'),rough=.14);wd=mat('#6a4a30','wood',rough=.3,var=.3);dk=mat('#17191c','gloss',rough=.4);br=mat(BRS,'metal',rough=.3);r=random.Random(3)
    # กระดานก๊อกบนขาไม้
    box(-.15,2.28,.82,2.75,.05,1.62,mat('#b08a58','fabric',var=.35,scale=26),.004);[box(-.15,2.25,z,2.90,.09,.08,wd,.012) for z in(.76,2.42)];[box(-.15+q*1.41,2.25,.76,.08,.09,1.74,wd,.012) for q in(-1,1)]
    for i in range(4):[sheet35(-.92+i*.035-.05,2.235-.012*i,2.30-.03*i,.62,.98,ph,i+3,('#e4dabc','#ebe2c8','#f0e9d4','#f7f2e4')[i],.35+.25*i,(-3,2,-1.5,1)[i],10)]
    sheet35(-.05,2.235,2.28,.50,.70,ph+.3,11,'#f0e8d0',.5,2,7);sheet35(.45,2.235,2.30,.40,.54,ph+.1,14,'#cfe0d8',.6,-3,5);sheet35(.92,2.235,2.26,.44,.62,ph+.6,17,'#f4ead0',.5,1.5,6);sheet35(.30,2.23,1.50,.46,.52,ph+.45,19,'#e8d8c8',.7,-2,5);sheet35(.86,2.23,1.52,.40,.50,ph+.2,23,'#f4f0e0',.6,3,5)
    [box(-.28+i*.105,2.235,1.24+.02*(i%2),.085,.004,.085,mat(('#f0d870','#8ad0c0','#f0a890','#b0c8f0')[i%4],'fabric',var=.05),0,rot=(0,r.uniform(-8,8),0)) for i in range(4)];tube([(-1.28,2.22,1.08),(-.95,2.21,1.02),(-.62,2.22,1.06)],.006,mat('#c83a2a','fabric'));[ball(-1.35+i*.09,2.235,.93+.03*(i%2),.014,mat(('#d83a2a','#2a6ad8','#e8b03a','#3a9a5a')[i%4],'gloss',rough=.2)) for i in range(9)];tube([(-.02,2.22,1.10),(.01,2.20,.95),(-.01+.02*math.sin(a2),2.20,.86)],.004,dk);cyl(-.01+.02*math.sin(a2),2.20,.73,.009,.13,mat('#2a4a8a','gloss'),seg=12)
    # โคมติดเหนือกระดาน
    for x in(-.95,.65):tube([(x,2.3,2.62),(x,1.92,2.72)],.012,br);cyl(x,1.88,2.62,.13,.10,mat('#2f5a4a','gloss',rough=.3),seg=30,r2=.05);ball(x,1.88,2.62,.042,mat('#ffe2a8','emit',emit=10));hspot(x,1.86,2.60,x*.9,2.3,1.4,58 if not day else 22,'#ffdca4',92,.08)
    # โทรศัพท์ผนัง
    k=grp();box(0,0,0,.24,.12,.34,mat('#a8382a','gloss',rough=.3),.03);cyl(0,-.062,.12,.075,.02,mat('#e8e2d0','gloss',rough=.3),rot=(90,0,0),seg=30);[ball(math.cos(t)*.050,-.076,.12+math.sin(t)*.050,.010,dk) for t in[i*math.tau/10 for i in range(10)]];tube([(-.12,-.05,.33),(-.10,-.09,.38),(.10,-.09,.38),(.12,-.05,.33)],.026,mat('#8a2c22','gloss',rough=.3));tube([(-.12,-.04,.05)]+[(-.13+.03*math.sin(i*1.1),-.05,.02-.05*i) for i in range(9)]+[(-.14,-.05,.38)],.005,dk);endgrp(k,(-2.15,2.32,1.22))
    # โต๊ะเล็ก กาน้ำ แก้ว วิทยุสื่อสาร
    box(1.35,1.65,.70,1.05,.52,.04,wd,.01);[tube([(1.35+a*.46,1.65+b*.20,.70),(1.35+a*.46,1.65+b*.20,0)],.022,wd) for a in(-1,1) for b in(-1,1)];cyl(1.05,1.70,.74,.11,.34,mat('#c8ccca','metal',rough=.2,var=.1),seg=34);cyl(1.05,1.70,1.08,.085,.05,dk,seg=28);tube([(1.05,1.59,.84),(1.05,1.53,.84),(1.05,1.53,.80)],.012,dk);[mist_card(1.05+.02*math.sin(a2+i*2),1.68,1.14+.26*((ph+i*.33)%1),.22,.24,'#f4f4f0',.36*(1-((ph+i*.33)%1)),.9,seed=i,scale=1.3) for i in range(3)]
    for i in range(4):x=1.32+i*.105;box(x,1.66,.74,.062,.045,.17,dk,.01);tube([(x-.018,1.66,.91),(x-.018,1.66,1.02)],.006,dk);ball(x+.016,1.636,.895,.008,mat(('#58e08a','#ff4a30')[i==int(ph*4)],'emit',emit=8))
    [mug(1.30+i*.12,1.48,.74,('#e8e4d8','#c8553d','#4a7a9a','#e8b03a')[i],.040) for i in range(4)]
    # ประตูกระจกขวา ฝน
    frame(2.4,2.35,.02,.8,2.48,mat('#5e7066','wood',var=.3),.06,2,4,.1)
    if day:lamp(2.4,4.4,2.6,520,'#fff0d4',.6,'AREA',look=(0,.2,.6))
    else:wrain(ph,1.8,3.2,3.1,0,2.7,20,3);lamp(2.4,3.6,2.2,14,'#8ab0e0',.6)
    # ของกอง ลัง ม้วนสาย เก้าอี้ผ้าใบ โคมแขวนกลางโถง
    fcase(-2.2,1.35,0,10,.8,.55,.62);fcase(-2.2,1.35,.62,2,.6,.42,.30,'#5a2a26');coil(-2.15,1.30,.92,.17,'#c86a1c',4,3);dirchair(-1.05,.55,-160,'#2a3a4a',1.0);fresnel(2.35,.55,1.55,40,6,0,.95);wires(5,-2,2,-4,2.0,6);coil(.45,.35,0,.2);cyl(.35,1.75,0,.15,.34,mat('#6a7a72','metal',rough=.5,var=.3),seg=28,r2=.18);[ball(.35+r.uniform(-.08,.08),1.75+r.uniform(-.08,.08),.34+r.uniform(0,.06),.05,mat('#f0e8d4','fabric',var=.15,scale=9)) for i in range(6)]
    motes(ph,26,-1.8,1.8,.1,2.1,.8,2.6,'#ffe8c0',1.1);lamp(0,-2.4,2.7,34 if not day else 50,'#b0c0e0',1.1,'AREA',look=(0,1.6,1.0))
LAMPS=[('a',(-.95,1.88,2.62)),('b',(.65,1.88,2.62)),('radio',(1.47,1.63,.9)),('win',(2.4,2.3,1.6)),('board',(-.9,2.2,1.7))]
if __name__=='__main__':run2('u_fboard',build,(0,0,640,384),LAMPS,thr=6,feather=4)
