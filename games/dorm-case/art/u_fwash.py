# ห้องซักผ้าเก่า: ปากช่องทิ้งผ้าในผนัง กองผ้าคลุมสีขาว หมอนกองหนึ่ง เครื่องซักผ้าถังใหญ่หมุน ราวผ้าคลุมศพตากไหว ท่อไอน้ำรั่ว
from u_s34lib import *
CAM=(.25,-3.0,1.75);LOOK=(-.05,2.0,1.10)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#0a1218','#1a2632',.3),exposure=1.25,seed=1010);hroom(-3.0,3.0,3.6,2.9,-4,holes=[(-2.3,1.7,-1.3,2.45)],seed=41,floor=('#7e8278','#4a5654','#767a70'),wains=1.6);frame(-1.8,3.65,1.7,1.0,.75,mat('#5a6a62','wood',var=.3),.05,3,1,.1);st=mat('#a0aaa8','metal',rough=.32,var=.35);wh=mat('#e4e4da','fabric',rough=.92,var=.10,scale=5);r=random.Random(5);dk=mat('#14181a','gloss',rough=.4)
    # ช่องทิ้งผ้า ฝาเหล็กเปิด ผ้าคาอยู่
    box(-.25,3.55,1.02,.86,.12,.80,st,.02);box(-.25,3.50,1.10,.68,.10,.62,mat('#07090a','wall',var=0),0);k=grp();box(0,-.32,0,.70,.64,.03,st,.008);tube([(-.12,-.60,.05),(-.12,-.60,.09),(.12,-.60,.09),(.12,-.60,.05)],.012,st);e=endgrp(k,(-.25,3.45,1.10));e.rotation_euler[0]=math.radians(24);cloth(-.16,3.20,1.40,.40,.95,wh,ph,.02,3,2)
    # กองผ้ากับหมอนใต้ช่อง
    terrain(-1.35,.95,2.0,3.45,.05,lambda x,y:max(.004,.62*math.exp(-((x+.22)/.62)**2-((y-2.85)/.42)**2)+.10*fbm(x,y,3,4)+.05*math.sin(x*14+y*9)*math.exp(-((x+.22)/.7)**2)-.03),wh)
    for x,y,z,rz,rx in((-.62,2.32,.26,24,18),(.30,2.30,.24,-16,24),(-.12,2.20,.36,4,34),(.72,2.62,.12,40,6)):k=grp();ball(0,0,0,.24,mat('#f0eee4','fabric',var=.08,scale=6),(1.15,.78,.36));e=endgrp(k,(x,y,z),rz);e.rotation_euler[0]=math.radians(rx)
    # เครื่องซักผ้าถังใหญ่สองเครื่อง ถังหมุน
    for i,x in enumerate((1.35,2.35)):
        box(x,3.0,0,.92,.90,1.42,mat('#c4ccc6','gloss',rough=.4,var=.25),.03);ring(x,2.53,.78,.30,.035,st);cyl(x,2.54,.78,.28,.02,mat('#1a2c34','gloss',rough=.05),rot=(90,0,0),seg=40)
        [ball(x+math.cos(a2*(1 if i==0 else 0)+j*math.tau/7+i)*.17,2.525,.78+math.sin(a2*(1 if i==0 else 0)+j*math.tau/7+i)*.11*(1+j%2),.13-.02*(j%3),mat(('#e4e4da','#c8ccc4','#d8d4c4')[j%3],'fabric',var=.2,scale=8),(1,.16,.62+.1*(j%3))) for j in range(7)];box(x,2.54,1.20,.70,.02,.13,dk,.004);[ball(x-.24+j*.12,2.525,1.265,.018,mat(('#ffb040','#4ad080','#d84030')[j%3],'emit',emit=4 if (j+i)%2==0 else .3)) for j in range(4)]
        tube([(x,3.4,1.42),(x,3.4,2.75)],.05,st)
    tube([(-3,3.3,2.62),(3,3.3,2.62)],.045,mat('#8a5a3a','metal',rough=.6,var=.4));tube([(-3,3.4,2.74),(3,3.4,2.74)],.03,st)
    for i in range(4):t=(ph+i/4)%1;mist_card(.75+.35*t,3.15,2.46+.06*math.sin(a2+i),.30+.6*t,.26,'#e8f0ec',.34*(1-t)*min(1,t*6)+.01,.9,seed=i,scale=2)
    # ราวตากผ้าคลุมยาวสองแถว
    for y,xs in((1.2,(-2.3,-1.55)),(.55,(1.75,2.55))):
        tube([(-3,y,2.35),(3,y,2.35)] if False else [(xs[0]-.6,y,2.36),(xs[1]+.6,y,2.36)],.008,dk);[cloth(x,y,2.34,.70,1.45,wh,ph+i*.2,.07,2,i+int(y*3)) for i,x in enumerate(xs)];[tube([(xs[0]-.5+i*1.8,y,2.36),(xs[0]-.5+i*1.8,y,2.9)],.006,dk) for i in range(2)]
    # ตะกร้าล้อ ถังน้ำ อ่างปูน
    k=grp();[box(q*.38,0,.22,.02,.56,.55,wh,.005) for q in(-1,1)];[box(0,q*.28,.22,.76,.02,.55,wh,.005) for q in(-1,1)];box(0,0,.18,.80,.60,.04,st,.006);[cyl(a*.33,b*.23,.06,.06,.03,dk,rot=(0,90,0),seg=18) for a in(-1,1) for b in(-1,1)];[tube([(-.40,b*.29,.77),(.40,b*.29,.77)],.014,st) for b in(-1,1)];ball(0,0,.70,.34,wh,(1,.75,.42));endgrp(k,(-1.65,.0,0),20);bucket_=cyl(1.05,.35,0,.16,.32,mat('#3a6a8a','gloss',rough=.3),r2=.19,seg=28);cyl(1.05,.35,.27,.165,.004,water_mat('#4a7a8a',.02,.05,6,ph),seg=28)
    mesh([(.2+math.cos(i*math.tau/22)*.62,.9+math.sin(i*math.tau/22)*.34,.012) for i in range(22)],[tuple(range(22))],water_mat('#26383a',.02,.05,4,ph));xshade(-.6,1.6,2.82,ph,.2,1,1,'#d8f0e4',26,.8);hanging(.75,2.2,2.9,.55,46,'#ffcf90',.09*math.sin(a2),'#2a4a4a',.05,15);lamp(-1.8,4.8,2.4,14,'#7aa0d0',.5);motes(ph,20,-2,2,0,3,.8,2.4,'#e8f4e8',.9);lamp(0,-2.8,2.6,20 if not day else 40,'#a8c0c8',1.0,'AREA',look=(0,2,.7))
LAMPS=[('bulb',(.75,2.2,2.2)),('neon',(-.6,1.6,2.8)),('chute',(-.25,3.45,1.4)),('pipe',(.8,3.2,2.5)),('win',(-1.8,3.6,2.05))]
if __name__=='__main__':run2('u_fwash',build,(0,0,640,384),LAMPS,thr=6,feather=4)
