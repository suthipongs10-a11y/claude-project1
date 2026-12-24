# ห้องไม่มีหน้าต่างตอนประตูเปิด: โต๊ะโทรศัพท์สองแถว ม่านดำถูกรูดออก แสงเช้าเทเข้ามาตามพื้น คนเดินออกไปทีละคน ฝุ่นในลำแสง
from u_s17lib import *
CAM=(-.15,-4.2,1.60);LOOK=(.25,1.6,1.16)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#ffd8a0','#ffe8c8',1.0),exposure=.95,seed=186);r=random.Random(2)
    wl=mat('#4c4e4a','wall',var=.3,scale=1.3);fm=mat('#33363a','fabric',var=.25,scale=8);ds=mat('#8a7458','wood',rough=.45,var=.2);st=mat('#8c979a','metal',rough=.32);dk=mat('#17191d','gloss',rough=.4,var=.06);X=2.9;Y=3.0
    tiles(-3.2,3.2,-5,3.2,.5,('#4a4e4c','#434745','#525654'),'#242625',rough=.20,seed=4);wall(Y,-X,X,0,2.7,wl,holes=[(.35,0,1.75,2.25)]);[box(s*(X+.05),-1,0,.1,8.4,2.7,wl,0) for s in(-1,1)];box(0,-1,2.7,6.2,8.6,.08,mat('#26282a','wall'),0)
    # แผ่นโฟมกันเสียงบนผนัง
    for i in range(9):
        for j in range(5):
            x=-2.70+i*.34
            if x<.05:box(x,Y-.03,.35+j*.42,.32,.05,.40,fm,.015);[box(x,Y-.075,.39+j*.42+q*.09,.30,.04,.05,fm,.018) for q in range(4)]
    # ประตูเปิด แสงเช้า ม่านดำรูดไปด้านข้าง
    box(1.05,Y+3.2,-.5,6,.05,5,mat('#ffe2b4','emit',emit=2.6),0);box(1.05,Y+1.4,-.02,1.9,2.6,.03,mat('#c8b090','tile',rough=.2),0);box(1.05,Y+2.9,1.0,1.5,.04,1.3,mat('#fff6e0','emit',emit=5),0);k=grp();box(.70,0,0,1.38,.06,2.2,mat('#6f7c74','metal',rough=.45,var=.25),.01);endgrp(k,(1.74,Y+.05,0),68)
    [box(x,Y-.02,0,.08,.16,2.28,dk,.006) for x in(.32,1.78)];box(1.05,Y-.02,2.25,1.54,.16,.08,dk,.006);tube([(-.15,Y-.22,2.42),(2.6,Y-.22,2.42)],.014,st)
    bl=mat('#0f1013','fabric',rough=.8,var=.15,scale=9)
    for x0,x1 in((-.10,.36),(1.86,2.50)):
        n=30;vs=[];w=x1-x0
        for j in range(9):
            z=2.40-j*.29
            for i in range(n+1):u=i/n;vs.append((x0+u*w+.03*(j/8)*math.sin(a2+u*3),Y-.22+.05*math.sin(u*34)+.02*(j/8)*math.sin(a2+u*5+x0),z))
        mesh(vs,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(8) for i in range(n)],bl,True)
    lamp(1.05,Y+1.8,1.9,420,'#ffce8a',(1.3,1.6),'AREA',look=(.3,-1.6,0));lamp(1.05,Y+.6,2.0,60,'#ffe2b8',(1.2,.4),'AREA',look=(.8,Y-2,.4))
    # โต๊ะสองแถว โทรศัพท์ห้อยสาย ป้ายเลขเก้าอี้ว่าง กระดาษบท
    for s in(-1,1):
        for i in range(4):
            x=-2.05 if s<0 else 2.15;y=-1.55+i*1.08
            if s>0 and i==3:continue
            box(x,y,.66,.82,.92,.04,ds,.008);[box(x+a*.37,y+b*.41,0,.04,.04,.66,st,.004) for a in(-1,1) for b in(-1,1)];partition(x-s*-.42,y,.92,1.12,'#3a3f3e',90)
            k=grp();box(0,0,0,.20,.20,.05,dk,.012);[box(-.045+(q%3)*.045,-.04+(q//3)*.035,.05,.03,.022,.008,mat('#c8ccc4','gloss'),.002) for q in range(9)];(box(0,.075,.055,.24,.05,.04,dk,.014) if (i+s)%3 else tube([(.1,.05,.05),(.24*-s,-.05,.0),(.34*-s,-.02,-.22+.02*math.sin(a2+i)),(.33*-s,.02,-.40+.02*math.sin(a2+i))],.006,dk));endgrp(k,(x+s*.05,y+.12,.70),-s*72)
            [box(x-s*.12+.015*q,y-.20+.02*q,.702+.003*q,.21,.29,.003,mat('#ece6d2','fabric',var=.05),0,rot=(0,0,12*q-10+s*80)) for q in range(3)];mug(x-s*.25,y+.34,.70,['#c8604a','#5a8fa8','#d8a04a','#6a9a6a'][i],.036)
            cx=x-s*.72;k=grp();m=mat(['#4a5a6a','#6a4a4a','#4a6a5a','#5a5a4a'][i],'gloss',rough=.5,var=.12);box(0,0,.42,.40,.40,.035,m,.02);box(0,.19,.46,.38,.03,.44,m,.02);[tube([(a*.17,b*.17,0),(a*.16,b*.16,.42)],.012,st) for a in(-1,1) for b in(-1,1)];endgrp(k,(cx,y,0),s*-90+(18 if i%2 else -12))
    # คนเดินออก: สองคนที่ประตู หนึ่งคนยืนหันกลับมาข้างโต๊ะ ผ้าห่มคลุมไหล่
    d=.02*math.sin(a2);person(.92,Y-.55,d*.3,2,.94,'#8a6a4a','#2a2c34','#14100f',True);person(1.28,Y+.35,-d*.3,-4,.98,'#4a6a8a','#22262c','#1a1412');person(.30,.75,0,-14,.92,'#a85a4a','#30343c','#100d0c',True);person(-.62,.05,0,22,.95,'#5a7a5a','#24282e','#17120f')
    bn=mat('#c8b48a','fabric',var=.2,scale=7);loft([(.95,.30,.74,.26,.18,.03,7,0),(1.20,.30,.74,.25,.17,.02,7,0),(1.36,.30,.74,.17,.13,.01,7,0)],bn,34)
    # หลอดไฟเก่าบนเพดาน พัดลมเพดาน กล่องข้าวต้ม ชาม
    box(-1.0,-.4,2.62,.14,1.5,.05,st,.006);box(-1.0,-.4,2.595,.05,1.4,.03,mat('#cfe0e8','emit',emit=.8),0);cyl(.55,.2,2.42,.09,.12,dk,seg=26);[box(.55+.42*math.cos(a2+i*math.tau/3),.2+.42*math.sin(a2+i*math.tau/3),2.44,.68,.12,.012,mat('#8a8478','wood',var=.15),.004,rot=(6,0,math.degrees(a2+i*math.tau/3))) for i in range(3)]
    for i in range(3):cyl(-.95+.02*i,-1.95,.001+i*.045,.05,.05,mat('#f0ead8','gloss',rough=.2),r2=.088,seg=30)
    box(-1.15,-2.35,0,.46,.34,.20,mat('#a87c50','fabric',var=.18),.008,rot=(0,0,14))
    for i in range(26):q=(ph+i*.137)%1;ball(.2+1.5*r.random()-.5*q,.0+2.6*r.random(),.4+1.7*((r.random()+q*.25)%1),.005,mat('#ffe8c0','emit',emit=5))
    for i in range(3):q=(ph+i/3)%1;mist_card(.75-.35*i,1.9-1.1*i,1.0,2.0,1.7,'#ffd9a0',.18+.05*math.sin(a2+i*2),.5,seed=i)
    lamp(-2.4,-3,2.2,18,'#6f98d8',1.3,'AREA',look=(-1.6,.4,.7));lamp(2.4,-3.2,2.2,14,'#ff9a68',1.3,'AREA',look=(1.8,0,.8))
LAMPS=[('door',(1.05,3.1,1.4)),('floor',(.6,1.0,.05))]
if __name__=='__main__':run2('u_cell',build,(0,0,640,384),LAMPS,thr=6,feather=4)
