# ตู้ม่านน้ำเงินตอนขานเบอร์: คนลุกมายืนเต็มทางเดินสองแถว บางคนชะโงกจากม่าน ห่วงจับแกว่ง โคมแกว่ง แสงข้างนอกกวาดผ่าน
from u_s30lib import *
from u_s26lib import motes
CAM=(.0,-1.15,1.86);LOOK=(.0,3.2,1.34)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#070c1c','#141c38',.4),exposure=1.62,seed=971);tcar(ph,BL,-4.2,9.4,day,5,1,9,open_=((-1,1,0),(1,0,1),(1,3,0)))
    r=random.Random(21);S=('#8a4a4a','#4a7a6a','#c8b48a','#a86a3a','#6a5a8a','#5a7a9a','#b85a6a','#8a8a72','#d8d0bc','#3f6a5a','#a88a3a','#7a4a6a');H=('#1a1412','#241812','#8a857c','#14100f','#c0bab0','#2a1a12')
    # คนยืนเรียงสองแถวหลวม ๆ เว้นช่องกลางให้มองลึกเข้าไป
    for i in range(16):
        q=-1 if i%2 else 1;y=1.14+i*.40+r.uniform(-.05,.05);x=q*(.36-.004*i)+r.uniform(-.03,.03);s=r.uniform(.86,1.0);b=.010*math.sin(a2+i*1.3)
        person(x+b,y,.0,180+q*r.uniform(8,34)+2.5*math.sin(a2+i),s,S[(i*5)%12],('#24282e','#3a3230','#2c3444')[i%3],H[(i*7)%6],long_=i in(1,4,7,10,13),arm=(0,1,-1,0)[i%4],face=1,skin=('#c89470','#b88058','#dca884')[i%3])
    # คนชะโงกจากเตียงบนกับเตียงล่าง
    for q,y,z,c in((-1,2.55,1.62,'#e0d8c4'),(1,5.1,.62,'#7a9a8a')):k=grp();person(0,0,-1.18,0,.92,c,'#24282e','#2a1a12',long_=q<0,face=1);endgrp(k,(q*.66,y,z+.0),180-q*30) if 0 else None
    # โคมมือถือของคนคุมขบวน แขวนที่ราว แกว่ง
    s=.14*math.sin(a2);x=-.02+.34*math.sin(s);z=2.60-.34*math.cos(s);tube([(-.02,1.3,2.60),(x,1.3,z)],.006,mat('#a0a4a4','metal'));k=grp();dk=mat('#2a2c2e','metal',rough=.45,var=.3);cyl(0,0,-.24,.066,.03,dk,seg=24);cyl(0,0,-.21,.054,.13,mat('#ffc070','emit',emit=2.2),seg=24);cyl(0,0,-.08,.070,.05,dk,r2=.02,seg=24);e=endgrp(k,(x,1.3,z));e.rotation_euler[1]=-s;lamp(x,.75,z-.22,30*(.94+.06*math.sin(a2*3)),'#ffc478',.08)
    s=max(0,math.sin(a2))**2;lamp(-.2,.6+ph*7,2.0,10*s+.1,'#a8c0ff',(.5,.7),'AREA',look=(.0,.6+ph*7,0));lamp(0,-1.1,2.1,13,'#ffd0b0',.9,'AREA',look=(0,3,1.1));motes(ph,24,-.6,.6,0,5,1.0,2.4,'#ffe0b0',1.0)
LAMPS=[('l0',(0,.94,2.72)),('l2',(0,4.7,2.72)),('lan',(-.02,1.3,2.15)),('l4',(0,8.4,2.72))]
if __name__=='__main__':run2('u_tcrowd',build,(0,0,640,384),LAMPS,thr=6,feather=4)
