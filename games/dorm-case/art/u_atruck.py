# รถโคมจอดหน้าอำเภอ: กระบะเก่าชื่อเก๋งน้อยขนโคมสองร้อยใบมัดเชือกจนสูงท่วมหลังคา ที่ว่าการไม้สองชั้นด้านหลัง เสาธง หมานั่งข้างล้อ หมอกเช้ามืด
from u_s40lib import *
CAM=(-.3,-6.0,1.75);LOOK=(.45,4,2.0)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=SKY if day else ('#0e1c38','#4a5c80',1.0),exposure=.08 if day else 1.3,seed=1407);r=random.Random(23);terrain(-24,24,-8,40,.5,lambda x,y:.0+.03*fbm(x,y,.6,3),mat('#6a5e50','concrete',var=.4,scale=.8));(dayvalley if day else moonvalley)(ph,8,mist=3);amph(1.6,11.5,ph,0 if day else .9);wd=mat('#6a4a32','wood',rough=.5,var=.3)
    def load():
        # โคมอัดเป็นภูเขา แถวล่างใหญ่ ข้างบนเล็ก
        n=0
        for j,(zz,nx,ny) in enumerate(((.80,5,5),(1.10,5,5),(1.40,5,5),(1.70,4,4),(1.98,4,4),(2.24,3,3),(2.48,2,2))):
            for i in range(nx):
                for q in range(ny):
                    if 0<j<5 and 0<i<nx-1 and 0<q<ny-1:continue
                    w=1.62-.14*j;d=2.05-.16*j;x=(-.5+i/(nx-1))*w;y=.88+(-.5+q/(ny-1))*d;lant(x+.012*math.sin(a2+n)*j*.6,y,zz+r.uniform(-.03,.03),r.uniform(.92,1.10),LC[(n*3+j)%5],(.30,.62,1.15,1.5)[(n*7+j)%4]*(1+.12*math.sin(a2+n*1.7)),0,0,0,n%2);n+=1
        rp=mat('#d8c8a0','fabric',var=.2)
        for yy in(.25,.95,1.6):tube([(-.86,yy,.98),(-1.02,yy,1.5),(-.72,yy,2.35),(0,yy,2.72),(.72,yy,2.35),(1.02,yy,1.5),(.86,yy,.98)],.014,rp)
        lamp(0,.8,3.2,50,'#ff9a40',.6);lamp(-1.6,.6,1.6,60,'#ff9a40',.4);lamp(1.6,.6,1.6,44,'#ff9a40',.4)
    pickup(-.35,2.0,28,'#3f7f8a',5,1.22,1,load)
    # เสาธงเปล่า ป้อมบันได พุ่มไม้ รั้วเตี้ย ราวโคม
    cyl(-3.4,7.2,0,.05,6.6,mat('#c8ccc8','metal',rough=.35),seg=16);cyl(-3.4,7.2,0,.5,.25,mat('#a8a294','concrete',var=.3),seg=8);ball(-3.4,7.2,6.65,.09,mat('#d8a840','metal',rough=.25));tube([(-3.35,7.18,6.4),(-3.30+.03*math.sin(a2),7.16,3.5),(-3.35,7.18,1.0)],.007,mat('#d8d0b8','fabric',var=0))
    lrow((-3.4,7.2,5.2),(1.6-2.0,9.0,3.9),6,ph,1,1.25,1.7,24,.5,.38);lrow((3.6,9.0,3.9),(8.2,6.0,4.6),7,ph,4,1.25,1.7,24,.6,.38);cyl(8.2,6.0,0,.07,4.7,wd,seg=14)
    B=bush(.9,.6,900,.09,3,('#2e4c2c','#3e6038','#22381f'));[inst(B,x,9.0,.35,1.0,x) for x in(-5.6,-4.2,-2.9,6.2,7.6,9)]
    k=grp();[box(0,q*.12,.44,1.6,.11,.04,wd,.008) for q in(-1,0,1)];[box(p*.62,0,0,.08,.34,.44,mat('#a8a294','concrete',var=.3),.01) for p in(-1,1)];endgrp(k,(3.7,3.8,0),-16);[lant(3.35+i*.34,3.72-.08*i,.66,.72,LC[i],1.0,0,8 if i==1 else 0,0,i%2) for i in range(3)]
    dog(2.95,1.7,.02,24,'#e8e0d0',1.05,True,.35*math.sin(a2*2));pool(-2.4,.2,.75,.32,mat('#6a80a0','gloss',rough=.03,var=0),5,.030);pool(1.9,-1.4,.6,.26,mat('#6a80a0','gloss',rough=.03,var=0),8,.030)
    grass(420,(-9,9),(4.5,9),lambda x,y:.02,h=(.06,.2),colors=('#3a5030','#4a6238','#2c4026'),seed=6,phase=ph,amp=.04,keep=lambda x,y:abs(x-1.6)>2.2)
    # ไอเสียรถติดเครื่อง หมอก ใบไม้
    smoke(.95,3.9,.45,7,ph,.8,.25,.7,'#c8ccd8',.35,5,.5);[mist_card(-5+i*4+.4*math.sin(a2+i),7.2+i*.5,.25,7,1.2,'#a8b8d8',.36+.05*math.sin(a2+i),.6,seed=i+6,scale=.4) for i in range(4)];motes(ph,30,-3,4,-1,6,.3,3,'#ffc890',1.2);lamp(-8,5,11,1.7,'#9ab4f4',.1,'SUN',look=(1,3,0));lamp(0,-6,3.8,44,'#8aa4e0',2.4,'AREA',look=(0,2,.9))
    if day:sunl(-6.0,-5.5,11.0,7.2,(0,3,.5));lamp(.3,-5.4,3.4,110,'#fff2dc',3.0,'AREA',look=(.3,2,1.2))
LAMPS=[('load',(-.9,3.0,2.4)),('head',(.55,-.4,.95)),('door',(1.6,11.5,1.8)),('row',(6,7.5,3.9)),('bench',(3.7,3.7,.66)),('exh',(1.0,3.9,.7)),('flag',(-3.4,7.2,6))]
if __name__=='__main__':run2('u_atruck',build,(0,0,640,384),LAMPS,thr=6,feather=4)
