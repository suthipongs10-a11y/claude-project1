# ใต้ยุ้งข้าวกลางคืน: เสาไม้สูง บันไดลิง ไฟฉายส่องพื้น กล่องคุกกี้สีน้ำเงินในดินที่ขุด ฟาง จอบ หมอกทุ่ง หิ่งห้อย
from u_s17lib import *
CAM=(.30,-3.55,1.52);LOOK=(.10,1.0,.80)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#0a1230','#33406e',1.1),exposure=1.3,seed=178);r=random.Random(4)
    w1=mat('#6a4a34','wood',rough=.7,var=.35);w2=mat('#4f3626','wood',rough=.75,var=.35);so=mat('#4a3526','concrete',var=.5,scale=3);so2=mat('#6a4a30','concrete',var=.4,scale=5);st=mat('#9aa0a2','metal',rough=.35,var=.2);dk=mat('#16181b','gloss',rough=.4,var=.05)
    terrain(-9,9,-5,14,.22,lambda x,y:.05*fbm(x,y,.8,3)-(.16*math.exp(-((x-.55)**2+(y+.55)**2)/.075)),so);grass(1500,(-8,8),(2.4,11),lambda x,y:0,('#3f5a34','#4d6a3c','#2e4628'),(.10,.36),3,blades=8,phase=ph,amp=.05)
    # ทุ่งไกล ต้นไม้ ดาว จันทร์เสี้ยว หมอก
    stars(80,55,7,30,34,9);[tree(x,y,h,1.3,int(x*3)+9,0) for x,y,h in((-5.2,8.5,3.2),(-3.2,11,2.8),(4.4,9.5,3.4),(6.4,12,3.0))];crescent(-4.6,40,13.5,1.25,mat('#fff0c8','emit',emit=5));[mist_card(-2+i*2.4+.35*math.sin(a2+i),5+i*1.3,.55,6,1.0,'#8fa4d8',.34,.6,seed=i) for i in range(4)]
    # ยุ้ง: เสาหกต้น คาน พื้นยก ผนังไม้ บันได
    fz=1.78
    for x in(-1.75,0,1.75):
        for y in(.35,2.3):box(x+.03*math.sin(x*4+y),y,0,.19,.19,fz,w2,.02);box(x,y,0,.42,.42,.12,mat('#8a8478','concrete',var=.3),.03)
    [box(0,y,fz,4.2,.15,.17,w2,.012) for y in(.30,2.3)];[box(x,1.3,fz+.17,.13,2.7,.12,w2,.01) for x in(-1.8,-.9,0,.9,1.8)];[box(0,.02+i*.165,fz+.29,4.4,.155,.035,w1,.006) for i in range(16)]
    [box(-2.05+i*.205,.10,fz+.33,.195,.035,1.7,[w1,w2,w1][i%3],.006) for i in range(21) if not 13<i<17];box(1.05,.13,fz+.33,.62,.03,1.45,mat('#2a1c14','wood'),0)
    k=grp();[tube([(s*.20,0,0),(s*.17,.62,2.12)],.032,w1) for s in(-1,1)];[tube([(-.20,.06+i*.095,.22+i*.31),(.20,.06+i*.095,.22+i*.31)],.024,w2) for i in range(6)];endgrp(k,(1.18,-.52,0),0)
    # ฟาง กระสอบ จอบ คราด โอ่ง
    hy=mat('#c8a052','fabric',var=.3,scale=14)
    for x,y,z,rz in((-1.25,1.5,0,8),(-.62,1.65,0,-6),(-.95,1.58,.36,3)):box(x,y,z,.60,.42,.36,hy,.05,rot=(0,0,rz));[tube([(x-.29,y-.20,z+q),(x+.29,y-.215,z+q)],.006,mat('#8a5a2a','fabric')) for q in(.11,.25)]
    for i in range(130):x,y=r.uniform(-2.2,.2),r.uniform(-.1,1.4);q=r.uniform(0,3.1);tube([(x,y,.03),(x+math.cos(q)*.10,y+math.sin(q)*.10,.045)],.0035,hy)
    tube([(-1.62,.18,.0),(-1.80,.24,1.52)],.018,w1);box(-1.60,.13,.01,.22,.03,.17,st,.006,rot=(12,0,0));sack(1.35,1.6,0,18,'#c8b48a',2);sack(1.42,1.55,.17,-12,'#bca67a',5);cyl(2.35,1.0,0,.22,.46,mat('#7a3f28','wall',var=.2),r2=.34,seg=34);cyl(2.35,1.0,.46,.34,.14,mat('#7a3f28','wall',var=.2),r2=.24,seg=34);cyl(2.35,1.0,.60,.27,.025,w1,seg=30)
    # หลุมที่เพิ่งขุด กล่องคุกกี้สีน้ำเงิน พลั่วมือ ดินกอง
    hx_,hy_=.55,-.55;[ball(hx_+.30*math.cos(i*.42)+r.uniform(-.05,.05),hy_+.24*math.sin(i*.42),.015,r.uniform(.03,.075),so2,(1.2,1,.7)) for i in range(15)]
    k=grp();bl=mat('#2a5aa8','gloss',rough=.25,var=.12);cyl(0,0,0,.155,.10,bl,seg=48,bev=.008);cyl(0,0,.095,.160,.030,mat('#3468bc','gloss',rough=.22,var=.10),seg=48,bev=.008);ring(0,0,.098,.160,.004,mat('#d8ae54','metal',rough=.2),rot=(0,0,0));cyl(0,0,.125,.105,.002,mat('#e8dcb8','gloss',rough=.3),seg=40);[ball(.055*math.cos(i*1.257),.055*math.sin(i*1.257),.128,.024,mat('#c88a48','fabric',var=.2),(1,1,.35)) for i in range(5)];[ball(.13*math.cos(i*1.9),.13*math.sin(i*1.9),.122,.014,so2,(1.3,1,.4)) for i in range(5)];e=endgrp(k,(hx_,hy_,-.075),0);e.rotation_euler=(math.radians(24),math.radians(-8),0)
    k=grp();cyl(0,0,0,.014,.13,mat('#c8504a','gloss',rough=.4),rot=(0,90,0),seg=14);mesh([(.06,-.035,0),(.06,.035,0),(.20,.028,-.01),(.235,0,-.015),(.20,-.028,-.01)],[(0,1,2,3,4)],st);endgrp(k,(hx_+.36,hy_-.22,.045),-28)
    # ตะเกียงบนพื้น ไฟฉายวางส่องหลุม
    k=grp();cyl(0,0,0,.075,.05,mat('#a83a30','metal',rough=.35),seg=26);cyl(0,0,.05,.055,.12,mat('#ffe0a8','emit',emit=.7),r2=.045,seg=24);fl=.012*math.sin(a2*2);ball(fl*.4,0,.105,.020,mat('#ffb040','emit',emit=34),(1,1,1.9+.3*math.sin(a2*3)));cyl(0,0,.17,.060,.035,mat('#a83a30','metal',rough=.35),r2=.03,seg=24);[tube([(s*.068,0,.04),(s*.068,0,.17)],.004,st) for s in(-1,1)];tube([(math.cos(q*math.pi/12)*.075,0,.17+math.sin(q*math.pi/12)*.12) for q in range(13)],.004,st);endgrp(k,(.02,-.72,.02),20);lamp(.04,-.80,.17,20+3*math.sin(a2*3),'#ffa850',.05)
    k=grp();cyl(0,0,0,.026,.17,dk,rot=(0,90,0),seg=20);cyl(.105,0,0,.036,.05,st,rot=(0,90,0),seg=22);cyl(.133,0,0,.031,.006,mat('#fffbe8','emit',emit=50),rot=(0,90,0),seg=22);endgrp(k,(1.02,-.92,.05),136);lamp(.93,-.83,.07,30,'#fff4d8',.03,'SPOT',look=(hx_,hy_,.0),spot=52)
    [ball(-3+(i*.83%6)+.2*math.sin(a2+i),1.2+(i*.61%4),.4+(i*.37%1.3)+.1*math.cos(a2+i*2),.014,mat('#c8ff7a','emit',emit=round(max(.05,12*math.sin(a2+i*1.1)),2))) for i in range(16)]
    lamp(-4,-3,4,95,'#7f9cff',2,'AREA',look=(-.5,1,.8));lamp(.2,-3.4,2.6,34,'#ffc890',1.2,'AREA',look=(.3,.4,.4));lamp(4,3,4,34,'#8fa8ff',2,'AREA',look=(.5,1,1))
LAMPS=[('lamp',(.02,-.72,.13)),('tin',(.55,-.55,.06)),('moon',(-4.6,40,13.5))]
if __name__=='__main__':run2('u_barn',build,(0,0,640,384),LAMPS,thr=6,feather=4)
