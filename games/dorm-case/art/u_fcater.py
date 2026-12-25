# เต็นท์ข้าวกองหลังตึก ตอนดึก: หม้อใหญ่สองใบควันขึ้น เตาแก๊สเปลวฟ้า กล่องข้าวเรียงตั้ง โต๊ะพับ หลอดไฟเส้น ฝนหยดชายเต็นท์ ตัวตึกมืดด้านหลังมีหน้าต่างติดไฟบางบาน
from u_s34lib import *
from u_f2lib import bulbs,wet
CAM=(-.2,-3.6,1.78);LOOK=(.15,2.0,1.18)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#0b1428','#2a3a4e',.6) if not day else ('#7ab0d8','#f4e4c4',1.0),exposure=1.0 if not day else .25,seed=1007);r=random.Random(6);terrain(-14,14,-5,16,.4,lambda x,y:-.02+.05*fbm(x,y,.5,3),mat('#3a3c32' if not day else '#6a6a50','concrete',var=.4,scale=.8));box(0,1.2,.01,6.0,5.2,.02,mat('#5a5a50','concrete',rough=.35,var=.35),.004);st=mat('#a8b0b2','metal',rough=.3,var=.2);wd=mat('#7a5232','wood',rough=.4,var=.3);dk=mat('#17191c','gloss',rough=.4)
    # ตึกเก่าข้างหลังสองชั้นครึ่ง หน้าต่างบางบานติดไฟ
    b=mat('#6a6e64' if not day else '#c4c0a8','concrete',var=.4,scale=.8);box(0,13.5,0,22,3,8.4,b,0);box(0,11.95,3.9,22,.2,.25,mat('#4a4e48' if not day else '#a8a48e','concrete'),0)
    for i in range(11):
        for j in range(2):x=-9.5+i*1.9;on=(i*3+j*5)%7==0;box(x,11.97,1.2+j*3.6,1.0,.06,1.7,mat('#ffc878','emit',emit=1.8*(1 if i!=5 else .4+.6*(math.sin(a2*2)>0))) if on and not day else mat('#10181c' if not day else '#4a5e68','gloss',rough=.15),0);[box(x+q*.0,11.92,1.2+j*3.6+q*.5+.85,1.0,.05,.05,mat('#8a9088','wood'),0) for q in(-1,0,1)]
    [tree(x,y,h,1.5,i) for i,(x,y,h) in enumerate(((-7.5,8,4.6),(8.2,8.5,5.2)))]
    # เต็นท์ โครงเหล็ก หลังคาผ้าใบ
    [tube([(x,y,0),(x,y,2.35)],.03,st) for x in(-2.9,2.9) for y in(-.4,3.4)];tn=mat('#c8b48a','fabric',var=.15,scale=2);vs=[];
    for i in range(13):
        for j in range(9):x=-3.1+i*6.2/12;y=-.7+j*4.4/8;vs.append((x,y,2.35+.75*(1-abs(y-1.5)/2.3)-.05*math.sin(i*math.pi/12*3)**2+.02*math.sin(a2+i*.8+j)))
    mesh(vs,[(i*9+j,(i+1)*9+j,(i+1)*9+j+1,i*9+j+1) for i in range(12) for j in range(8)],tn,True);[cloth(-2.6+i*1.03,-.72,2.40,1.04,.24,mat(('#c8b48a','#a83a2a')[i%2],'fabric',var=.12),ph+i*.1,.03,1,i) for i in range(6)]
    # เตาแก๊สกับหม้อสองใบ
    for x,rr,h in((-1.55,.36,.50),(-.62,.30,.42)):
        box(x,1.55,0,.72,.66,.05,st,.01);[tube([(x+q*.30,1.55+w*.28,0),(x+q*.30,1.55+w*.28,.52)],.018,dk) for q in(-1,1) for w in(-1,1)];ring(x,1.55,.53,rr*.8,.02,dk,rot=(0,0,0));cyl(x,1.55,.56,rr,h,mat('#c0c6c4','metal',rough=.22,var=.25),seg=40,bev=.01);ring(x,1.55,.56+h,rr,.014,st,rot=(0,0,0));cyl(x,1.55,.55+h,rr*.95,.005,mat('#c8883a' if x<-1 else '#8a3a1a','gloss',rough=.12),seg=36);[tube([(x+q*rr,1.55,.56+h*.8),(x+q*(rr+.09),1.55,.56+h*.8),(x+q*(rr+.09),1.55,.56+h*.6),(x+q*rr,1.55,.56+h*.6)],.014,st) for q in(-1,1)]
        for i in range(14):a=i*math.tau/14;l=.06+.025*math.sin(a2*2+i*1.9);tube([(x+math.cos(a)*rr*.6,1.55+math.sin(a)*rr*.6,.44),(x+math.cos(a)*rr*.68,1.55+math.sin(a)*rr*.68,.44+l)],.014,mat('#5aa8ff','emit',emit=7))
        lamp(x,1.1,.40,8,'#5a9aff',.2)
        for i in range(5):t=(ph+i/5+x)%1;mist_card(x+.12*math.sin(a2+i),1.5-.03*i,1.12+h*.3+.75*t,.30+.35*t,.5,'#f0e8d8',.14*math.sin(math.pi*t)+.01,1.0,seed=i,scale=1.4)
    lad=tube([(-1.50+.05*math.cos(a2),1.45+.05*math.sin(a2),1.05),(-1.25,1.2,1.52)],.014,st)
    # โต๊ะกล่องข้าว
    box(1.35,1.3,.76,2.3,.78,.035,mat('#d8d4c4','gloss',rough=.4,var=.1),.01);[tube([(1.35+q*1.05,1.3+w*.3,.76),(1.35+q*1.05,1.3+w*.3,0)],.018,st) for q in(-1,1) for w in(-1,1)];wh=mat('#f0ede2','gloss',rough=.5,var=.03)
    for c in range(5):
        for j in range(5-(c%2)):box(.52+c*.27,1.45,.797+j*.062,.24,.17,.056,wh,.012,rot=(0,0,r.uniform(-3,3)))
    for c in range(4):
        x=.55+c*.30;box(x,1.08,.797,.25,.18,.030,wh,.010);box(x-.045,1.08,.826,.12,.14,.016,mat('#f8f4e8','fabric',var=.12,scale=30),.02);box(x+.065,1.08,.826,.08,.13,.016,mat(('#a86a2a','#4a7a3a','#c8883a','#8a3a2a')[c],'fabric',var=.35,scale=24),.02)
    cyl(2.28,1.2,.795,.15,.34,mat('#3a6a9a','gloss',rough=.3),seg=30);box(2.28,1.04,.86,.03,.05,.05,mat('#c8302a','gloss'),.006);[cyl(1.95+.0,1.03+i*0,.795+i*.022,.035,.08,mat('#c8dce0','gloss',rough=.1),seg=18) for i in range(5)]
    crate(-2.35,1.0,0,.6,.44,.34,12);sk=[ball(-2.35+r.uniform(-.2,.2),1.0+r.uniform(-.14,.14),.36+r.uniform(0,.06),.06,mat(('#4a8a3a','#c83a2a','#e8c04a')[i%3],'gloss',rough=.4)) for i in range(12)];cyl(-2.45,2.2,0,.18,.62,mat('#4a6a8a','metal',rough=.4),seg=28,bev=.05)
    bulbs((-2.8,.1,2.36),(2.8,.1,2.36),9,ph,3,7);bulbs((-2.8,2.6,2.5),(2.8,2.6,2.5),7,ph,5,6)
    for q,x in((1,-1.7),(1,1.0)):lamp(x,.6,2.15,34 if not day else 6,'#ffc878',.3)
    if not day:bigrain(ph,70,7,3.8,10,5,3,.4);wrain(ph,-3.4,3.4,-.86,0,2.3,34,5)
    else:lamp(-6,-4,9,5,'#fff0d0',.1,'SUN',look=(1,4,0))
    lamp(0,-3.2,2.8,24 if not day else 10,'#a8b8e0',1.2,'AREA',look=(0,1.5,.8))
LAMPS=[('b1',(-1.7,.1,2.2)),('b2',(1.0,.1,2.2)),('pot1',(-1.55,1.5,1.2)),('pot2',(-.62,1.5,1.1)),('win',(0,11.9,5.6))]
from u_s24lib import bigrain
if __name__=='__main__':run2('u_fcater',build,(0,0,640,384),LAMPS,thr=6,feather=4)
