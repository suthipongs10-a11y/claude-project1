# สตูดิโอเสียงของสถานีวิทยุมหาวิทยาลัย: ไฟแดงกำลังออกอากาศ เข็มวัดเสียงแกว่ง จานเสียงหมุน ม้วนเทป ไมค์แขนพับ ห้องกระจก แผ่นซับเสียง
from u_s15lib import *
CAM=(0,-4.3,1.95);LOOK=(0,1.2,1.18)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=NIGHT,exposure=.45 if day else .6,seed=67);r=random.Random(8)
    wl=mat('#94694c','wood',rough=.5,var=.22);wd=mat('#8a5a34','wood',rough=.35,var=.3);dk=mat('#17191e','gloss',rough=.35);dk2=mat('#262a31','metal',rough=.4);st=mat('#a8b2b8','metal',rough=.25);X=2.7;Y=2.2
    planks(-2.9,2.9,-5,2.3,('#5a3f2a','#4f3624','#66492f'),.16,rough=.22)
    # ห้องกระจกด้านหลัง: ไมค์ โคม เก้าอี้
    gx0,gx1,gz0,gz1=-1.35,1.35,1.12,2.28;wall(Y,-X,X,0,3.0,wl,holes=[(gx0,gz0,gx1,gz1)])
    box(0,4.6,0,4,.1,3,mat('#3a5a66','fabric',var=.2),0);[box(s*1.95,3.55,0,.1,2.2,3,mat('#335260','fabric',var=.2),0) for s in(-1,1)];box(0,3.55,2.9,4,2.2,.08,mat('#2c3a42','wall'),0);box(0,3.4,-.02,4,2.4,.03,mat('#4a3a30','fabric',var=.2),0)
    for i in range(9):
        for j in range(3):box(-1.6+i*.40,4.5,1.2+j*.42,.36,.10,.36,mat(['#c8784a','#3f7a86','#d8a850'][(i+j)%3],'fabric',var=.12),.05)
    box(0,3.35,.78,1.5,.7,.05,wd,.01);cyl(0,3.35,0,.06,.78,dk,seg=16);sw=.03*math.sin(a2)
    hanging(.0,3.3,2.9,.62,10 if day else 42,swing=sw,shade='#c8553d',r=.05,glow=8 if day else 26)
    k=grp();cyl(0,0,.0,.06,.20,dk2,seg=22,bev=.015);ring(0,0,.10,.10,.008,st);cyl(0,0,.20,.058,.05,st,r2=.02,seg=22);endgrp(k,(-.28,3.2,1.28),0);tube([(-.28,3.2,1.28),(-.20,3.25,.98),(-.12,3.35,.83)],.012,st)
    tube([(.42,3.55,.83),(.42,3.55,1.32)],.01,dk);ring(.42,3.5,1.40,.10,.014,dk);[cyl(.42+s*.10,3.5,1.38,.05,.04,mat('#c8553d','fabric'),rot=(0,90,0),seg=18) for s in(-1,1)]
    # กรอบกระจก แสงสะท้อน
    fm=mat('#3a2a20','wood',rough=.35,var=.2);frame(0,Y,gz0,gx1-gx0,gz1-gz0,fm,.09,1,1,.26)
    gx=bpy.data.materials.new('g');gx.use_nodes=True;p=gx.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*hx('#9fc0d8'),1);p.inputs['Roughness'].default_value=.02;p.inputs['Alpha'].default_value=.10;box(0,Y+.02,gz0,gx1-gx0,.01,gz1-gz0,gx,0)
    # ไฟแดงกำลังออกอากาศ เหนือกระจก (เป็นไอคอนคลื่น ไม่มีตัวหนังสือ)
    b=.72+.28*math.sin(a2);box(0,Y-.06,2.46,.92,.14,.30,dk,.03);box(0,Y-.135,2.495,.82,.02,.23,mat('#ff2f22','emit',emit=1.5*b),.01);wh=mat('#fff0e0','emit',emit=6*b);ball(0,Y-.155,2.61,.026,wh,(1,.4,1))
    for s in(-1,1):
        for q,R_ in enumerate((.07,.12,.17)):tube([(s*math.cos(t)*R_,Y-.155,2.61+math.sin(t)*R_*.62) for t in[-.8+i*.2 for i in range(9)]],.009,wh)
    lamp(0,Y-.35,2.5,(5 if day else 12)*b,'#ff4a34',(.8,.2),'AREA',look=(0,-1,1.0))
    # แผ่นซับเสียงลิ่มสองข้าง
    for s in(-1,1):
        for i in range(3):
            for j in range(5):
                x=s*(1.62+i*.36);z=.98+j*.40;m=mat(['#2f5d6a','#3a6f7c','#d08a4a'][(i*2+j)%5 if (i*2+j)%5<3 else 0],'fabric',var=.12)
                for q in range(4):
                    if (i+j)%2:mesh([(x-.17,Y-.01,z-.17+q*.085),(x+.17,Y-.01,z-.17+q*.085),(x+.17,Y-.10,z-.13+q*.085),(x-.17,Y-.10,z-.13+q*.085),(x+.17,Y-.01,z-.085+q*.085),(x-.17,Y-.01,z-.085+q*.085)],[(0,1,2,3),(3,2,4,5),(1,4,2),(0,3,5)],m)
                    else:mesh([(x-.17+q*.085,Y-.01,z-.17),(x-.17+q*.085,Y-.01,z+.17),(x-.13+q*.085,Y-.10,z+.17),(x-.13+q*.085,Y-.10,z-.17),(x-.085+q*.085,Y-.01,z+.17),(x-.085+q*.085,Y-.01,z-.17)],[(0,1,2,3),(3,2,4,5),(1,4,2),(0,3,5)],m)
    for s in(-1,1):box(s*(X+.05),-1,0,.1,7,3,mat('#6e5648','wood',rough=.5,var=.25),0)
    box(0,-1,3.0,6,7,.08,mat('#3f3a38','wall',var=.1),0)
    # ชั้นเทปกับแผ่นเสียง ซ้ายขวาใต้แผ่นซับ
    for s in(-1,1):
        x0=s*2.0;box(x0,Y-.2,0,1.3,.36,.04,wd,.008);box(x0,Y-.2,.72,1.34,.38,.05,wd,.01);box(x0,Y-.2,.36,1.3,.36,.03,wd,.005);[box(x0+a*.65,Y-.2,0,.04,.36,.72,wd,.005) for a in(-1,0,1)]
        for z in(.04,.39):
            x=x0-.62
            while x<x0+.60:
                w=r.uniform(.012,.035);box(x+w/2,Y-.24,z,w*.9,.28,r.uniform(.27,.30),mat(r.choice(BOOKC),'gloss',rough=.4,var=.05),.002);x+=w+.001
                if abs(x-x0)<.03:x=x0+.03
    plant(-2.35,Y-.22,.77,1.0,4,'#c8553d');k=grp();box(0,0,0,.62,.26,.34,wd,.02);cyl(-.17,-.135,.17,.11,.02,dk,rot=(90,0,0),seg=28);cyl(-.17,-.147,.17,.035,.02,st,rot=(90,0,0),seg=18);box(.13,-.135,.18,.24,.012,.09,mat('#ffca70','emit',emit=2.4),.004);box(.13+.09*math.sin(a2),-.145,.18,.007,.006,.09,mat('#d83a2a','emit',emit=1.5),0);[cyl(.05+q*.08,-.135,.08,.025,.03,mat('#d8c090','metal',rough=.25),rot=(90,0,0),seg=16) for q in range(3)];endgrp(k,(2.0,Y-.22,.77),0)
    # โต๊ะควบคุมหลัก: มิกเซอร์เอียง เฟเดอร์ ไฟวิ่ง เข็มวัด
    dy=.55;box(0,dy,.70,3.9,.95,.06,wd,.015);[box(s*1.9,dy,0,.07,.9,.70,wd,.01) for s in(-1,1)];box(0,dy+.42,0,3.7,.04,.70,mat('#5a3a26','wood',var=.25),0)
    k=grp();box(0,0,0,1.70,.62,.07,dk2,.015);[box(s*.87,0,-.01,.05,.66,.11,wd,.015) for s in(-1,1)]
    cc=['#e0584a','#f0b040','#58b8a0','#6a9ae0']
    for i in range(18):
        x=-.78+i*.092;box(x,-.13,.071,.012,.24,.003,mat('#0c0d10','wall',var=0),0);f=.5+.42*math.sin(i*1.7)+(.10*math.sin(a2+i) if i%4==1 else 0);box(x,-.24+.21*min(1,max(0,f)),.074,.034,.05,.022,mat(cc[i%4] if i%4==0 else '#e4e4dc','gloss',rough=.35),.006)
        for j in range(4):cyl(x,.06+j*.055,.071,.015,.02,mat(cc[(j+i//5)%4],'gloss',rough=.35),seg=12)
        lv=abs(math.sin(a2*2+i*.9))*abs(math.sin(i*.6+a2))
        ball(x+.03,-.02,.075,.007,mat('#6cf08a' if lv<.55 else '#ffb040','emit',emit=1+7*lv))
    e=endgrp(k,(0,dy-.10,.79),0);e.rotation_euler=(math.radians(9),0,0)
    # แผงเข็มวัดด้านหลังมิกเซอร์ กับแถบระดับเสียง
    k=grp();box(0,0,0,1.72,.16,.34,dk2,.02)
    for i,x in enumerate((-.62,-.24)):
        box(x,-.085,.08,.32,.012,.19,mat('#ffe2a0','emit',emit=1.0),.006);a=math.radians(50*(.55*math.sin(a2*2+i)+.35*math.sin(a2*3+i*2)));tube([(x,-.098,.09),(x+math.sin(a)*.15,-.098,.09+math.cos(a)*.15)],.005,mat('#14100e','wall',var=0));tube([(x+math.sin(t)*.15,-.096,.09+math.cos(t)*.15) for t in[-.9+q*.2 for q in range(10)]],.003,mat('#14100e','wall',var=0));tube([(x+math.sin(t)*.15,-.097,.09+math.cos(t)*.15) for t in(.55,.7,.85)],.006,mat('#d83020','emit',emit=1))
    for i in range(12):
        lv=.25+.7*abs(math.sin(a2*(1+i%3)+i*1.1))
        for j in range(8):on=j/8<lv;c='#58f08a' if j<5 else '#ffc040' if j<7 else '#ff4a3a';box(.09+i*.063,-.085,.075+j*.027,.05,.012,.019,mat(c,'emit',emit=2.2 if on else .10),0)
    endgrp(k,(0,dy+.30,.86),0)
    # จานเสียงซ้าย หมุน
    k=grp();box(0,0,0,.62,.50,.10,mat('#c8cec8','metal',rough=.25),.02);cyl(-.05,0,.10,.215,.018,st,seg=48);cyl(-.05,0,.118,.205,.008,mat('#0e0f12','gloss',rough=.18),seg=48);[ring(-.05,0,.127,R_,.0016,mat('#2c2f36','gloss',rough=.1),rot=(0,0,0)) for R_ in(.10,.13,.16,.185)];cyl(-.05,0,.126,.07,.004,mat('#e0584a','wall',var=0),seg=32);cyl(-.05+.035*math.cos(a2),.035*math.sin(a2),.129,.018,.004,mat('#fff0c8','wall',var=0),seg=14)
    for q in range(2):a=a2+q*math.pi;mesh([(-.05,0,.128)]+[(-.05+math.cos(a+t)*.20,math.sin(a+t)*.20,.128) for t in(-.10,0,.10)],[(0,1,2,3)],mat('#4a505c','gloss',rough=.12))
    cyl(.24,.17,.10,.035,.06,dk,seg=18);tube([(.24,.17,.17),(.23,-.06,.165),(.10+.006*math.sin(a2),-.11,.14)],.008,st);box(.10,-.115,.13,.03,.05,.018,dk,.004);endgrp(k,(-1.42,dy,.76),6)
    # เครื่องม้วนเทปขวา หมุนสองจาน
    k=grp();box(0,0,0,.66,.26,.56,wd,.02);box(0,-.135,.03,.60,.012,.50,mat('#b8c0c0','metal',rough=.3),.005)
    for s in(-1,1):
        cyl(s*.15,-.155,.38,.125,.012,mat('#d8dcd8','metal',rough=.2),rot=(90,0,0),seg=40);cyl(s*.15,-.150,.38,.095-(.02*s),.02,mat('#4a2c1c','gloss',rough=.3),rot=(90,0,0),seg=36)
        for q in range(3):a=-a2/3-q*math.tau/3;cyl(s*.15+math.cos(a)*.075,-.166,.38+math.sin(a)*.075,.026,.006,mat('#2a1a12','wall',var=0),rot=(90,0,0),seg=16)
        cyl(s*.15,-.17,.38,.022,.02,dk,rot=(90,0,0),seg=14)
    tube([(-.245,-.158,.33),(-.12,-.16,.19),(.12,-.16,.19),(.245,-.158,.33)],.004,mat('#4a2c1c','gloss'));box(0,-.155,.15,.20,.03,.07,dk,.008);[box(-.2+i*.08,-.15,.055,.05,.02,.035,mat('#e0584a' if i==2 else '#e8e4d8','gloss'),.004) for i in range(6)];ball(.25,-.15,.08,.012,mat('#ff3a2a','emit',emit=2+5*max(0,math.sin(a2*2))));endgrp(k,(1.42,dy+.10,.76),-6)
    # ไมค์แขนพับ ลอยหน้ามิกเซอร์
    tube([(-.95,dy+.38,.78),(-.98,dy+.2,1.42),(-.52,dy-.42,1.60),(-.42,dy-.50,1.46)],.013,st);[tube([(-.97+q,dy+.2,1.0),(-.985+q,dy+.18,1.36)],.004,dk) for q in(-.03,.03)];k=grp();cyl(0,0,0,.058,.17,dk2,seg=26,bev=.015);[ring(0,0,.03+q*.02,.0585,.003,st,rot=(0,0,0)) for q in range(6)];ring(0,-.0,.09,.095,.007,st);e=endgrp(k,(-.42,dy-.54,1.25),0);e.rotation_euler=(math.radians(-18),0,0)
    # หูฟัง แก้วกาแฟ กระดาษคิว โทรศัพท์คว่ำ
    ring(.98,dy-.30,.80,.10,.012,dk,rot=(12,0,30));[cyl(.98+s*.09,dy-.30-s*.05,.79,.05,.04,mat('#c8553d','fabric'),rot=(0,90,30),seg=20) for s in(-1,1)];mug(-.98,dy-.32,.76,'#e0a040',.045)
    for i in range(3):q_=-.98+.02*math.sin(a2+i*2);ball(q_,dy-.32,.92+.07*i+.05*((ph*2+i*.3)%1),.02-.003*i,mat('#d8dce0','emit',emit=.10),(1,.3,1.3))
    paper_=lambda x,y,rz,c:box(x,y,.762,.21,.30,.004,mat(c,'wall',var=.04),0,rot=(0,0,rz));paper_(1.35,dy-.32,-14,'#f2ecd8');paper_(1.58,dy-.30,9,'#f6e0a8');[box(1.35,dy-.23-i*.035,.768,.14*(1 if i%2 else .7),.005,.002,mat('#5a647a','wall',var=0),0,rot=(0,0,-14)) for i in range(5)]
    # เก้าอี้หมุนหันหลัง สายไฟ พรม
    k=grp();cyl(0,0,.44,.25,.07,mat('#2f7d86','fabric',var=.15),seg=30,bev=.03);box(0,-.24,.60,.46,.07,.46,mat('#2f7d86','fabric',var=.15),.05,rot=(8,0,0));cyl(0,0,.12,.03,.32,st,seg=14);[tube([(0,0,.12),(math.cos(q*math.tau/5)*.28,math.sin(q*math.tau/5)*.28,.05)],.02,dk) for q in range(5)];endgrp(k,(.62,-.62,0),-24)
    box(0,-1.1,.0,3.2,1.9,.012,mat('#7a3a34','fabric',var=.2,scale=8),0);[box(0,-1.1+s*.85,.012,3.0,.05,.004,mat('#e0b860','fabric',var=.1),0) for s in(-1,1)]
    tube([(1.7,dy+.3,.72),(1.95,dy-.1,.3),(2.1,-.4,.03),(1.6,-1.0,.03),(2.2,-1.6,.03)],.014,dk);tube([(-1.7,dy+.3,.72),(-2.0,dy,.35),(-2.15,-.3,.03),(-2.5,-1.1,.03)],.014,mat('#c8553d','gloss'))
    lamp(-1.8,-.3,2.8,200 if day else 100,'#ffcf98',.4,'SPOT',look=(-1.2,.6,.8),spot=80);lamp(1.8,-.3,2.8,200 if day else 100,'#ffcf98',.4,'SPOT',look=(1.2,.6,.8),spot=80);lamp(0,-.4,2.85,200 if day else 110,'#ffe0b8',.4,'SPOT',look=(0,.45,.8),spot=75)
    [lamp(s_*2.0,.9,2.9,70 if day else 42,'#ffc890',(1.0,.2),'AREA',look=(s_*2.0,2.2,1.2)) for s_ in(-1,1)]
    [cyl(x,-.3,2.86,.09,.14,dk,seg=20) for x in(-1.8,0,1.8)]
    lamp(0,-4,2.8,190 if day else 75,'#ffe8d0' if day else '#8aa0f0',2.4,'AREA',look=(0,1,.8));lamp(0,dy-.05,1.35,3,'#ffd890',(1.4,.2),'AREA',look=(0,-2,.8))
LAMPS=[('air',(0,2.1,2.6)),('vu',(-.43,.75,1.0)),('bars',(.44,.75,1.0)),('disc',(-1.47,.5,.9)),('reel',(1.42,.5,1.14)),('booth',(0,3.3,2.2)),('radio',(2.13,1.85,1.0))]
if __name__=='__main__':run2('u_radio',build,(20,0,600,290),LAMPS,thr=7,feather=8)
