# ห้องฟังเทป: ผนังซับเสียง จอคลื่นเสียงใหญ่ โคมเขียว หูฟังครอบใบใหญ่บนขาตั้ง ชั้นแฟ้ม ถ้วยปากกาเขียว
from u_s17lib import *
CAM=(.25,-3.3,1.60);LOOK=(.0,1.0,1.20)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=NIGHT,exposure=1.75,seed=172);r=random.Random(9)
    wl=mat('#3c4a44','wall',var=.14);wd=mat('#6a4630','wood',rough=.34,var=.3);dk=mat('#16181b','gloss',rough=.35,var=.06);st=mat('#8c979a','metal',rough=.3);br=mat('#d0a656','metal',rough=.25);X=2.5;Y=1.75
    planks(-3,3,-5,2,('#4e3a2c','#443226','#584232'),.16,rough=.32);wall(Y,-X,X,0,2.8,wl);[box(s*(X+.05),-1.2,0,.1,6.2,2.8,wl,0) for s in(-1,1)];box(0,-1.2,2.8,6,6.4,.08,mat('#26302c','wall'),0)
    # แผ่นซับเสียงปิรามิด
    f1=mat('#2c3a36','fabric',var=.16)
    P1=joined(lambda:mesh([(-.1,0,-.1),(.1,0,-.1),(.1,0,.1),(-.1,0,.1),(0,-.075,0)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],f1))
    for i in range(17):
        for j in range(8):
            if not(5<=i<=11 and j<2):inst(P1,-1.68+i*.205,Y-.01,1.12+j*.205)
    # จอใหญ่สองจอ คลื่นเสียง
    ty=1.15;box(0,ty,.72,3.0,.78,.05,wd,.014);[box(x,ty,0,.07,.66,.72,wd,.012) for x in(-1.4,1.4)]
    monitor(-.32,ty+.20,.99,1.02,ph,'wave','q1',5,2.0);monitor(.78,ty+.14,.95,.66,ph,'log','q2',-20,1.5);lamp(-.3,ty-.02,1.3,12,'#8ff0dc',(.9,.5),'AREA',look=(-.1,-1.6,1.0))
    # โคมเขียวแบบโต๊ะทนาย
    k=grp();cyl(0,0,0,.075,.018,br,seg=28);tube([(0,0,.02),(0,0,.27)],.010,br);G=mat('#1f8a5c','gloss',rough=.15,var=0);vs=[];n=14
    for i in range(n+1):
        q=math.pi*i/n
        for x in(-.16,.16):vs.append((x,-math.cos(q)*.075,.27+math.sin(q)*.062))
    mesh(vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],G,True);tube([(-.12,0,.285),(.12,0,.285)],.014,mat('#fff0c8','emit',emit=26));endgrp(k,(-1.12,ty+.12,.77),12);lamp(-1.12,ty+.06,.99,15,'#ffe0a0',(.28,.08),'AREA',look=(-1.05,ty-.2,.7));lamp(-1.12,ty+.12,1.12,6,'#6fe8a8',.1)
    # หูฟังครอบใหญ่บนขาตั้งไม้ เครื่องผสมเสียง ปุ่มเลื่อน
    cyl(1.22,ty-.05,.77,.075,.02,wd,seg=26);tube([(1.22,ty-.05,.78),(1.22,ty-.05,1.13)],.014,wd);headset(1.22,ty-.05,1.045,-14,'#5a3a28',1.55,'#8fe060',False)
    k=grp();box(0,0,0,.62,.30,.05,dk,.010)
    for i in range(8):
        x=-.26+i*.074;box(x,-.03,.05,.010,.18,.003,mat('#3c4448','metal'),0);y=-.09+.12*abs(math.sin(i*1.7+(.5*math.sin(a2) if i%3==0 else 0)));box(x,y,.052,.032,.020,.022,mat('#e8e4d8','gloss'),.004);cyl(x,.105,.05,.012,.022,mat(['#d8604a','#e0b04a','#5ee0c0'][i%3],'gloss',rough=.3),seg=14)
        for q in range(4):
            on=(math.sin(a2*2+i*.9)*.5+.5)*4>q;box(x+.020,-.10+q*.030,.051,.008,.018,.003,mat('#6ff09a' if q<3 else '#ff6a4a','emit',emit=5 if on else .15),0)
    endgrp(k,(.18,ty-.17,.77),-4)
    # กระดาษเลขเวลา ปากกาเขียวในถ้วย (ปากกาเขียวอยู่ในเรื่อง)
    for i in range(3):box(-.56-i*.03,ty-.20-i*.01,.771+i*.004,.25,.18,.004,mat('#ece6d4','fabric',var=.05),0,rot=(0,0,8-i*6))
    [box(-.60+q*.05,ty-.14-.022*j,.785,.034,.004,.001,mat('#3a9a5a','fabric',var=0),0,rot=(0,0,8)) for q in range(4) for j in range(6)]
    cyl(-.86,ty+.02,.77,.036,.09,mat('#c8b48a','wall'),seg=20);[tube([(-.86+q*.012,ty+.02,.80),(-.86+q*.030,ty+.02+.008*q,.94)],.0055,mat(c,'gloss',rough=.3)) for q,c in((-1,'#2f9a58'),(0,'#2f9a58'),(1,'#2f9a58'),(2,'#22262c'))]
    # ชั้นแฟ้มซ้าย ตู้ลิ้นชักขวา ป้ายบนผนัง
    k=grp();box(0,0,0,.95,.34,2.15,wd,.014);[box(0,-.02,.10+j*.42,.87,.32,.36,mat('#241810','wood'),0) for j in range(5)]
    for j in range(5):
        x=-.40
        while x<.34:
            w=r.uniform(.055,.09);box(x+w/2,-.10,.11+j*.42,w*.92,.20,r.uniform(.27,.32),mat(r.choice(['#3f6a5e','#8a5a3a','#c8b48a','#2f4650','#7a3a34']),'fabric',var=.1),.004);box(x+w/2,-.202,.20+j*.42,w*.6,.003,.07,mat('#ece6d4','fabric',var=0),0);x+=w
    endgrp(k,(-2.0,Y-.22,0),0)
    cab=mat('#5c6a68','metal',rough=.42,var=.15);box(2.02,Y-.28,0,.62,.50,1.12,cab,.012)
    for j in range(3):box(2.02,Y-.535,.05+j*.36,.56,.02,.32,mat('#6a7a77','metal',rough=.4,var=.12),.006);box(2.02,Y-.55,.24+j*.36,.16,.02,.025,st,.004);box(2.02,Y-.55,.13+j*.36,.14,.004,.05,mat('#ece6d4','fabric',var=0),0)
    plant(2.02,Y-.28,1.12,.40,5);box(2.05,Y-.03,1.94,.62,.03,.36,mat('#ece6d4','wall',var=.05),.004);thai('ฟังก่อน แล้วค่อยเชื่อ',2.05,Y-.05,2.09,.052,'#2f4a42')
    ochair(.62,-.12,-28,'#3a4a42');box(-1.6,-.9,.004,1.8,1.3,.012,mat('#5a3a30','fabric',var=.2,scale=9),0,rot=(0,0,7))
    # ฝุ่นลอยในแสงโคม
    for i in range(16):q=(ph+i*.137)%1;ball(-1.35+r.uniform(0,.6),ty-.25+r.uniform(-.1,.2),.85+q*.45,.0032,mat('#fff0c0','emit',emit=round(2.0*math.sin(q*math.pi),2)+.01))
    lamp(-2.2,-2.6,2.4,42,'#ffb870',1.3,'AREA',look=(-.8,1.2,1));lamp(2.3,-2.6,2.4,30,'#5fb0c8',1.3,'AREA',look=(.9,1.4,.9));lamp(0,.2,2.7,9,'#d8f0e0',.8,'AREA',look=(0,1.2,.8))
LAMPS=[('wave',(-.32,1.3,1.3)),('lamp',(-1.12,1.2,1.06)),('mix',(.18,.95,.82)),('head',(1.22,1.1,1.05))]
if __name__=='__main__':run2('u_qa',build,(0,0,640,300),LAMPS,thr=6,feather=4)
