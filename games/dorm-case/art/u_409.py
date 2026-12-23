# ห้อง 409 หอเจ็ด: เตียงสองฝั่ง ฝั่งขวาเก็บเรียบร้อย โต๊ะกลางโน้ตบุ๊กเปิดหน้าเพจ ไฟดวงเล็กพันหัวเตียง ม่านไหว พัดลม ฝนนอกหน้าต่าง
from u_s15lib import *
CAM=(0,-4.9,1.85);LOOK=(0,1,1.18)
def bed(x,c,c2,made,seed):
    wd=mat('#8a5c3a','wood',rough=.4,var=.3);r=random.Random(seed);s=1 if x>0 else -1
    box(x,.55,.12,1.06,2.1,.26,wd,.02);box(x,1.62,.12,1.08,.07,.86,wd,.02);box(x,-.52,.12,1.08,.06,.46,wd,.02);[box(x+a*.48,-.5,0,.07,.07,.14,wd,.01) for a in(-1,1)]
    box(x,.55,.38,1.0,2.02,.18,mat('#e8e2d4','fabric',var=.08),.05)
    vs=[];fs=[];N=26
    for j in range(N+1):
        for i in range(N+1):
            u=i/N*2-1;v=j/N;y=-.48+1.5*v;xx=x+u*.56;z=.585+.02*fbm(xx,y,2,seed)+(0 if made else .10*abs(fbm(xx*2,y*2,1.2,seed+2)))
            if abs(u)>.86:z-=.26*((abs(u)-.86)/.14)**1.0
            vs.append((xx,y,z))
    for j in range(N):
        for i in range(N):a=j*(N+1)+i;fs.append((a,a+1,a+N+2,a+N+1))
    mesh(vs,fs,mat(c,'fabric',var=.12,scale=6),True)
    for i in range(5):box(x,-.35+i*.32,.612 if made else .60,1.0,.05,.012,mat(c2,'fabric',var=.05),0) if made else None
    box(x-.02,1.32,.56,.66,.36,.15,mat('#f4efe4','fabric',var=.06),.065,rot=(14,0,0 if made else 9))
    if made:box(x,1.10,.60,.36,.16,.26,mat('#f0b8c0','fabric',var=.1),.07,rot=(-14,0,4))
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=DAY if day else NIGHT,exposure=.05 if day else .6,seed=65);r=random.Random(3)
    wl=mat('#b9c4b4' ,'wall',var=.12,scale=1.2);cr=mat('#e6dcc6','wall',var=.08);wd=mat('#8a5c3a','wood',rough=.4,var=.3);dk=mat('#191b20','gloss',rough=.35);st=mat('#6c767c','metal',rough=.35);X=2.75;Y=2.1
    planks(-3,3,-5,2.1,('#7a5638','#6d4a2f','#87613f'),.17,rough=.28)
    wx0,wx1,wz0,wz1=-.72,.72,1.35,2.6;wall(Y,-X,X,0,3.1,wl,holes=[(wx0,wz0,wx1,wz1)])
    for s in(-1,1):box(s*(X+.05),-1.2,0,.1,7,3.1,wl if s<0 else mat('#c4bca4','wall',var=.12,scale=1.2),0);box(s*(X-.015),-1.2,0,.03,7,.12,cr,0)
    box(0,-1.2,3.1,6,7,.08,mat('#cfc8b6','wall',var=.1),0);box(0,Y-.015,0,5.5,.03,.12,cr,0)
    # นอกหน้าต่าง: ฝน ไฟเมือง ต้นไม้
    box(0,Y+7,-1,16,.05,9,mat('#a4c4dc' if day else '#1a2c58','emit',emit=1.6 if day else .7),0)
    if not day:
        for i in range(46):box(r.uniform(-3,3),Y+6.8,r.uniform(.4,2.7),.09,.02,.13,mat(r.choice(['#ffc070','#ffd890','#a8c8ff']),'emit',emit=r.uniform(.8,2.6)),0)
    for i in range(4):leaves(-1.3+i*.9,Y+1.6,1.35+.25*(i%2),.6,.42,300,.09,('#3c7048','#548a50') if day else ('#1c3a3a','#264a48'),i,.04*math.sin(a2+i))
    frame(0,Y,wz0,wx1-wx0,wz1-wz0,cr,.06,2,1,.2)
    for i in range(20):q=(ph*(1+i%2)+i*.29)%1;ball(-.66+(i*.47%1.32),Y+.02,wz1-q*1.25,.010,mat('#dcecff','emit',emit=.9),(1,.6,2.3))
    # ม่านสองข้าง ราว
    tube([(-1.15,Y-.16,2.78),(1.15,Y-.16,2.78)],.018,st);cm=mat('#d9a441','fabric',var=.12,scale=5)
    cloth(-.86,Y-.17,2.76,.52,1.62,cm,ph,.07,4,1);cloth(.86,Y-.17,2.76,.52,1.62,cm,ph,.09,4,3)
    bed(-1.75,'#3e6f8c','#e8e2d4',False,4);bed(1.75,'#d8707c','#f4e4da',True,9)
    # โต๊ะกลางใต้หน้าต่าง ลิ้นชัก โน้ตบุ๊กเปิดหน้าเพจ โคมไฟ แก้ว หนังสือ
    ty=1.55;box(0,ty,.74,1.5,.72,.05,wd,.012);[box(a,ty,0,.42,.66,.74,wd,.012) for a in(-.52,.52)]
    for a in(-.52,.52):
        for q in range(3):box(a,ty-.345,.06+q*.225,.36,.02,.20,mat('#9a6a44','wood',rough=.35,var=.25),.008);ball(a,ty-.365,.16+q*.225,.016,mat('#d8b860','metal',rough=.25))
    k=grp();box(0,0,.0,.60,.40,.02,mat('#8c959c','metal',rough=.3),.008);[box(-.25+i*.045,-.02+j*.05,.021,.036,.038,.006,dk,0) for i in range(12) for j in range(4)];box(0,.225,.02,.60,.02,.42,mat('#2a2e34','metal',rough=.35),.01,rot=(-12,0,0));endgrp(k,(0,ty-.10,.79),0)
    k=grp();feed(0,0,0,.55,.37,ph,1.5,ph,6);e=endgrp(k,(0,ty+.075,.835),0);e.rotation_euler=(math.radians(-12),0,0)
    lx=-.55;cyl(lx,ty+.08,.79,.09,.025,dk,seg=24);tube([(lx,ty+.08,.8),(lx-.02,ty+.1,1.12),(lx+.13,ty+.0,1.30)],.012,mat('#c8553d','metal',rough=.35));cyl(lx+.17,ty-.03,1.20,.10,.13,mat('#c8553d','metal',rough=.35),r2=.04,seg=26);ball(lx+.17,ty-.03,1.21,.045,mat('#ffe2a8','emit',emit=1 if day else 26))
    if not day:lamp(lx+.17,ty-.06,1.12,18,'#ffbe70',.06);lamp(0,ty-.12,1.05,5,'#b8d0ff',(.5,.32),'AREA',look=(0,-3,1.0))
    mug(.42,ty-.16,.79,'#4a88a0',.045);pile(.58,ty+.1,.79,4,.26,.2,.035,None,5)
    for i in range(3):qx=.42+.02*math.sin(a2+i*2);ball(qx,ty-.16,.94+.07*i+.05*((ph*2+i*.3)%1),.02-.003*i,mat('#e0e8ee','emit',emit=.10),(1,.3,1.3))
    # เก้าอี้
    k=grp();box(0,0,.44,.46,.44,.05,mat('#2f7d86','fabric',var=.15),.03);box(0,-.22,.62,.44,.04,.38,mat('#2f7d86','fabric',var=.15),.03);cyl(0,0,.1,.03,.34,st,seg=14);[tube([(0,0,.12),(math.cos(q*math.tau/5)*.26,math.sin(q*math.tau/5)*.26,.05)],.018,dk) for q in range(5)];tube([(0,-.21,.46),(0,-.24,.66)],.02,st);endgrp(k,(.12,.62,0),16)
    # ไฟดวงเล็กพันหัวเตียงและเหนือหน้าต่าง กะพริบไล่
    for x0,x1,z,sg in((-2.65,-.95,2.05,.22),(.95,2.65,2.05,.22)):
        P=sag((x0,Y-.06,z),((x0+x1)/2,Y-.06,z),sg,12)+sag(((x0+x1)/2,Y-.06,z),(x1,Y-.06,z),sg,12)[1:];tube(P,.005,mat('#2a3a30','fabric',var=0))
        for i,p in enumerate(P[::1]):f=.5+.5*math.sin(a2*2+i*1.3);ball(p[0],p[1]-.02,p[2]-.025,.017,mat(['#ffc860','#ff9a70','#ffe6a8'][i%3],'emit',emit=(3 if day else 15)*(.35+.65*f)),(1,1,1.4))
    if not day:lamp(-1.8,Y-.25,1.9,9*(1+.1*math.sin(a2*2)),'#ffb868',.5);lamp(1.8,Y-.25,1.9,9*(1-.1*math.sin(a2*2)),'#ffb868',.5)
    # ผนังซ้าย (ปราณ): โปสเตอร์คลื่นเสียง หูฟัง · ผนังขวา (เอม): รูปถ่ายหนีบเชือก ดาวกระดาษ
    def wave(d,w,h):
        d.rectangle((0,0,w,h),fill='#22345e');[d.line((20+i*8,h/2-abs(math.sin(i*.5)*math.sin(i*.13))*h*.32-3,20+i*8,h/2+abs(math.sin(i*.5)*math.sin(i*.13))*h*.32+3),fill='#f4c25a',width=4) for i in range(int((w-40)/8))]
    art('wave409',300,400,wave,-2.05,Y-.02,1.22,.50,.62);box(-1.45,Y-.02,1.32,.34,.012,.42,mat('#c8553d','wall',var=.1),.004);cyl(-1.45,Y-.04,1.53,.11,.01,mat('#e8dcc0','wall',var=.05),rot=(90,0,0),seg=30);cyl(-1.45,Y-.05,1.53,.035,.01,mat('#22345e','wall',var=0),rot=(90,0,0),seg=20)
    P=sag((1.15,Y-.05,1.72),(2.6,Y-.05,1.72),.07,12,.0);tube(P,.004,mat('#d8d0c0','fabric',var=0))
    for i in range(5):
        p=P[1+i*2+(i>2)];sw=4*math.sin(a2+i);k=grp();box(0,0,-.24,.19,.006,.22,mat('#f6f2e6','wall',var=.03),0);box(0,-.006,-.205,.16,.004,.15,mat(['#5a88a8','#d89a5a','#4a7a5a','#a8607a','#6a6aa0'][i],'wall',var=.4,scale=9),0);box(0,-.01,-.04,.02,.02,.05,wd,.003);e=endgrp(k,p,0);e.rotation_euler=(0,math.radians(sw),0)
    # ชั้นเหนือเตียงขวา: กล้อง ตุ๊กตา ต้นไม้ · ตะขอหูฟัง ฝั่งซ้าย
    # พัดลมตั้งพื้น ซ้ายหน้า
    fx,fy=-.86,.98;cyl(fx,fy,0,.17,.03,dk,seg=28,bev=.01);cyl(fx,fy,.03,.018,.78,st,seg=12);cyl(fx,fy+.06,.92,.06,.16,mat('#e0e4e0','gloss'),rot=(90,0,0),seg=20)
    for q in range(3):
        a=a2+q*math.tau/3;vs=[(fx+math.cos(a+t)*R_,fy-.05,.92+math.sin(a+t)*R_) for t,R_ in((-.10,.03),(-.42,.17),(.30,.18),(.16,.03))];mesh(vs,[(0,1,2,3)],mat('#7ac0c8','gloss',rough=.3,var=0))
    for R_ in(.21,.14,.07):ring(fx,fy-.08,.92,R_,.005,st)
    for q in range(16):a=q*math.tau/16;tube([(fx+math.cos(a)*.03,fy-.09,.92+math.sin(a)*.03),(fx+math.cos(a)*.21,fy-.07,.92+math.sin(a)*.21)],.003,st)
    # พรม รองเท้า กล่องลังของฝั่งขวา กระเป๋า ตะกร้า
    cyl(0,-.55,.0,.86,.014,mat('#2f5d78','fabric',var=.2,scale=8),seg=60);[ring(0,-.55,.016,R_,.012,mat('#e8dcc0','fabric',var=.1),rot=(0,0,0)) for R_ in(.76,.52,.28)]
    for a in(-.08,.08):box(1.02+a,-.35,.0,.10,.25,.06,mat('#f0e6d8','fabric',var=.1),.03);box(-1.0+a*1.2,-.75+a*2,.0,.10,.26,.07,mat('#3a3f4a','fabric',var=.1),.03,rot=(0,0,a*160))
    box(1.35,-1.35,0,.56,.42,.36,mat('#b48a58','wood',var=.12),.01,rot=(0,0,-10));box(1.35,-1.35,.355,.07,.42,.006,mat('#d8c090','gloss'),0,rot=(0,0,-10));plant(-2.42,1.86,.98,.0001,3) if False else None
    plant(2.38,-.95,0,1.7,4,'#4a88a0');k=grp();box(0,0,0,.38,.22,.46,mat('#4a5a3a','fabric',var=.2),.08);box(0,-.12,.06,.26,.05,.2,mat('#56683f','fabric',var=.2),.03);tube([(-.08,-.05,.45),(0,-.05,.54),(.08,-.05,.45)],.012,dk);endgrp(k,(-1.62,-1.0,0),18)
    if day:lamp(0,Y-.3,2.0,75,'#eef6ff',(1.4,1.2),'AREA',look=(0,-1,.3));lamp(0,-4.3,2.8,85,'#fff0dc',2.4,'AREA',look=(0,1,1))
    else:lamp(0,Y-.3,2.0,16,'#86a8ff',(1.4,1.2),'AREA',look=(0,-1,.3));lamp(0,-3.6,2.9,32,'#ffcf9a',1.8,'AREA',look=(0,1,.8))
LAMPS=[('laptop',(0,1.6,1.0)),('desk',(-.38,1.5,1.2)),('strL',(-1.8,2.05,1.95)),('strR',(1.8,2.05,1.95)),('win',(0,2.1,2.0)),('fan',(-.86,.95,.92))]
if __name__=='__main__':run2('u_409',build,(20,10,600,300),LAMPS,thr=7,feather=8)
