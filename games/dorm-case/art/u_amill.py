# ลานชั่งหน้าโรงหีบอ้อย: แผ่นเหล็กชั่งรถฝังพื้น ตู้ชั่งไฟเหลือง โรงสังกะสีกับปล่องควันสองปล่อง รถบรรทุกอ้อยจอดรอ ถังกากน้ำตาล กองอ้อย ไฟสปอตบนเสา ไอน้ำจากเตาเคี่ยว
from u_s38lib import *
CAM=(-.6,-6.6,2.25);LOOK=(.5,4,2.35)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=('#0c1628','#4a4a5e',.9),exposure=1.2,seed=1404);r=random.Random(12);terrain(-24,24,-8,40,.5,lambda x,y:.0+.03*fbm(x,y,.8,2),mat('#5e4c3c','concrete',var=.4,scale=.9));moonvalley(ph,5,mist=3);st=mat('#8f989a','metal',rough=.36,var=.35,scale=2);rs=mat('#8a5236','metal',rough=.6,var=.5,scale=3);dk=mat('#1c1f22','metal',rough=.45);wd=mat('#6a4a32','wood',rough=.55,var=.35)
    # แท่นชั่ง
    box(.1,.9,.02,3.1,6.0,.05,mat('#6e7678','metal',rough=.30,var=.45,scale=1.6),.01);[box(.1,-1.6+i*1.0,.071,3.1,.018,.004,dk,0) for i in range(6)];[box(.1+q*1.62,.9,.0,.10,6.2,.12,mat('#d8a83a','gloss',rough=.5,var=.35),.02) for q in(-1,1)];r2=random.Random(4);[box(.1-1.35+(i%14)*.21,-1.9+(i//14)*.30,.072,.09,.016,.004,mat('#8a9496','metal',rough=.3),0,rot=(0,0,45 if (i+i//14)%2 else -45)) for i in range(14*19)]
    pool(-.55,-.8,.55,.30,mat('#2a2a30','gloss',rough=.03,var=0),3,.076);pool(.9,1.9,.45,.35,mat('#2a2a30','gloss',rough=.03,var=0),6,.076)
    # โรงหีบ หลังคาสองจั่ว ช่องไฟเตา
    zc=mat('#7a7f7c','metal',rough=.5,var=.45,scale=1.4);W=[(3.6,13.0,9.5,4.6),(-5.6,14.2,7.5,3.9)]
    for x,y,w,h in W:
        box(x,y,0,w,5,h,zc,.02);[box(x-w/2+.1+i*.28,y-2.53,0,.10,.05,h,rs if (i*7)%11==0 else zc,.01) for i in range(int(w/.28))];mesh([(x-w/2-.4,y-3,h),(x+w/2+.4,y-3,h),(x+w/2+.4,y,h+1.7),(x-w/2-.4,y,h+1.7)],[(0,1,2,3)],rs);mesh([(x-w/2-.4,y-3.02,h-.02),(x+w/2+.4,y-3.02,h-.02),(x+w/2+.4,y-3.0,h+.12),(x-w/2-.4,y-3,h+.12)],[(0,1,2,3)],dk)
    fl=1+.10*math.sin(a2*2)+.05*math.sin(a2*3);box(2.6,10.42,0,2.8,.08,3.0,mat('#2a1610','wall',var=.1),0);box(2.6,10.36,.35,1.9,.05,1.1,mat('#ff8a34','emit',emit=2.6*fl),.0);[box(1.75+i*.42,10.32,.3,.05,.05,1.2,dk,0) for i in range(5)];lamp(2.6,9.6,1.1,420*fl,'#ff8a3a',.5);[box(5.2+i*1.15,10.44,2.3,.7,.06,.8,mat('#ffc070','emit',emit=.9),0) for i in range(3)];[box(-7.6+i*1.4,11.64,2.0,.8,.06,.8,mat('#ffc070','emit',emit=.7),0) for i in range(3)]
    for x,y,h,R in((6.0,14.5,11.0,.55),(-1.5,16,9.4,.48)):cyl(x,y,0,R,h,rs,seg=30,r2=R*.8);[ring(x,y,k*2.2,R*(1-.2*k*2.2/h)+.03,.05,dk,rot=(0,0,0)) for k in range(1,5)];smoke(x,y-.3,h+.3,9,ph+x*.1,5.5,1.0,2.4,'#b8b4c0',.52,int(x+9),.55)
    # ตู้ชั่ง
    k=grp();box(0,0,.18,1.6,1.5,2.15,mat('#c8bc94','wood',rough=.55,var=.28),.02);box(0,0,0,1.8,1.7,.20,mat('#8a8880','concrete',var=.3),.02);box(-.20,-.77,1.05,.92,.03,.86,mat('#ffd48a','emit',emit=1.4),0);[box(-.20+q*.47,-.79,1.0,.06,.05,.96,wd,.006) for q in(-1,0,1)];[box(-.20,-.79,1.0+q*.92,1.0,.05,.06,wd,.006) for q in(0,1)];box(-.20,-.92,.96,1.1,.28,.04,wd,.008);box(0,-.1,2.33,2.1,2.1,.08,rs,.01,rot=(5,0,0));cyl(-.45,-.74,1.06,.13,.26,mat('#3a3a40','gloss'),seg=20) if 0 else 0
    box(.55,-.77,1.40,.30,.05,.24,dk,.01);box(.55,-.80,1.43,.24,.01,.17,mat('#7af0a0','emit',emit=.5),0);endgrp(k,(-3.15,2.6,0),24);lamp(-2.6,1.2,1.7,46,'#ffcf80',.25)
    # รถอ้อย กองอ้อย ถังกาก
    k=grp();truck('#4a6a7a',tail=.25,stripe=None,lock=False,L=4.2) if 0 else 0;c=mat('#3f6a7a','gloss',rough=.35,var=.3);rb=mat('#141518','fabric',var=.15);box(0,0,.75,2.2,5.0,.12,dk,.02);[box(q*1.08,0,.87,.06,5.0,.35,c,.01) for q in(-1,1)];[[tube([(q*1.08,-2.4+i*1.2,.9),(q*1.08,-2.4+i*1.2,2.7)],.045,c) for i in range(5)] for q in(-1,1)];[cyl(q*.9,yy,.45,.45,.30,rb,rot=(0,90,0),seg=32,bev=.03) for q in(-1,1) for yy in(-1.5,1.6)];box(0,3.4,.6,2.1,1.5,1.7,c,.1)
    cs=[mat(q,'gloss',rough=.5,var=.35,scale=5) for q in('#8a8a4a','#7a6a3a','#6a7a3a','#a09a5a')]
    for i in range(240):x=r.uniform(-1.0,1.0);z=.95+r.random()**.7*(1.9-.5*abs(x));y=r.uniform(-.25,.25);cyl(x,y,z,.032,4.9+r.uniform(-.3,.5),cs[i%4],rot=(90+r.uniform(-2,2),0,r.uniform(-3,3)),seg=8)
    [box(q*.85,-2.56,.80,.24,.05,.12,mat('#e8362a','emit',emit=1.6),.01) for q in(-1,1)];endgrp(k,(4.6,4.4,0),-13)
    for i in range(5):fdrum(-1.95+(i%3)*.62-(i>2)*-.3,4.7+(i//3)*.62,0,('#3a5a6a','#6a4a2a','#4a4a44','#8a3a2a','#3a5a6a')[i],1.05,i)
    for i in range(70):cyl(-4.9+r.uniform(-.9,.9),-.2+r.uniform(-.5,.5),.05+r.random()**1.6*.75,.030,2.0+r.uniform(-.4,.3),cs[i%4],rot=(90+r.uniform(-7,7),0,78+r.uniform(-14,14)),seg=8)
    # เสาไฟ โคมรอพรุ่งนี้ขึงจากเสาไปโรง
    for x,y,tx in((-1.95,6.8,0),(3.0,7.6,1.2)):cyl(x,y,0,.07,5.2,dk,seg=16);box(x,y-.15,5.1,.42,.22,.30,dk,.02);box(x,y-.27,5.15,.34,.02,.20,mat('#fff0c8','emit',emit=9),0);hspot(x,y-.4,5.1,tx,.4,0,900,'#ffe0a8',62,.1);ray((x-.15,y-.35,5.1),(x+.15,y-.35,5.1),((tx-x)*.8,-4.6,-4.0),3,'#ffe6b8',1.0,.07,ph+x,(0,0,.1))
    lrow((-1.95,6.7,4.6),(3.0,7.5,4.6),7,ph,3,1.3,1.5,0,.5,.40);lrow((-1.95,6.7,4.6),(-3.3,2.2,2.7),4,ph,1,1.1,1.5,0,.3,.36)
    [mist_card(-4+i*3+.4*math.sin(a2+i),8.2+i*.4,.3,6,1.5,'#d8b8a0',.26+.05*math.sin(a2+i),.55,seed=i+2,scale=.4) for i in range(4)];motes(ph,40,-3,4,-1,7,.4,4,'#ffc080',1.2);lamp(-9,6,11,1.1,'#8aa8f4',.1,'SUN',look=(1,3,0));lamp(0,-6.5,4,55,'#a8a8c8',2.4,'AREA',look=(0,2,.8))
LAMPS=[('booth',(-3.3,1.9,1.5)),('furn',(2.6,10.3,.9)),('s1',(-1.95,6.5,5.25)),('s2',(3.0,7.3,5.25)),('ch1',(6.0,14.5,11.2)),('ch2',(-1.5,16,9.6)),('steam',(0,8.5,.8))]
if __name__=='__main__':run2('u_amill',build,(0,0,640,384),LAMPS,thr=6,feather=4)
