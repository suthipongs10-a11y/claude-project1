# ฝั่งตะวันออกของตึก: ผนังไม้สามชั้น หน้าต่างเรียงแถว บานที่สี่ของชั้นสองปิดตายทาสีทับ บันไดลิงพาด เชือกวัด ต้นไม้ อ่างไกล ๆ
from u_s23lib import *
CAM=(-2.6,-8.6,1.75);LOOK=(.9,3.0,3.55)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#5a9cd4','#f0e4c8',1.0) if day else ('#141c44','#d87a60',1.0),exposure=-.05 if day else .75,seed=481);r=random.Random(7)
    terrain(-30,30,-9,50,.6,lambda x,y:.10*fbm(x,y,.5,3)+(-.16*max(0,y-10) if y>10 else 0)-.05*max(0,-x-7),mat('#7a7a48' if day else '#3c4438','concrete',var=.5,scale=.5));hills(day,-3)
    a=grass(2600,(-9,9),(-6,3.6),lambda x,y:.10*fbm(x,y,.5,3),colors=('#5a7a3c','#6f8f48','#4a6a34') if day else ('#2c4434','#38543c','#24382c'),h=(.08,.24),seed=3,phase=ph,amp=.03)
    W=[mat(q,'wood',rough=.6,var=.35,scale=3) for q in('#8a5f3e','#7c5436','#966a46')];wd=mat('#5a3826','wood',rough=.4,var=.3);cr=mat('#d8ccb0','wood',rough=.5,var=.2);dk=mat('#0c1016','gloss',rough=.08);X0,X1,Y=-4.6,8.2,4.0
    for j in range(43):z=.35+j*.20;box((X0+X1)/2,Y,z,X1-X0,.10,.195,W[(j*2)%3],.006,rot=(-3,0,0))
    [box(x,Y-.05,0,.24,.24,9.0,cr,.02) for x in(X0,X1)];[box((X0+X1)/2,Y-.09,z,X1-X0+.3,.12,.20,cr,.015) for z in(.28,3.18,6.08)];box((X0+X1)/2,Y-.7,8.95,X1-X0+1.6,2.2,.16,wd,.02);[box(X0+.3+i*.62,Y-.9,8.78,.09,1.8,.16,cr,.008) for i in range(21)];[cyl(X0+.5+i*1.9,Y+.2,0,.17,.42,mat('#8a8880','concrete',var=.3),seg=24) for i in range(7)]
    # หน้าต่างสามชั้น หกช่อง ช่องที่สี่ชั้นสองปิดทาสีทับ
    XS=[-3.5,-1.45,.6,2.65,4.7,6.75]
    for fl,z in enumerate((1.05,3.95,6.75)):
        for i,x in enumerate(XS):
            if fl==1 and i==3:
                box(x,Y-.10,z,1.02,.08,1.42,W[0],.01);[box(x,Y-.150,z+.02+k*.20,1.0,.03,.192,mat('#80583a','wood',rough=.75,var=.45,scale=4),.006,rot=(0,r.uniform(-.6,.6),0)) for k in range(7)];[box(x+q*.56,Y-.12,z-.05,.12,.10,1.54,mat('#a8946e','wood',rough=.8,var=.4),.01) for q in(-1,1)];box(x,Y-.12,z+1.42,1.24,.10,.12,mat('#a8946e','wood',rough=.8,var=.4),.01);box(x,Y-.14,z-.10,1.30,.16,.09,mat('#a8946e','wood',rough=.8,var=.4),.01);[box(x+q*.42,Y-.172,z+.10+k*.40,.02,.01,.02,mat('#3a2a20','metal'),0) for q in(-1,1) for k in range(4)];continue
            box(x,Y-.05,z,1.0,.05,1.42,dk,0);[box(x+q*.56,Y-.12,z-.05,.12,.10,1.54,cr,.01) for q in(-1,1)];box(x,Y-.12,z+1.42,1.24,.10,.12,cr,.01);box(x,Y-.14,z-.10,1.30,.16,.09,cr,.01);box(x,Y-.09,z,.045,.04,1.42,cr,.004);box(x,Y-.09,z+.78,1.0,.04,.045,cr,.004)
            if (fl,i) in((0,1),(2,4),(1,5),(0,4)) and not day:box(x,Y-.082,z+.02,.98,.01,1.38,mat('#ffc070','emit',emit=2.6),0);lamp(x,Y-.8,z+.7,16,'#ffb868',.4)
            else:cloth(x-.28,Y-.076,z+1.38,.38,1.25,mat('#d8ccb0','fabric',var=.1),ph,.01,2,i+fl)
            sh=mat('#3f6a60','wood',rough=.55,var=.35);op=118 if (i+fl)%3 else 150
            for q in(-1,1):g=grp();box(q*.25,0,0,.50,.035,1.42,sh,.008);[box(q*.25,-.022,.12+k*.105,.40,.02,.035,sh,.003,rot=(28,0,0)) for k in range(12)];endgrp(g,(x+q*.62,Y-.15,z),q*(op-90)*-1*.25)
    # บันไดลิง คนถือสายวัด เชือก
    k=grp();[tube([(q*.24,0,0),(q*.21,1.45,4.55)],.030,mat('#c8a468','wood',rough=.5,var=.25)) for q in(-1,1)];[tube([(-.235,i*.105+.05,.18+i*.335),(.235,i*.105+.05,.18+i*.335)],.018,mat('#c8a468','wood')) for i in range(13)];endgrp(k,(1.62,2.40,.05),0)
    person(-.35,1.9,.05,18,1.0,'#5a7a8a','#3a3a34','#1a1614',arm=1);tube(sag((-.12,2.35,1.28),(X1-.1,Y-.25,1.05),.16+.03*math.sin(a2),24),.010,mat('#e8c020','emit',emit=.5));tube(sag((-.18,2.35,1.28),(X0+.1,Y-.25,1.05),.12+.03*math.sin(a2),18),.010,mat('#e8c020','emit',emit=.5))
    # ต้นไม้ พุ่ม ไห ไม้กองกับอิฐเก่า
    tube([(-6.1,2.0,0),(-6.0,2.1,2.4),(-5.7,2.2,4.6)],.20,mat('#4a3626','wood',var=.4));sw=.10*math.sin(a2);leaves(-5.6+sw,2.0,5.8,2.2,1.7,1500,.17,('#3f6a3c','#548048','#335a34') if day else ('#22402e','#2c5038','#1a3226'),4,sw)
    for x,y,s in((-3.4,3.2,.55),(4.9,3.1,.6),(6.6,3.0,.7),(7.7,2.8,.5)):b=bush(s,s*.8,420,.09,int(x*9)%17,('#3f6a3c','#548048','#335a34') if day else ('#22402e','#2c5038','#1a3226'));b and setattr(b,'location',(x,y,.1))
    for j in range(4):[brk(3.3+i*.24+(j%2)*.1,2.75,.05+j*.066,i+j) for i in range(5-j)]
    k=grp();loft([(0,0,0,.18,.18,0,1,0),(.18,0,0,.30,.30,0,1,0),(.42,0,0,.30,.30,0,1,0),(.60,0,0,.19,.19,0,1,0),(.66,0,0,.22,.22,0,1,0)],mat('#7a4a30','gloss',rough=.35,var=.35),40);endgrp(k,(-2.2,3.1,.05),0)
    if day:lamp(-10,-9,11,4.6,'#ffe8c4',0,'SUN',look=(1.5,4,2.5));lamp(-2,-8,6,240,'#cfe0f4',5,'AREA',look=(1.5,4,3))
    else:lamp(-13,-4,4.5,2.6,'#ff9a6a',0,'SUN',look=(1.5,4,3));lamp(-2,-8,6,220,'#8a94e0',5,'AREA',look=(1.5,4,3))
if __name__=='__main__':run2('u_dout',build,(0,0,640,384),[('w1',(-1.45,3.9,1.8)),('w2',(4.7,3.9,7.5)),('w3',(6.75,3.9,4.7)),('w4',(4.7,3.9,1.8))],thr=6,feather=4)
