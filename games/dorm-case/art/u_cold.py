# ห้องเตรียมหลังห้องอาจารย์ใหญ่: ประตูห้องเย็น อ่างล้าง ชั้นผ้าขาวพับ ตู้ล็อกเกอร์ เก้าอี้กลม ไอเย็นลอดขอบประตู
from blib import *
from u_s13lib import *
CAM=(.15,-4.7,1.86);LOOK=(.0,1,1.22)
def stack(x,y,z,n,w,d,m,seed=0,th=.045):# ผ้าพับเป็นตั้ง
    r=random.Random(seed)
    for i in range(n):box(x+r.uniform(-.012,.012),y+r.uniform(-.01,.01),z+i*th,w*r.uniform(.94,1.02),d,th*.94,m,.018)
def colddoor(x,y,ph,day):
    st=mat('#b8c4c8','metal',rough=.3,var=.16,scale=2);fr=mat('#7e8c92','metal',rough=.35,var=.2);dk=mat('#2a3034','gloss',rough=.4);br=mat('#dfe6e8','metal',rough=.18,var=.08)
    box(x,y+.02,0,1.62,.16,2.34,fr,.02);box(x,y-.07,.09,1.38,.1,2.12,st,.03);box(x,y-.125,.17,1.2,.012,1.94,mat('#c6d0d4','metal',rough=.26,var=.14,scale=3),.01)
    for i in range(5):box(x,y-.135,.24+i*.055,1.1,.008,.02,fr,.004)
    for z in(.42,1.15,1.9):box(x-.66,y-.14,z,.2,.05,.1,br,.012);cyl(x-.74,y-.15,z+.05,.028,.17,br,seg=14)
    # มือจับคันโยก
    box(x+.55,y-.15,.98,.1,.06,.34,br,.02);tube([(x+.55,y-.2,1.2),(x+.55,y-.27,1.2),(x+.24,y-.27,1.13)],.024,br);ball(x+.23,y-.27,1.128,.036,dk)
    # หน้าปัดอุณหภูมิ ช่องกระจกฝ้า
    cyl(x,y-.15,1.72,.12,.04,br,rot=(90,0,0),seg=32);cyl(x,y-.175,1.72,.1,.01,mat('#eef2ee','wall',var=0),rot=(90,0,0),seg=32)
    for i in range(9):a=-2.2+i*.55;box(x+math.sin(a)*.078,y-.183,1.715+math.cos(a)*.078,.007,.003,.014,dk,0,rot=(0,math.degrees(a),0))
    tube([(x,y-.187,1.72),(x-.052,y-.187,1.69)],.005,mat('#c03a2e','gloss'));cyl(x,y-.187,1.72,.014,.008,dk,rot=(90,0,0),seg=12)
    # กล่องไฟสถานะเหนือประตู
    box(x,y-.08,2.44,.44,.1,.15,dk,.012)
    on=.5+.5*math.cos(math.tau*ph);
    for i,(c,e) in enumerate((('#2ee07c',1.1),('#ff9a20',.1+1.5*on),('#50586a',.05))):ball(x-.12+i*.12,y-.14,2.515,.028,mat(c,'emit',emit=round(e,2)))
    if not day:lamp(x,y-.35,2.42,1.2+3*on,'#ffb050',.05);lamp(x-.12,y-.3,2.4,1.4,'#58f0a0',.05)
    # หยดน้ำแข็งขอบล่าง
    for i in range(24):ball(x-.66+i*.057,y-.13,.075+.012*math.sin(i*2.3),.018+.007*math.sin(i*1.7),mat('#dcecf4','gloss',rough=.2,var=0),(1,.7,.6))
def build(ph=0,day=False):
    if day:scene(cam=CAM,look=LOOK,lens=29,sky=('#7ab0e0','#e4eef0',1.0),exposure=-.05,seed=41)
    else:scene(cam=CAM,look=LOOK,lens=29,sky=('#0e1738','#2c3a6a',.7),exposure=.42,seed=41)
    r=random.Random(5);W1_=3.35
    wl=mat('#c8d2cc','wall',var=.12,scale=1.4);grt=mat('#8fa39c','concrete',var=.1)
    wx0,wx1,wz0,wz1=-.72,.62,2.02,2.72
    wall(1.6,-W1_,W1_,0,3.3,wl,holes=[(wx0,wz0,wx1,wz1)])
    box(-W1_,-1,0,.16,5.4,3.3,wl,0);box(W1_,-1,0,.16,5.4,3.3,wl,0);box(0,-1,3.3,7,5.6,.12,mat('#b4beba','wall',var=.1),0);box(0,-5.6,0,8,.2,5,mat('#5a6a72','wall'),0)
    # กระเบื้องผนังครึ่งล่าง
    s=.2;tc=[mat(c,'tile',rough=.18,var=.06,scale=2) for c in('#dbe6e0','#d2dfd8','#e2ebe6')];gc=mat('#5e9a8c','tile',rough=.18,var=.1)
    box(0,1.585,0,2*W1_,.02,1.4,grt,0)
    for i in range(int(2*W1_/s)+1):
        for j in range(7):box(-W1_+(i+.5)*s,1.57,j*s,s-.01,.018,s-.01,gc if j==6 else r.choice(tc),.004)
    for sx in(-1,1):
        box(sx*(W1_-.085),-1,0,.02,5.2,1.4,grt,0)
        for i in range(26):
            for j in range(7):box(sx*(W1_-.1),-3.5+i*s,j*s,.018,s-.01,s-.01,gc if j==6 else r.choice(tc),0)
    tiles(-3.4,3.4,-4.2,1.6,.42,('#74878a','#6c7f84','#7d9092'),'#3c484c',rough=.16,seed=3)
    cyl(-.55,-.7,.002,.13,.008,mat('#8c989c','metal',rough=.3),seg=28)
    for i in range(5):box(-.55,-.8+i*.05,.01,.2,.014,.004,mat('#1c2226','metal'),0)
    # หน้าต่างบานเกล็ดสูง
    fm=mat('#6a7a7c','metal',rough=.4);cx=(wx0+wx1)/2;frame(cx,1.6,wz0,wx1-wx0,wz1-wz0,fm,.06,2,1,.16)
    gl=mat('#a8c4d0','glass') if day else mat('#2c4468','gloss',rough=.12,var=0)
    for i in range(6):box(cx,1.62,wz0+.04+i*.112,wx1-wx0,.012,.1,gl,0,rot=(-32,0,0))
    for i in range(4):leaves(-1.6+i*.9,4.6,2.7+(i%2)*.2,.6,.45,260,.1,('#4c7c44','#649050') if day else ('#0e1c18','#162a22'),seed=i+4)
    if not day:ball(1.4,20,6.6,.42,mat('#eef4ff','emit',emit=6))
    colddoor(-1.92,1.52,ph,day)
    # อ่างล้างสเตนเลส กระจกเงา ก๊อกคอห่าน นาฬิกา
    st=mat('#b4bec2','metal',rough=.25,var=.14,scale=3);br=mat('#e0e6e8','metal',rough=.15,var=.06)
    sx=.02;box(sx,1.27,.8,1.36,.58,.06,st,.012);box(sx,1.02,.62,1.3,.03,.2,st,.01);box(sx,1.27,.66,1.16,.42,.15,mat('#7e8a90','metal',rough=.3),.03);box(sx,1.54,.86,1.36,.04,.16,st,.008)
    for bx in(-.31,.31):box(sx+bx,1.24,.845,.52,.38,.02,mat('#58646a','metal',rough=.28),.03)
    for dx in(-.62,.62):
        for dy in(1.04,1.5):cyl(sx+dx,dy,0,.026,.8,st,seg=12)
    box(sx,1.27,.24,1.26,.44,.025,st,.006)
    for bx in(-.31,.31):
        tube([(sx+bx,1.5,.86),(sx+bx,1.5,1.2),(sx+bx,1.47,1.28),(sx+bx,1.4,1.31),(sx+bx,1.31,1.28),(sx+bx,1.29,1.2)],.017,br);cyl(sx+bx,1.5,.86,.032,.05,br,seg=16)
        for q in(-.08,.08):tube([(sx+bx+q,1.49,.9),(sx+bx+q,1.4,.93)],.011,br)
    dz=(ph*1.0)%1;ball(sx-.31,1.29,1.185-.3*dz*dz,.011,mat('#dcf0ff','emit',emit=1.0))# น้ำหยดจากก๊อกซ้าย
    for i,(x,c,h) in enumerate(((.6,'#e8ece8',.17),(.5,'#5a9ab0',.13),(-.6,'#e0c070',.11))):cyl(sx+x,1.46,.86,.042,h,mat(c,'gloss',rough=.3,var=.1),seg=18,bev=.01);cyl(sx+x,1.46,.86+h,.014,.05,br,seg=10);box(sx+x,1.44,.91+h,.02,.07,.014,br,.004)
    for i,c in enumerate(('#e8ece8','#cfd8d4')):cyl(sx-.35+i*.42,1.27,.265,.13,.2,mat(c,'gloss',rough=.4,var=.1),r2=.155,seg=28)
    mm=mat('#dfe9ee','metal',rough=.05,var=0);box(sx,1.555,1.42,1.2,.03,.42,st,.01);box(sx,1.535,1.45,1.14,.01,.36,mm,0)
    clock(1.12,1.55,2.38,.2,10,9,math.tau*ph)
    # ชั้นผ้าขาว
    wh=mat('#eef0ea','fabric',rough=.9,var=.05,scale=8);wh2=mat('#dfe6e4','fabric',rough=.9,var=.05,scale=8);gr=mat('#a8c8bc','fabric',rough=.9,var=.08,scale=8)
    fx=1.42;fw=1.12
    for dx in(-fw/2,fw/2):
        for dy in(1.08,1.52):box(fx+dx,dy,0,.04,.04,2.1,st,.004)
    for z in(.2,.78,1.34,1.9):
        box(fx,1.3,z,fw,.46,.026,st,.004)
        if z<1.8:
            for k in range(3):stack(fx-.36+k*.36,1.27,z+.028,r.choice((5,6,7,8)),.31,.36,(wh,wh2,wh,gr)[(k+int(z*10))%4],int(z*50)+k)
    box(fx-.3,1.28,1.93,.4,.34,.2,mat('#b08a5a','wall',var=.2,scale=5),.008);box(fx+.24,1.28,1.93,.44,.34,.26,mat('#c49c68','wall',var=.2,scale=5),.008);box(fx+.24,1.105,2.02,.16,.004,.08,mat('#efe8d4','wall',var=0),0)
    # ล็อกเกอร์ส่วนตัวสามใบ
    lm=mat('#6f8f94','metal',rough=.42,var=.25,scale=3);ld=mat('#5c7a80','metal',rough=.42,var=.25,scale=3)
    for k in range(3):
        x=2.28+k*.36;box(x,1.3,.06,.35,.5,1.86,lm,.008);box(x,1.045,.1,.31,.016,1.78,ld,.006)
        for i in range(4):box(x,1.034,1.62+i*.05,.18,.006,.014,mat('#2c3a40','metal'),0)
        box(x+.11,1.03,.98,.024,.02,.1,br,.004);cyl(x-.09,1.03,1.02,.03,.02,mat('#22282c','gloss'),rot=(90,0,0),seg=18)
    box(2.45,1.28,1.92,.5,.34,.12,wh2,.02);box(2.95,1.28,1.92,.3,.3,.2,mat('#b08a5a','wall',var=.2),.006)
    # รถเข็นเปล่ากับผ้าพับ ด้านซ้ายหน้า
    a0=grp()
    box(0,0,.8,1.9,.68,.045,st,.014);
    for s_ in(-1,1):
        tube([(-.95,s_*.33,.92),(.95,s_*.33,.92)],.016,br)
        for x in(-.9,0,.9):tube([(x,s_*.33,.82),(x,s_*.33,.92)],.01,br)
        for x in(-.78,.78):tube([(x,s_*.28,.8),(x,s_*.28,.12)],.022,st);cyl(x,s_*.28,.07,.068,.04,mat('#23282c','gloss'),rot=(90,0,0),seg=22);cyl(x,s_*.28,.07,.03,.045,br,rot=(90,0,0),seg=14)
        tube([(-.78,s_*.28,.3),(.78,s_*.28,.3)],.016,st)
    box(0,0,.3,1.5,.52,.02,st,.004);tube([(.95,-.33,.92),(1.06,-.33,1.0),(1.06,.33,1.0),(.95,.33,.92)],.018,br)
    stack(-.42,0,.848,4,.62,.5,wh,3,.05);stack(.34,.02,.848,2,.5,.42,gr,4,.045);box(.36,-.02,.94,.26,.2,.09,mat('#e8ece8','gloss',rough=.3),.015)
    endgrp(a0,(-2.05,-.62,0),13)
    # เก้าอี้กลมหมุน กับรองเท้ายาง ถังขยะเหยียบ
    cx_,cy_=.95,-.35;cyl(cx_,cy_,.6,.2,.07,mat('#2c4a56','gloss',rough=.4,var=.15),seg=32,bev=.02);cyl(cx_,cy_,.1,.03,.5,br,seg=14)
    for i in range(5):a=i*math.tau/5;tube([(cx_,cy_,.13),(cx_+math.cos(a)*.24,cy_+math.sin(a)*.24,.07)],.018,br);ball(cx_+math.cos(a)*.25,cy_+math.sin(a)*.25,.03,.032,mat('#22262a','gloss'))
    ring(cx_,cy_,.3,.17,.011,br,rot=(0,0,0))
    for i,dx in enumerate((0,.17)):box(2.5+dx,.62,0,.12,.3,.07,mat('#e8ece8','gloss',rough=.4),.025,rot=(0,0,4-i*9));cyl(2.5+dx,.7,.05,.058,.3,mat('#e2e8e4','gloss',rough=.4),seg=18,bev=.01)
    cyl(1.98,.66,0,.16,.46,st,seg=28,bev=.01);cyl(1.98,.66,.46,.165,.05,br,seg=28,bev=.02);box(1.98,.46,.03,.09,.08,.02,mat('#22262a','gloss'),.006)
    # เสื้อกาวน์แขวน ผ้ากันเปื้อน ตะขอผนังซ้าย
    for i,(y,c) in enumerate(((.62,'#eceeea'),(.12,'#e2e8e6'))):
        a0=grp();cloth(0,0,0,.44,1.05,mat(c,'fabric',var=.05,scale=8),ph+i*.3,.012,2.5,i*2+1);tube([(-.17,.01,-.02),(0,.01,.07),(.17,.01,-.02)],.01,br);endgrp(a0,(-W1_+.2,y,1.92),74)
    box(-W1_+.11,.35,1.98,.03,1.1,.09,mat('#7a5a38','wood',var=.3),.008)
    # ไอเย็นลอดขอบล่างประตู
    for i in range(6):
        q=(ph+i/6)%1;mist_card(-1.85+math.sin(i*2.1)*.3+q*.3,1.3-q*.95,.1+.07*q,1.7+q*1.3,.3+.3*q,'#b8d4e8' if not day else '#f0f8fc',.55*math.sin(math.pi*q),.34 if not day else .75,i*3,1.1)
    # ไฟเพดาน
    for x,e in((-1.5,1),(1.5,1)):
        box(x,.1,3.22,1.3,.2,.06,mat('#d4dad8','metal'),.01);box(x,.1,3.2,1.2,.12,.03,mat('#eaf6ff','emit',emit=3 if day else (6 if x<0 else .5)),0)
    if day:
        lamp(cx,2.0,2.5,50,'#f0f6ff',(1.2,.7),'AREA',look=(0,-1,.6))
        for x in(-1.5,1.5):lamp(x,.1,3.15,42,'#eef6ff',(1.2,.2),'AREA',look=(x,.1,0))
        lamp(0,-3.8,2.9,65,'#f4f8ff',3,'AREA',look=(0,1,1))
    else:
        lamp(-1.5,.1,3.12,30,'#bfe0ff',(1.2,.2),'AREA',look=(-1.6,.2,0));lamp(cx,1.95,2.45,26,'#7f9cf0',(1.2,.7),'AREA',look=(.3,-1.2,.2))
        lamp(1.9,-3.4,2.8,16,'#7890e0',2.2,'AREA',look=(.6,.8,.8));lamp(2.9,-.4,2.6,8,'#ffcf98',.8,'AREA',look=(2.0,1.2,.9));lamp(-2.8,-3,2.4,9,'#80a8e8',1.6,'AREA',look=(-1.6,.6,.6))
LAMPS=[('status',(-1.92,1.38,2.515)),('tubeL',(-1.5,.1,3.2)),('clock',(1.12,1.55,2.38)),('tap',(-.29,1.29,1.18)),('win',(-.05,1.6,2.37)),('mist',(-1.9,1.2,.15))]
if __name__=='__main__':run2('u_cold',build,(10,20,460,320),LAMPS,thr=6,feather=10)
