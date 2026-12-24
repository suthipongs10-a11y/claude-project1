# หน้าร้านทอง โต๊ะของรางวัล: ตู้กระจกทองส่องไฟ โต๊ะผ้าแดงวางหม้อหุงข้าว พัดลม กล่องผูกโบ บอร์ดสอยดาวเหลือสองดวง บัญชีเล่มใหญ่ ปากกาน้ำเงิน ผ้าเช็ดหน้า
from u_s25lib import *
CAM=(.1,-3.6,1.72);LOOK=(.05,1.5,1.14)
def gift(x,y,z,w,d,h,c,rc,rz=0):
    k=grp();box(0,0,0,w,d,h,mat(c,'gloss',rough=.4,var=.12),.008);m=mat(rc,'gloss',rough=.25,var=.05);box(0,0,-.001,w*.16,d+.006,h+.004,m,.002);box(0,0,-.001,w+.006,d*.16,h+.004,m,.002)
    for q in(-1,1):tube([(0,0,h+.005),(q*.05,-.01,h+.07),(q*.10,0,h+.045),(q*.05,.01,h+.01),(0,0,h+.005)],.011,m);tube([(0,0,h+.005),(q*.05,-.04,h+.01),(q*.08,-.09,h-.005)],.009,m)
    endgrp(k,(x,y,z),rz)
def cooker(x,y,z,c='#e8e4dc',rz=0,s=1.0):
    k=grp();w=mat(c,'gloss',rough=.22,var=.05);cyl(0,0,0,.155,.19,w,r2=.17,seg=40,bev=.02);cyl(0,0,.19,.172,.02,mat('#c8ccd0','metal',rough=.25),seg=40);ball(0,0,.21,.165,w,(1,1,.42));cyl(0,0,.27,.025,.035,mat('#2a2420','gloss'),seg=16);box(0,-.165,.03,.09,.02,.09,mat('#c83a3a','gloss'),.006);ball(.0,-.178,.095,.008,mat('#ffb050','emit',emit=5));[tube([(q*.17,-.03,.16),(q*.21,-.03,.17),(q*.21,.03,.17),(q*.17,.03,.16)],.010,mat('#2a2420','gloss')) for q in(-1,1)];endgrp(k,(x,y,z),rz,s)
def chain(x,z,y,L,W_,m,th=.006,n=26,pen=0):
    P=[(x-W_/2+W_*i/n,y-.012*math.sin(math.pi*i/n),z-L*math.sin(math.pi*i/n)**.8) for i in range(n+1)];tube(P,th*.6,m);[ball(*p,th,m) for p in P];pen and ball(x,y-.018,z-L-.018,.018,m,(1,.5,1.1))
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#0b1230','#3f3a6c',.9),exposure=1.4,seed=519);r=random.Random(3);wet(-9,9,-5,3,ph,(),seed=2,asp='#5a5450',rough=.2)
    rd=mat('#9a1f2a','wall',var=.12);gd=mat('#e8b23c','metal',rough=.2,var=.08);go=mat('#f4c242','metal',rough=.18,var=.05,emit=.18);wd=mat('#5a2a1c','wood',rough=.3,var=.25);cr=mat('#e8dcc0','wall',var=.08);X=3.0
    # หน้าร้าน: กรอบแดงทอง ประตูเปิด ข้างในสว่าง ชั้นทองบนกำมะหยี่แดง
    box(0,4.4,0,6.6,.1,3.4,mat('#c83a34','wall',var=.08,emit=.10),0);box(0,3.4,-.04,6.6,2.6,.05,mat('#c8bca8','tile',rough=.15,var=.1),0);[box(q*3.25,2.3,0,.55,.5,3.4,rd,.03) for q in(-1,1)];box(0,2.2,2.62,7,.5,.80,rd,.03);box(0,1.93,2.70,6.4,.03,.05,gd,.005);box(0,1.93,3.30,6.4,.03,.05,gd,.005)
    [box(q*3.02,3.4,0,.08,2.1,2.7,mat('#c8463c','wall',var=.1),0) for q in(-1,1)]
    for q in(-1,1):box(q*5.4,3.2,0,3.7,2,5,mat('#6f7a72','concrete',var=.3),0);[box(q*5.3,2.17,.05+j*.11,3.0,.05,.095,mat('#7a8488','metal',rough=.5,var=.25),.012) for j in range(24)]
    # ป้ายไม่มีชื่อร้าน มีแต่ลายประแจจีนกับดวงไฟ
    for i in range(15):x=-2.8+i*.40;tube([(x-.12,1.93,2.86),(x-.12,1.93,3.16),(x+.12,1.93,3.16),(x+.12,1.93,2.92),(x-.04,1.93,2.92),(x-.04,1.93,3.06),(x+.04,1.93,3.06)],.014,go)
    for i in range(24):f=1 if (i+int(ph*8))%4 else .25;ball(-2.99+i*.26,1.92,2.60,.030,mat('#ffd070','emit',emit=round(12*f,1)))
    for u in range(3):
        for i in range(9):
            x=-2.6+i*.65;z=2.15-u*.52;box(x,4.30,z-.38,.58,.04,.46,mat('#a81828','fabric',rough=.8,var=.12),.012);chain(x,z-.02,4.265,.15+.03*((i+u)%3),.26,go,.008,18,(i+u)%2)
    lamp(0,3.4,2.9,85,'#ffe0a8',(5,.8),'AREA',look=(0,3.6,0));[lamp(q*1.7,3.3,2.3,34,'#ffd890',.2) for q in(-1,1)]
    # ตู้กระจกหน้าร้าน ขอบทอง แหวนสร้อยบนถาดแดง
    gl=bpy.data.materials.new('gl');gl.use_nodes=True;p=gl.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*hx('#cfe4ec'),1);p.inputs['Alpha'].default_value=.10;p.inputs['Roughness'].default_value=.02
    for sx in(-1,1):
        x=sx*1.75;box(x,2.55,0,2.3,.62,.72,wd,.015);[box(x-.95+i*.38,2.235,.08,.30,.012,.56,mat('#7a3a24','wood',rough=.3),.005) for i in range(6)];box(x,2.55,.72,2.24,.56,.03,mat('#a81828','fabric',var=.1),0);box(x,2.25,.75,2.26,.008,.40,gl,0);box(x,2.55,1.15,2.26,.60,.010,gl,0);[tube([(x-1.13,2.25,z),(x+1.13,2.25,z)],.014,gd) for z in(.75,1.16)];[tube([(x+q*1.13,2.25,.74),(x+q*1.13,2.25,1.16)],.014,gd) for q in(-1,1)]
        for i in range(8):
            q=x-.95+i*.27;loft([(.75,q,2.45,.045,.035,0,4,0),(.95,q,2.50,.055,.03,0,4,0),(.99,q,2.50,.02,.02,0,4,0)],mat('#7a1420','fabric',var=.1),18);chain(q,.96,2.42,.10,.10,go,.006,14,1)
        tw=.5+.5*math.sin(a2*2+sx);ball(x+.3*sx,2.24,.98,.010,mat('#fffbe8','emit',emit=round(3+18*tw**4,1)),(3,.4,3));lamp(x,2.35,1.10,18,'#ffe8b8',(1.8,.1),'AREA',look=(x,2.55,.6))
    # โต๊ะของรางวัล ผ้าแดงระบายทอง
    box(-.35,.75,.74,3.5,.80,.03,mat('#b8283a','fabric',rough=.7,var=.12),.01);curtain(-2.1,1.4,.36,.06,.76,mat('#b8283a','fabric',rough=.7,var=.14),24,ph,.025,1);[tube([(-2.1+i*.35+.35*q/8,.31,.75-.09*math.sin(math.pi*q/8)) for q in range(9)],.010,gd) for i in range(10)]
    cooker(-1.72,.92,.77,'#e8e4dc',10,1.15);cooker(-1.28,1.0,.77,'#d87a8a',-8,1.0);fan(-.78,.98,.77,.17,ph*360*2,'#5a9ac8',6,.30);gift(-.30,.95,.77,.34,.28,.22,'#3a7ac8','#ffd24a',8);gift(-.28,.95,1.0,.24,.20,.14,'#e85a6a','#fff0d0',-10);gift(.12,1.02,.77,.26,.26,.30,'#4aa87a','#e83a4a',14);ball(.48,.98,.93,.15,mat('#c88a4a','fabric',var=.2),(1,.8,1));ball(.48,.93,1.14,.105,mat('#c88a4a','fabric',var=.2));[ball(.48+q*.085,.95,1.22,.038,mat('#c88a4a','fabric',var=.2)) for q in(-1,1)];[ball(.48+q*.036,.832,1.155,.011,mat('#14100e','gloss')) for q in(-1,1)];ball(.48,.83,1.12,.030,mat('#e8c89a','fabric'),(1.1,.7,.8))
    [mug(-1.55+i*.11,.55,.77,BC[i],.04) for i in range(4)];phat(-.02,.60,.77,BC[2],.9,0,0,0,3)
    # บัญชีเปิดอยู่ ปากกาน้ำเงิน แว่น ผ้าเช็ดหน้าพับ
    k=grp()
    for q in(-1,1):box(q*.135,0,0,.26,.36,.018,mat('#f4eede','fabric',var=.04),.004,rot=(0,q*-3,0));[box(q*.135,.13-.032*i,.024,.20,.004,.001,mat('#2a4a9a','wall'),0,rot=(0,q*-3,0)) for i in range(9)]
    box(0,0,-.006,.56,.39,.008,mat('#1c3a2c','fabric'),.004);cyl(.16,-.10,.036,.007,.16,mat('#1c3a9a','gloss',rough=.2),rot=(90,0,50),seg=12);endgrp(k,(.92,.60,.785),-9)
    [ring(1.24+q*.055,.52,.780,.024,.003,gd,rot=(0,0,0)) for q in(0,1)];box(.42,.50,.772,.16,.14,.012,mat('#f0e4ec','fabric',var=.08),.004,rot=(0,0,18));tube([(.36,.44,.785),(.48,.42,.785),(.50,.54,.785),(.38,.56,.785)],.003,mat('#c86a8a','fabric'),True)
    # บอร์ดสอยดาวเหลือสองดวง ลูกโป่ง เก้าอี้ของเจ้าของร้าน
    starboard(2.12,.80,.92,2,-12,.92,1.1);[balloon(-2.55+.24*math.cos(i*2.2),.75+.12*math.sin(i*1.9),1.75+.22*i*.7,BC[i%6],ph,i*1.1,.9) for i in range(7)];pchair(1.05,1.45,8,'#8a2c34')
    bulbs((-4,.2,3.3),(4,.2,3.3),13,ph,1,8,s=.42,e=13);lamp(0,-3,2.8,34,'#ffc890',1.4,'AREA',look=(0,1,.8));lamp(-2.6,-2,2.2,14,'#7a90e0',1,'AREA',look=(0,1,1));bigrain(ph,26,4,-2,.2,3.6,6,.22)
LAMPS=[('sign',(0,1.92,2.6)),('cab1',(-1.75,2.25,1.0)),('cab2',(1.75,2.25,1.0)),('l1',(0,.2,2.8)),('board',(2.12,.8,1.4)),('in',(0,4.2,1.8))]
if __name__=='__main__':run2('u_pgold',build,(0,0,640,384),LAMPS,thr=6,feather=4)
