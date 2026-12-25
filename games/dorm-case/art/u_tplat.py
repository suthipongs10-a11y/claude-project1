# ชานชาลาที่ไม่มีในตาราง: สถานีไม้เล็กถูกเถาวัลย์กิน ป้ายชื่อถูกขูดว่าง โคมแดงดวงเดียวแกว่ง หมอก หิ่งห้อย รางร้างหนึ่งเส้น ลุงยืนรออยู่ใต้โคม
from u_s30lib import *
CAM=(1.75,-3.9,1.70);LOOK=(-.75,4.2,1.50)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#7ab0dc','#fbe4c4',1.0) if day else ('#070d20','#24305c',.85),exposure=.40 if day else 1.45,seed=952);r=random.Random(3);cn=mat('#98907c' if day else '#7a7668','concrete',rough=.8,var=.4,scale=1.4);wd=mat('#6a5240','wood',rough=.75,var=.4);w2=mat('#a8987a','wood',rough=.8,var=.4,scale=2)
    box(-2.2,8,-.05,4.6,26,.05,cn,0);box(.05,8,-.62,.12,26,.62,cn,0);[box(-4+i*.9,8,-.004,.014,26,.006,mat('#4a463a','wall',var=0),0) for i in range(5)];box(9,8,-.80,18,30,.08,mat('#5a5a40' if day else '#2a2e28','concrete',var=.5,scale=5),0);track(1.55,-6,24,-.70,mat('#8a6a50','metal',rough=.6,var=.4))
    g=grass(1500,(.25,3.4),(-4,18),lambda x,y:-.72,('#5a7a48','#6a8a50','#466a3c') if day else ('#1c3428','#243e30','#162a22'));grass(700,(-4.3,.0),(-2,18),lambda x,y:-.02,('#5a7a48','#6a8a50') if day else ('#1c3428','#243e30'))
    # อาคารเล็ก
    k=grp();box(-1.0,0,0,2.0,5.6,2.6,w2,0);[box(.02,-2.7+i*.36,0,.02,.03,2.6,mat('#7a6a50','wood',var=.2),0) for i in range(16)]
    box(.04,-.2,0,.08,.90,2.05,mat('#4a3a2c','wood',rough=.6,var=.3),.01)
    for y in(-1.9,1.6):box(.03,y,.95,.06,.95,1.05,mat('#4a6a5a','wood',rough=.7,var=.35),.01);box(.055,y,1.02,.03,.78,.90,mat('#ffbf70','emit',emit=.9) if y<0 and not day else mat('#141c28' if not day else '#4a5a60','gloss',rough=.15),0);[box(.08,y+q,1.02,.02,.03,.9,mat('#4a6a5a','wood'),0) for q in(-.18,.18)]
    for i in range(17):y=-3.1+i*.37;(i in(6,13)) or mesh([(-.2,y,2.85),(-.2,y+.18,2.91),(-.2,y+.37,2.85),(1.75,y+.37,2.40),(1.75,y+.18,2.46),(1.75,y,2.40)],[(0,1,4,5),(1,2,3,4)],mat('#7a4a3a','metal',rough=.7,var=.45))
    for y in(-2.7,0,2.8):cyl(1.62,y,0,.06,2.42,wd,seg=14)
    [inst(o,-.02,y,z,s,rz) for o in [bush(.5,.6,420,.09,6,('#4a7a40','#5a8a48','#3a6434') if day else ('#1e3a2a','#2a4a34','#16301f'),5,.4)] for y,z,s,rz in((2.6,1.8,1.4,0),(2.9,.8,1.3,60),(2.2,2.7,1.2,120),(-2.8,.3,.8,30))]
    endgrp(k,(-2.55,3.6,0),0)
    # ป้ายชื่อสถานี สองเสา หน้าป้ายถูกขูดเหลือรอยสี
    k=grp();[box(q*.95,0,0,.12,.12,2.05,mat('#d8d0bc','gloss',rough=.6,var=.35),.01) for q in(-1,1)];box(0,0,1.15,2.1,.07,.72,mat('#e8e0c8','gloss',rough=.6,var=.35,scale=3),.01);box(0,-.04,1.19,1.98,.01,.64,mat('#3a4a5a','gloss',rough=.6,var=.2),0);box(0,-.048,1.23,1.90,.008,.56,mat('#d8cfb6','concrete',rough=.9,var=.45,scale=6),0);[box(-.7+i*.17+r.uniform(-.04,.04),-.055,1.36+r.uniform(-.08,.12),r.uniform(.03,.10),.004,r.uniform(.02,.06),mat('#5a6674','wall',var=.2),0,rot=(0,r.uniform(-30,30),0)) for i in range(9)];endgrp(k,(-1.35,9.3,0),-8)
    # เสาโคมแดง ลุง
    cyl(-.62,2.5,0,.045,2.75,wd,seg=14);tube([(-.62,2.5,2.62),(-.12,2.5,2.70)],.024,wd);tube([(-.62,2.5,2.30),(-.32,2.5,2.66)],.018,wd);s=.16*math.sin(a2);x=-.16+.42*math.sin(s);z=2.68-.42*math.cos(s);tube([(-.16,2.5,2.68),(x,2.5,z)],.008,mat('#a0a4a4','metal'));k=grp();dk=mat('#2a2c2e','metal',rough=.45,var=.3);cyl(0,0,-.34,.095,.04,dk,seg=24);cyl(0,0,-.30,.078,.20,mat('#ff3a22','emit',emit=.80),seg=24);cyl(0,0,-.10,.100,.07,dk,r2=.03,seg=24);[tube([(.088*math.cos(i*1.57),.088*math.sin(i*1.57),-.32),(.088*math.cos(i*1.57),.088*math.sin(i*1.57),-.08)],.006,dk) for i in range(4)];e=endgrp(k,(x,2.5,z));e.rotation_euler[1]=-s
    if not day:lamp(x+.10,1.75,z-.30,95*(.94+.06*math.sin(a2*3)),'#ff4a30',.10);lamp(x-.45,3.05,z-.30,70,'#ff4a30',.10)
    k=grp();person(0,0,0,150,.94,'#8a8a72','#3a3a3c','#c8c4bc',arm=1,face=1);endgrp(k,(-1.15,2.75,0),-20)
    for y in(4.6,):k=grp();[box(0,q*.10,.44,1.5,.085,.03,wd,.006) for q in(-1.5,-.5,.5,1.5)];[tube([(a*.62,-.20,0),(a*.62,-.18,.44),(a*.62,.20,.44)],.022,dk) for a in(-1,1)];endgrp(k,(-2.05,y,0),90)
    for x_,y,c in((-1.95,1.35,'#e85a7a'),(-1.95,6.2,'#f0c050')):cyl(x_,y,0,.16,.28,mat('#a8562f','wall',var=.3),r2=.21,seg=24);inst(bush(.28,.30,240,.07,3,('#3a6a40','#4a8048','#2c5434'),5,.1),x_,y,.40,1.0);[ball(x_+.2*math.cos(i*2.4),y+.2*math.sin(i*2.4),.53+.10*math.sin(i*1.7),.034,mat(c,'fabric',var=.1)) for i in range(8)]
    # ป่า หมอก หิ่งห้อย
    C=('#4a7a48','#5a8a50','#3a643c') if day else ('#132436','#1a3042','#0e1a28');T=[bush(1.6,1.5,900,.17,i+3,C,7,.8) for i in range(2)];[inst(T[i%2],x_,y,-.8,s_,i*60) for i,(x_,y,s_) in enumerate(((-5.4,9,2.0),(-6,13,2.6),(6.2,11,1.7),(5.6,16,2.4),(4.2,18,2.4),(-3,20,2.4),(1,24,2.8),(7,20,3.0)))];hills(day,-1);day or stars(60,95,18,52,80,9)
    if not day:
        for i in range(16):f=max(0,math.sin(a2+i*2.39));f>.12 and ball(r.uniform(-3.6,3.6),r.uniform(1,10),r.uniform(.2,1.7),.016,mat('#d8ff7a','emit',emit=6*f))
    for i in range(7):mist_card(-1.5+((i*2.3)%6)+.35*math.sin(a2+i*1.3),1.8+i*2.6,.35,6.5,1.35+.1*i,'#fff0d8' if day else ('#c8a0a8' if i<2 else '#a8b8e4'),.26,.9 if day else .5,seed=i,scale=.32)
    if day:lamp(10,-6,8,3.2,'#ffe0b0',0,'SUN',look=(0,3,0));lamp(1,-5.2,2.6,60,'#ffe8d0',2,'AREA',look=(0,2,1))
    else:lamp(7,-6,10,420,'#8a9cf0',4,'AREA',look=(0,4,0));lamp(1.5,-5.4,2.2,16,'#b0b8f0',1.2,'AREA',look=(0,2,1))
LAMPS=[('red',(-.16,2.5,2.05)),('win',(-2.5,1.7,1.45)),('sign',(-1.35,9.3,1.5)),('man',(-1.15,2.75,1.2))]
if __name__=='__main__':run2('u_tplat',build,(0,0,640,384),LAMPS,thr=6,feather=4)
