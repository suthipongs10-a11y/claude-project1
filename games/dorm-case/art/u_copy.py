# ร้านถ่ายเอกสารใต้ตึกเรียน: เครื่องถ่ายมีแสงสแกนวิ่ง กระดาษเลื่อนออก ชั้นกระดาษสี เคาน์เตอร์ เครื่องเข้าเล่ม พัดลมเพดาน กระดิ่งประตู
from u_s15lib import *
from u_s14lib import shutter
CAM=(-.2,-4.9,1.9);LOOK=(.05,1,1.28)
def copier(x,y,ph,k,day):
    w=mat('#d8dcd6','gloss',rough=.35,var=.08);g=mat('#7c878c','gloss',rough=.35,var=.1);dk=mat('#1b1f24','gloss',rough=.3);a=grp()
    box(0,0,.05,.86,.68,.62,w,.02);[box(0,-.345,.09+i*.145,.78,.015,.125,g if i%2 else mat('#c0c6c0','gloss',rough=.35),.008) for i in range(4)];[box(0,-.36,.155+i*.145,.24,.015,.02,dk,.004) for i in range(4)]
    box(0,.03,.67,.86,.62,.30,w,.02);box(-.02,-.10,.74,.62,.34,.13,dk,.01);box(0,.03,.97,.94,.66,.06,g,.02)
    # ฝาเปิดแง้ม แสงสแกนวิ่งใต้ฝา
    q=.5-.5*math.cos(math.tau*(ph+k*.5));sx=-.34+.62*q;box(-.03,.0,1.03,.78,.52,.008,mat('#cfe8ff','emit',emit=.5),0);box(sx,-.0,1.032,.06,.52,.022,mat('#e8fbff','emit',emit=26),0)
    box(-.03,.02,1.10,.82,.58,.10,w,.03,rot=(5,0,0));box(.56,-.18,.98,.26,.30,.05,g,.02,rot=(18,0,0));box(.55,-.20,1.025,.13,.15,.012,mat('#7cc4ff','emit',emit=2.0),.003,rot=(18,0,0));[ball(.65,-.28+.05*i,1.035,.012,mat('#5cf08a' if i else '#ffb040','emit',emit=3 if (i+int(ph*8))%3 else .6)) for i in range(3)]
    # กระดาษเลื่อนออกข้าง
    box(-.60,-.02,.66,.36,.42,.03,g,.01);n=5
    for i in range(n):box(-.62+.01*(i%2),-.02,.69+i*.006,.29,.21,.005,mat('#f6f4ec','wall',var=.02),0)
    p=(ph*2+k*.5)%1;box(-.40-.22*min(1,p*1.3),-.02,.74-.02*p,.29,.21,.004,mat('#fbfaf4','wall',var=0),0,rot=(0,-4+4*p,0))
    if not day:lamp(sx,-.30,1.16,3.4,'#c8f0ff',.12)
    endgrp(a,(x,y,0),0)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=DAY if day else NIGHT,exposure=.05 if day else .12,seed=66);r=random.Random(6)
    wl=mat('#cfd3bd','wall',var=.12,scale=1.2);tl=mat('#4d8f8a','tile',rough=.2,var=.15);wd=mat('#a8764a','wood',rough=.4,var=.28);st=mat('#7a868c','metal',rough=.35,var=.15);dk=mat('#1b1f24','gloss',rough=.35);X=3.0;Y=2.3
    tiles(-3.2,3.2,-5,2.4,.42,('#c8c2ae','#bcb6a2','#d2ccb8'),'#7c776a',rough=.18,seed=3)
    wall(Y,-X,X,0,3.2,wl);box(0,Y-.015,0,6,.03,.9,tl,0);box(0,Y-.03,.9,6,.04,.05,wd,0)
    for s in(-1,1):box(s*(X+.05),-1.2,0,.1,7,3.2,wl,0)
    box(0,-1.2,3.2,6.2,7,.08,mat('#d8d4c4','wall',var=.08),0)
    # ชั้นกระดาษสีทั้งผนังหลัง
    sx0,sx1=-1.55,1.65
    for z in(1.38,1.78,2.18,2.58):box((sx0+sx1)/2,Y-.19,z,sx1-sx0,.34,.03,wd,.005)
    for i in range(9):box(sx0+i*(sx1-sx0)/8,Y-.19,1.38,.03,.34,1.23,wd,.005)
    pc=['#f4f0e4','#f2b8c4','#a8d4e8','#f4dc80','#a8d8a4','#f0a870','#c8b0dc','#f4f0e4']
    for z in range(3):
        for i in range(8):
            x=sx0+(i+.5)*(sx1-sx0)/8;h=r.uniform(.12,.30);c=pc[(i+z*3)%8];n=int(h/.035)
            for q in range(n):box(x+r.uniform(-.008,.008),Y-.19,1.41+z*.4+q*.035,.31,.26,.033,mat(c,'wall',var=.05),.002)
    for i in range(9):cyl(sx0+.22+i*.34,Y-.19,2.61,.055,.34+.05*(i%3),mat(['#e8e2d0','#5a88a8','#d8a040','#c8553d'][i%4],'wall',var=.08),seg=14) if i%4!=3 else box(sx0+.22+i*.34,Y-.19,2.61,.28,.24,.2,mat('#b48a58','wood',var=.15),.01)
    copier(-1.55,1.30,ph,0,day);copier(.05,1.35,ph,1,day)
    # โต๊ะคอมปริ้นงาน ขวา จอเพจ แป้นพิมพ์ เครื่องปริ้น
    cx,cy=1.95,1.55;box(cx,cy,.74,1.5,.68,.05,wd,.01);[box(cx+a,cy,0,.05,.6,.74,wd,.008) for a in(-.7,.7)]
    box(cx-.28,cy+.12,.79,.24,.18,.02,dk,.01);cyl(cx-.28,cy+.14,.8,.022,.14,dk,seg=12);box(cx-.28,cy+.10,.92,.66,.035,.44,dk,.012);feed(cx-.28,cy+.075,.94,.62,.40,ph,1.5,ph,11);box(cx-.28,cy-.18,.79,.46,.15,.02,mat('#d8dad4','gloss',rough=.4),.006);[box(cx-.48+i*.036,cy-.21+j*.036,.811,.028,.028,.006,mat('#f2f2ec','wall',var=0),0) for i in range(12) for j in range(3)];ball(cx+.06,cy-.18,.80,.035,dk,(.8,1.2,.6))
    box(cx+.42,cy+.05,.79,.46,.40,.20,mat('#3a4048','gloss',rough=.35),.025);p=(ph+.3)%1;box(cx+.42,cy-.18-.10*p,.86,.24,.22,.004,mat('#fbfaf4','wall',var=0),0);box(cx+.42,cy-.24,.80,.3,.2,.01,mat('#565e66','gloss'),.004)
    # เคาน์เตอร์หน้า ไม้พร้อมกระจก เครื่องเข้าเล่ม ที่ตัดกระดาษ กระดิ่ง ถ้วยปากกา กองชีต
    ky=-.75;box(-1.15,ky,0,2.7,.56,.92,mat('#8f6440','wood',rough=.42,var=.3),.02)
    for i in range(5):box(-2.25+i*.55,ky-.285,.12,.46,.015,.66,mat('#a3754c','wood',rough=.4,var=.25),.008)
    box(-1.15,ky,.92,2.8,.64,.05,mat('#d8c8a4','gloss',rough=.2,var=.1),.012)
    k=grp();box(0,0,0,.52,.36,.03,mat('#3f6b4e','gloss',rough=.4),.008);[box(-.22+i*.063,-.0,.031,.004,.34,.002,mat('#d8e0c8','wall',var=0),0) for i in range(8)];tube([(.27,.16,.05),(.27,-.20,.20+.10*math.sin(a2)**2)],.013,st);ball(.27,-.21,.205+.10*math.sin(a2)**2,.024,mat('#c8553d','gloss'));endgrp(k,(-2.05,ky,.97),8)
    k=grp();box(0,0,0,.40,.26,.09,mat('#c8553d','gloss',rough=.35),.02);box(0,.06,.09,.38,.08,.06,mat('#d8dcd6','gloss'),.01);tube([(-.12,.02,.14),(-.12,-.10,.28),(.12,-.10,.28),(.12,.02,.14)],.012,st);endgrp(k,(-1.35,ky+.05,.97),-6)
    cyl(-.72,ky-.12,.97,.06,.018,wd,seg=20);ball(-.72,ky-.12,.99,.05,mat('#e0bc50','metal',rough=.15),(1,1,.75));cyl(-.72,ky-.12,1.025,.008,.02,st,seg=10)
    cyl(-.98,ky-.17,.97,.045,.11,mat('#4a88a0','gloss'),seg=18);[tube([(-.98+a*.02,ky-.17,1.02),(-.98+a*.045,ky-.17+b*.02,1.19)],.006,mat(c,'gloss')) for a,b,c in((-1,0,'#d83a2a'),(0,1,'#2a4a9a'),(1,-1,'#22262a'),(.4,.6,'#d8a32c'))]
    pile(-.20,ky+.05,.97,9,.30,.22,.016,['#f6f3e8','#f0ecdc','#a8d4e8','#f2b8c4'],3,.012,3);pile(-2.35,ky+.6,.0,1,.001,.001,.001,None,1)
    # สมุดรับงานบนเคาน์เตอร์
    k=grp();[box(s*.125,0,.0,.24,.32,.014,mat('#f2ecd8','wall',var=.05),.003,rot=(0,s*2,0)) for s in(-1,1)];[box(s*.125,.11-i*.036,.017,.18*(1 if i%3 else .6),.005,.002,mat('#5a647a','wall',var=0),0) for s in(-1,1) for i in range(7)];tube([(.10,-.12,.03),(.24,-.02,.03)],.006,mat('#2a4a9a','gloss'));endgrp(k,(-.52,ky-.05,.975),-7)
    # ลังกระดาษ ถังขยะกระดาษ เก้าอี้สตูล ต้นไม้
    for i,(x,y,z,rz) in enumerate(((2.35,-.9,0,8),(2.38,-.92,.31,-5),(1.8,-1.15,0,-14))):box(x,y,z,.5,.38,.3,mat('#b9905e','wood',var=.12),.01,rot=(0,0,rz));box(x,y,z+.298,.07,.38,.005,mat('#d8c090','gloss'),0,rot=(0,0,rz));box(x,y-.193,z+.1,.2,.006,.11,mat(pc[i+1],'wall',var=0),0,rot=(0,0,rz))
    cyl(.72,-.25,0,.17,.42,mat('#4a7a8a','gloss',rough=.4),r2=.21,seg=24);[box(.72+r.uniform(-.1,.1),-.25+r.uniform(-.1,.1),.38+i*.02,.16,.12,.01,mat('#f4f0e4','wall',var=.03),0,rot=(r.uniform(-50,50),r.uniform(-50,50),r.uniform(0,90))) for i in range(9)]
    stool(1.35,.35,'#d8604a');stool(1.02,-1.75,'#3f8a9a');plant(-2.72,1.65,0,1.7,5,'#c8553d')
    # นาฬิกาไม่มี (กันอ่านเป็นหลักฐาน) ป้ายราคาเป็นขีด แมวกวัก
    box(2.35,Y-.02,1.55,.62,.02,.92,mat('#22444a','wall',var=.1),.008)
    for i in range(6):box(2.24-.02*(i%2),Y-.035,2.30-i*.125,.30-(i%3)*.04,.004,.028,mat(['#f4dc80','#f4f0e4'][i%2],'wall',var=0),0);box(2.56,Y-.035,2.30-i*.125,.09,.004,.028,mat('#f0a870','wall',var=0),0)
    # พัดลมเพดานหมุน
    fx,fy,fz=.1,-.1,2.78;tube([(fx,fy,3.2),(fx,fy,fz)],.018,st);cyl(fx,fy,fz-.07,.11,.12,st,seg=24,bev=.02)
    for q in range(3):a=a2/3*1+q*math.tau/3;box(fx+math.cos(a)*.52,fy+math.sin(a)*.52,fz-.03,.78,.15,.012,mat('#b8c2be','gloss',rough=.4),.004,rot=(8,0,math.degrees(a)))
    # ไฟแขวนเหนือเคาน์เตอร์ กับไฟหลอด
    sw=.05*math.sin(a2);on=1 if not(.6<ph<.66) else .5
    for i,x in enumerate((-2.05,-.95)):hanging(x,-.5,3.2,.72,4 if day else 60,swing=sw*(1 if i else -1),shade='#2f7d86',r=.05,glow=3 if day else 30)
    for x in(-1.2,1.3):box(x,1.0,3.12,1.3,.16,.05,st,.01);box(x,1.0,3.10,1.2,.07,.025,mat('#f4fbff','emit',emit=(2 if day else 5)*on),0)
    # ฝุ่นกระดาษลอย
    for i in range(16):ball(r.uniform(-2.4,2.4)+.08*math.sin(a2+i),r.uniform(-1,1),r.uniform(1.1,2.6)+.07*math.cos(a2+i),.006,mat('#fff4d8','emit',emit=1.0))
    if day:lamp(0,-4.4,2.6,120,'#fff2e0',2.8,'AREA',look=(0,1,1.1));[lamp(x,.9,3.0,34,'#f0f8ff',(1.2,.3),'AREA',look=(x,.9,0)) for x in(-1.2,1.3)]
    else:[lamp(x,.9,3.0,20*on,'#e4f2ff',(1.2,.3),'AREA',look=(x,.9,0)) for x in(-1.2,1.3)];lamp(-2.4,-4,2.7,16,'#ffc088',1.8,'AREA',look=(-.8,1,.8));lamp(2.4,-4.2,2.4,14,'#90a8ff',1.8,'AREA',look=(1,1,.8))
LAMPS=[('scan1',(-1.55,1.2,1.05)),('scan2',(.05,1.25,1.05)),('pc',(1.67,1.6,1.14)),('h1',(-2.05,-.5,2.45)),('h2',(-.95,-.5,2.45)),('tubeR',(1.3,1,3.1)),('fan',(.1,-.1,2.75))]
if __name__=='__main__':run2('u_copy',build,(10,20,620,310),LAMPS,thr=7,feather=8)
