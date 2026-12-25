# ตู้สัมภาระ: ฝาไม้ระแนง ประตูเลื่อนแง้มเห็นคืนวิ่งผ่าน จักรยานผูกเสา ลังไข่ซ้อน หีบ กระสอบ สมุดทะเบียนบนแท่น ตะเกียงแกว่งจากเพดาน ลมหนาว
from u_s30lib import *
from u_s26lib import motes
CAM=(.0,-3.3,1.60);LOOK=(.05,2.0,1.10)
def eggs(x,y,z,n,rz=0,seed=0):
    k=grp();c=mat('#a8a294','fabric',rough=.95,var=.18,scale=12);r=random.Random(seed)
    for i in range(n):box(0,0,i*.052,.34,.34,.030,c,.012);[ball(-.13+a*.052,-.13-.0+b*.052*5,.046+i*.052,.021,mat(('#e8c8a0','#f0dcc0','#dcb088')[(a+b+i)%3],'gloss',rough=.4),(1,1,1.25)) for a in range(6) for b in(0,1)]
    [ball(-.13+a*.052,-.13+b*.052,.046+(n-1)*.052,.021,mat(('#e8c8a0','#f0dcc0','#dcb088')[(a*2+b)%3],'gloss',rough=.4),(1,1,1.25)) for a in range(6) for b in range(1,5)];return endgrp(k,(x,y,z),rz)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=('#7ab0e0','#f8dcb8',1.0) if day else ('#0a1430','#2a3a68',.8),exposure=.75 if day else 1.35,seed=936);r=random.Random(8);wd=mat('#6a4a34','wood',rough=.6,var=.35);w2=mat('#7e5a3e','wood',rough=.6,var=.35);st=mat('#8a9498','metal',rough=.4,var=.3);W=1.85
    planks(-W,W,-3.6,3.2,('#5a4636','#4e3c2e','#66503c'),.20,4,0,.65);box(0,0,2.80,2*W,7,.05,mat('#4a3a2e','wood',var=.3),0);[box(0,-3+i*1.1,2.70,2*W,.09,.10,wd,.01) for i in range(6)]
    # ฝาระแนงสามด้าน
    for q in(-1,1):
        [box(q*(W+.02),-.2,.0+j*.20,.05,6.8,.185,(wd,w2)[(j*3+q)%2],.006) for j in range(14)];[box(q*(W-.03),-3+i*1.5,0,.07,.10,2.75,st,.008) for i in range(5)]
    for j in range(14):[box(x,3.05,j*.20,w,.05,.185,(wd,w2)[(j*3)%2],.006) for x,w in((-1.32,1.10),(1.45,.85))]
    box(0,3.05,2.3,3.7,.06,.5,wd,0);d=.018*math.sin(a2);k=grp();[box(-.36+i*.145,0,0,.138,.05,2.24,(wd,w2)[i%2],.006) for i in range(6)];[box(0,-.035,z,.90,.03,.10,st,.006) for z in(.25,1.95)];tube([(-.38,-.04,.35),(.36,-.04,1.95)],.018,st);tube([(.40,-.05,1.0),(.40,-.10,1.0),(.40,-.10,1.22),(.40,-.05,1.22)],.012,st);endgrp(k,(-.36+d,3.0,0));box(0,2.98,2.27,2.4,.05,.06,st,.01);passing(ph,7.5,-.6,day,3.0,7,1)
    # จักรยานผูกเสา
    k=grp();bicycle(0,0,'#2f6a7a',1);endgrp(k,(-1.05,1.75,0),6,1.0);tube([(-1.7,2.0,.75),(-1.35,1.72,.72),(-1.2,1.68,.62),(-1.42,1.9,.6),(-1.7,2.0,.75)],.012,mat('#d8b070','fabric'))
    # ลังไข่ ลังไม้ หีบ กระสอบ
    eggs(.98,1.75,.02,9,6,1);eggs(1.36,1.80,.02,12,-4,2);eggs(1.16,1.36,.02,5,10,3);crate(1.38,.45,0,.72,.60,.46,-4);crate(1.42,.42,.49,.54,.46,.36,8,'#7a5a3a');[sack(-1.38,.55,.0+i*.16,90+(-1)**i*6,('#c8a86a','#b89a60','#cfb27a')[i],i+2,.72,.48,.18,band) for i,band in enumerate(('#8a3b32','#3a6a5a','#8a3b32'))]
    k=grp();lt=mat('#6a3a24','fabric',rough=.5,var=.25);br=mat('#c8a050','metal',rough=.3);box(0,0,0,.80,.46,.40,lt,.02);box(0,0,.40,.80,.46,.10,lt,.04);[box(q*.28,-.235,.02,.05,.01,.46,mat('#3a2012','fabric'),.003) for q in(-1,1)];box(0,-.24,.34,.09,.015,.10,br,.006);[box(a*.385,b*.215,z,.05,.05,.05,br,.012) for a in(-1,1) for b in(-1,1) for z in(0,.45)];endgrp(k,(-1.28,-.55,0),78);lbag(-1.26,-.55,.50,64,.72,0,'#4a5a3a')
    k=grp();box(0,0,0,.44,.28,.62,mat('#3a5a7a','fabric',rough=.5,var=.15),.05);[tube([(q*.12,0,.62),(q*.12,0,.76),(0,0,.77)],.008,st) for q in(-1,1)];endgrp(k,(1.30,-.62,0),-72)
    # แท่นสมุดทะเบียน
    box(.12,1.45,0,.62,.46,.92,w2,.012);k=grp();box(0,0,0,.70,.54,.03,wd,.008);[box(q*.150,-.01,.03,.28,.38,.022,mat('#f0e6cc','fabric',var=.06),.004,rot=(0,-q*2,0)) for q in(-1,1)];[box(q*.150,.12-i*.030,.0545,.21-.03*((i*5)%3),.002,.001,mat('#4a5a7a','wall',var=0),0,rot=(0,-q*2,0)) for q in(-1,1) for i in range(10)];tube([(.10,-.06,.066),(.22,.08,.066)],.006,mat('#8a2a1a','gloss'));e=endgrp(k,(.12,1.40,.94));e.rotation_euler[0]=math.radians(17)
    # ตะเกียงแกว่ง ฝุ่น ลม ตาข่ายเชือก
    s=.17*math.sin(a2);x=.10+.62*math.sin(s);z=2.70-.62*math.cos(s);tube([(.10,.55,2.70),(x,.55,z)],.007,st);k=grp();cyl(0,0,-.30,.075,.03,st,seg=24);cyl(0,0,-.27,.062,.17,mat('#ffb860','emit',emit=2.4),seg=24);cyl(0,0,-.26,.022,.10,mat('#ffc060','emit',emit=34),r2=.006,seg=14);cyl(0,0,-.10,.080,.05,st,r2=.03,seg=24);[tube([(q*.070,0,-.28),(q*.070,0,-.08)],.005,st) for q in(-1,1)];e=endgrp(k,(x,.55,z));e.rotation_euler[1]=-s;lamp(x,.36,z-.34,(80 if not day else 24)*(.93+.07*math.sin(a2*3)),'#ffbe70',.07)
    for i in range(8):[tube([(W-.10,-2.6+i*.28,.5),(W-.10,-2.6+i*.28+.3,2.3)],.007,mat('#c8b080','fabric')),tube([(W-.10,-2.6+i*.28+.3,.5),(W-.10,-2.6+i*.28,2.3)],.007,mat('#c8b080','fabric'))]
    [mist_card(.45+.1*math.sin(a2+i),2.6-.5*i,.35,1.5,.7,'#a8b8e0' if not day else '#fff0d8',.16,.9,seed=i,scale=.8) for i in range(3)];motes(ph,30,-1.5,1.5,-.5,2.4,.4,2.3,'#ffe0b0',1.0)
    lamp(.55,4.2,1.8,60 if not day else 220,'#9ab4f8' if not day else '#ffe4bc',.7,'AREA',look=(.3,1.0,.2));lamp(0,-3.1,2.2,15,'#8aa0e8' if not day else '#ffe8d0',.9,'AREA',look=(0,1,1))
LAMPS=[('lamp',(.10,.55,1.86)),('gap',(.35,3.0,1.2)),('book',(.12,1.4,1.0))]
if __name__=='__main__':run2('u_tbag',build,(0,0,640,384),LAMPS,thr=6,feather=4)
