# ห้องควบคุมอาคาร: จอกล้องเก้าจอ ตู้นาฬิกาแม่มีลูกตุ้ม หน้าปัดย่อยรายชั้น (ไม่มีเข็มบอกเวลา) แผงไฟ พวงกุญแจ พัดลมตั้งโต๊ะ
from u_s14lib import *
CAM=(.05,-4.5,1.75);LOOK=(.0,.8,1.42)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=DAWN if day else NIGHT,exposure=.05 if day else .9,seed=86);r=random.Random(8)
    wl=mat('#7f8a80','wall',var=.2,scale=1.5);pn=mat('#5d6c6a','metal',rough=.42,var=.2,scale=3);dk=mat('#1f2629','metal',rough=.4,var=.2);wd=mat('#6a4028','wood',rough=.32,var=.3);wd2=mat('#402618','wood',rough=.35,var=.3);br=mat('#d8ae54','metal',rough=.22,var=.1);iv=mat('#ece4ca','gloss',rough=.4,var=.04)
    X=3.3;Y=2.0;wall(Y,-X,X,0,3.3,wl)
    for s in(-1,1):box(s*X,-.5,0,.2,6,3.3,wl,0)
    box(0,-.5,3.3,6.8,6,.1,mat('#6c766e','wall',var=.1),0);tiles(-3.4,3.4,-4.6,2,.5,('#4c5652','#545e5a','#46504c'),'#262c2a',rough=.2,seed=3)
    # ตู้นาฬิกาแม่: ตู้ไม้สูง กระจกหน้า ลูกตุ้มทองแกว่ง เฟืองหมุน
    mx=-2.05;box(mx,Y-.22,.12,.86,.42,2.45,wd2,.02);box(mx,Y-.24,2.57,1.0,.5,.1,wd,.03);box(mx,Y-.24,0,.98,.5,.14,wd,.02);box(mx,Y-.435,.3,.62,.012,2.08,mat('#c8b078' ,'emit',emit=.16),0)
    for s in(-1,1):box(mx+s*.36,Y-.45,.22,.1,.05,2.26,wd,.012)
    for z in(.2,1.34,2.4):box(mx,Y-.45,z,.8,.05,.09,wd,.012)
    zc=1.95;cyl(mx,Y-.455,zc,.25,.02,iv,rot=(90,0,0),seg=48);ring(mx,Y-.47,zc,.26,.018,br)
    for i in range(60):
        q=i*math.tau/60;l=.03 if i%5==0 else .012;tube([(mx+math.sin(q)*(.235-l),Y-.468,zc+math.cos(q)*(.235-l)),(mx+math.sin(q)*.235,Y-.468,zc+math.cos(q)*.235)],.0035 if i%5==0 else .002,dk)
    # เข็มวินาทีสีแดงอย่างเดียว เดินหนึ่งรอบต่อหนึ่งวงภาพ
    tube([(mx-math.sin(a2+4)*.05,Y-.476,zc-math.cos(a2+4)*.05),(mx+math.sin(a2+4)*.21,Y-.476,zc+math.cos(a2+4)*.21)],.005,mat('#d8382c','gloss'));ball(mx,Y-.478,zc,.016,br)
    sw=.20*math.sin(a2*2);pt=(mx,Y-.46,1.30);e=(mx+math.sin(sw)*.72,Y-.46,1.30-math.cos(sw)*.72);tube([pt,e],.008,br);cyl(e[0],e[1],e[2],.095,.03,br,rot=(90,0,0),seg=36);ring(e[0],e[1]-.02,e[2],.06,.006,wd2)
    for gx,gz,R,t,d in((-.13,1.15,.12,16,1),(.09,1.10,.075,10,-1)):
        q0=d*a2/ (1 if t==16 else 1);cyl(mx+gx,Y-.452,gz,R*.8,.014,br,rot=(90,0,0),seg=32)
        for i in range(t):q=q0/t*2+i*math.tau/t;box(mx+gx+math.sin(q)*R*.86,Y-.452,gz+math.cos(q)*R*.86-.012,.024,.014,.024,br,0)
    # แถวหน้าปัดย่อยรายชั้น มีแต่เข็มวินาที
    for i in range(5):
        x=-.95+i*.46;z=2.78;cyl(x,Y-.03,z,.17,.05,dk,rot=(90,0,0),seg=36);cyl(x,Y-.06,z,.15,.012,iv,rot=(90,0,0),seg=36)
        for k in range(12):q=k*math.tau/12;box(x+math.sin(q)*.125,Y-.068,z+math.cos(q)*.125-.006,.008,.003,.014,dk,0)
        tube([(x,Y-.074,z),(x+math.sin(a2+i*1.9+1)*.12,Y-.074,z+math.cos(a2+i*1.9+1)*.12)],.004,mat('#d8382c','gloss'));ball(x,Y-.075,z,.012,br);tube([(x,Y-.03,z-.17),(x,Y-.03,z-.27)],.01,dk)
    tube([(-1.5,Y-.03,2.51),(1.0,Y-.03,2.51)],.014,dk)
    # ผนังจอกล้อง 3x3
    cols=['#7fb0a4','#86a6bc','#8fae92']
    for j in range(3):
        for i in range(3):
            x=-.72+i*.80;z=1.12+j*.46;box(x,Y-.12,z,.76,.2,.43,dk,.02);sc=mat(cols[(i+j)%3],'emit',emit=.5 if day else .85);box(x,Y-.225,z+.04,.66,.008,.34,sc,0);r2=random.Random(i*3+j)
            d2=mat('#25363a','emit',emit=.25);l2=mat('#d8efe6','emit',emit=1.3)
            # ภาพในจอ: ทางเดิน ชั้นหนังสือ บันได ว่างเปล่า
            k_=(i*2+j)%3
            if k_==0:
                mesh([(x-.33,Y-.231,z+.04),(x+.33,Y-.231,z+.04),(x+.09,Y-.231,z+.18),(x-.09,Y-.231,z+.18)],[(0,1,2,3)],d2);box(x,Y-.232,z+.18,.18,.003,.13,l2,0)
                for s in(-1,1):
                    for q in range(3):box(x+s*(.29-q*.07),Y-.232,z+.12+q*.02,.035,.003,.18-.035*q,d2,0)
            elif k_==1:
                for q in range(5):box(x-.27+q*.135,Y-.231,z+.09,.10,.003,.25,d2,0)
                for q in range(5):
                    for u in range(3):box(x-.27+q*.135,Y-.234,z+.12+u*.075,.08,.002,.018,l2 if r2.random()<.5 else sc,0)
            else:
                for q in range(6):box(x-.24+q*.085,Y-.231,z+.05,.08,.003,.04+q*.04,d2,0)
                box(x+.2,Y-.232,z+.30,.12,.003,.05,l2,0)
            zz=z+.04+((ph+(i*3+j)*.13)%1)*.32;box(x,Y-.236,zz,.66,.002,.014,mat('#eafff6','emit',emit=1.0),0)
            if ph%.5<.25:ball(x-.29,Y-.238,z+.345,.012,mat('#ff5040','emit',emit=5),(1,.2,1))
    if not day:lamp(.1,Y-.7,1.75,22,'#9fe0d0',(2.2,1.2),'AREA',look=(0,-1.4,.9))
    # แผงควบคุมหน้าจอ ปุ่ม คันโยก ไฟรายชั้น
    dx,dy=.45,.95;mesh([(dx-1.75,dy-.42,.80),(dx+1.75,dy-.42,.80),(dx+1.75,dy+.35,1.02),(dx-1.75,dy+.35,1.02),(dx-1.75,dy-.42,.0),(dx+1.75,dy-.42,.0),(dx+1.75,dy+.35,.0),(dx-1.75,dy+.35,.0)],[(0,1,2,3),(4,5,1,0),(5,6,2,1),(7,4,0,3),(6,7,3,2)],pn);sl=.22/.77
    def on(x,y,r_=0):return .80+(y-(dy-.42))*sl+r_
    ang=math.degrees(math.atan(sl))
    for i in range(22):
        for j in range(3):
            c,e=r.choice((('#58e090',2.5),('#f0c850',1.8),('#e8e4d4',.6),('#d8463a',1.6),('#6fb8f0',1.8)));bl=1+.8*math.sin(a2+i*1.3+j*2.1) if (i+j)%5==0 else 1;x=dx-1.62+i*.10;y=dy-.28+j*.09;box(x,y,on(x,y,-.012),.055,.055,.03,mat(c,'emit',emit=round(e*bl*(.6 if day else 1),2)),.006,rot=(ang,0,0))
    for i in range(7):
        x=dx+.72+i*.13;box(x,dy-.13,on(x,dy-.13,.001),.03,.36,.006,dk,0,rot=(ang,0,0));y=dy-.25+.22*((i*37%10)/10);box(x,y,on(x,y,.0),.06,.045,.05,br,.008,rot=(ang,0,0))
    box(dx,dy-.435,.12,3.3,.02,.55,mat('#4a5856','metal',rough=.45,var=.2),.01)
    for i in range(8):box(dx-1.4+i*.4,dy-.45,.2,.3,.006,.38,pn,.008)
    # ไมค์ประกาศ วิทยุสื่อสาร แก้วน้ำ กล่องข้าว รูปเด็กเล็กในกรอบ
    qx=-1.02;cyl(qx,dy-.2,on(0,dy-.2),.055,.03,dk,seg=24);tube([(qx,dy-.2,.92),(qx+.02,dy-.2,1.12),(qx+.05,dy-.33,1.24)],.011,br);cyl(qx+.055,dy-.36,1.24,.03,.07,dk,rot=(60,0,0),seg=18)
    box(1.95,dy+.05,on(0,dy+.05),.2,.03,.24,wd,.01,rot=(-12,0,-14));box(1.95,dy+.03,on(0,dy+.03)+.03,.15,.012,.18,mat('#e8c8a0','wall',var=.05),0,rot=(-12,0,-14));ball(1.955,dy+.018,on(0,dy)+.15,.035,mat('#c08c6a','fabric',var=0),(1,.2,1));ball(1.955,dy+.02,on(0,dy)+.075,.05,mat('#e8a0a8','fabric',var=0),(1,.2,.8))
    # แผงแขวนกุญแจ กับไฟฉายขวา ปฏิทินเปล่า
    kx,kz=2.35,1.45;box(kx,Y-.03,kz,1.0,.05,.86,wd,.012)
    for j in range(3):
        for i in range(5):
            x=kx-.38+i*.19;z=kz+.72-j*.26;tube([(x,Y-.06,z),(x,Y-.1,z),(x,Y-.103,z+.014)],.005,br)
            if (i+j*2)%6!=2:
                q=.05*math.sin(a2+i+j);ring(x,Y-.095,z-.022,.02,.004,br)
                for u in(-.18,.12):box(x+u*.09,Y-.095,z-.13,.013,.006,.09,br if u<0 else mat('#c0c6ca','metal',rough=.3),0,rot=(0,math.degrees(u*.6+q),0))
    tube([(kx-.3,Y-.06,1.36),(kx+.3,Y-.06,1.36)],.012,dk) if False else None
    # พัดลมตั้งโต๊ะบนตู้เตี้ยขวา หมุน
    fx,fy=2.7,.55;box(fx,fy,0,.8,.55,.78,pn,.02)
    for j in range(3):box(fx,fy-.285,.06+j*.24,.7,.02,.21,mat('#52605e','metal',rough=.42,var=.2),.008);box(fx,fy-.3,.17+j*.24,.18,.02,.025,br,.004)
    cyl(fx,fy,.78,.12,.03,iv,seg=28);cyl(fx,fy,.81,.018,.2,iv,seg=12);fz=1.18;cyl(fx,fy+.03,fz,.06,.12,iv,rot=(90,0,0),seg=20)
    for k in range(4):
        q=-ph*math.tau/4+k*math.tau/4;vs=[]
        for d,w,o in((.04,.03,0),(.12,.07,.02),(.19,.05,.03)):vs+=[(fx+math.sin(q)*d-math.cos(q)*w,fy-.06,fz+math.cos(q)*d+math.sin(q)*w),(fx+math.sin(q)*d+math.cos(q)*w,fy-.03-o,fz+math.cos(q)*d-math.sin(q)*w)]
        mesh(vs,[(0,1,3,2),(2,3,5,4)],mat('#4f93a0','gloss',rough=.3),True)
    for R in(.09,.15,.215):ring(fx,fy-.09,fz,R,.004,iv)
    ring(fx,fy-.05,fz,.225,.009,iv)
    for k in range(18):q=k*math.tau/18;tube([(fx+math.sin(q)*.03,fy-.10,fz+math.cos(q)*.03),(fx+math.sin(q)*.22,fy-.06,fz+math.cos(q)*.22)],.0025,iv)
    # เก้าอี้เวร มีเบาะ กระเป๋าสะพายวางพร้อมกลับบ้าน
    cx,cy=.1,-.45;sf=mat('#33484c','fabric',var=.15,scale=12);box(cx,cy,.46,.5,.48,.08,sf,.03);box(cx,cy-.25,.56,.46,.07,.5,sf,.035);cyl(cx,cy,.12,.028,.34,br,seg=12)
    for i in range(5):q=i*math.tau/5+.3;tube([(cx,cy,.13),(cx+math.cos(q)*.28,cy+math.sin(q)*.28,.05)],.018,dk)
    k=grp();box(0,0,0,.42,.2,.32,mat('#7a5a34','fabric',var=.2,scale=10),.06);box(0,-.10,.10,.38,.03,.2,mat('#6a4c2a','fabric',var=.2),.02);tube(sag((-.19,0,.3),(.19,0,.3),-.26,12),.013,mat('#4a341e','fabric',var=0));endgrp(k,(-2.35,-.55,0),14)
    # โคมโต๊ะอุ่น หลอดเพดาน
    tubelight(-.2,.2,3.24,1.5,1.6 if day else .5,0,34 if day else 8,'#dcece4')
    lx=-1.28;cyl(lx,dy+.12,.98,.07,.02,dk,seg=22);tube([(lx,dy+.12,1.0),(lx-.05,dy+.12,1.22),(lx+.09,dy+.0,1.36)],.011,br);cyl(lx+.11,dy-.02,1.32,.085,.08,mat('#a8402f','gloss',rough=.3),r2=.04,seg=26,rot=(0,-18,0));ball(lx+.12,dy-.03,1.30,.03,mat('#ffe0a8','emit',emit=3 if day else 16));lamp(lx+.12,dy-.06,1.26,6 if day else 14,'#ffb860',.05)
    if day:lamp(0,-4.2,3,80,'#d8e4ff',2.6,'AREA',look=(0,1,1.2));lamp(-3,-2.5,2.6,40,'#ffc49a',1.4,'AREA',look=(-1.6,2,1.2))
    else:lamp(-2.9,-2.8,2.8,30,'#ffb870',1.4,'AREA',look=(-1.9,1.9,1.4));lamp(3,-3,2.7,22,'#5f82e0',1.5,'AREA',look=(1.6,1.4,.8))
LAMPS=[('cams',(.1,1.78,1.75)),('master',(-2.05,1.55,1.95)),('pend',(-2.05,1.54,.6)),('lamp',(-1.16,.92,1.3)),('fan',(2.7,.45,1.18)),('dials',(0,1.95,2.78))]
if __name__=='__main__':run2('u_ctrl',build,(20,10,600,280),LAMPS,thr=6,feather=8)
