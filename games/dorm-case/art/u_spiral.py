# บันไดเหล็กวนหน้าห้องวิทยานิพนธ์: บันไดวนรอบเสากลาง ห้องกระจกหลังมีเล่มปกแข็งเรียงแน่น โคมห้อยแกว่ง เงาซี่บันไดเดินบนผนัง
from u_s14lib import *
CAM=(.55,-5.4,1.9);LOOK=(.1,.6,1.62)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=DAWN if day else NIGHT,exposure=.05 if day else .95,seed=85);r=random.Random(5)
    wl=mat('#a08c70','wall',var=.2,scale=1.3);wd=mat('#74452a','wood',rough=.3,var=.3);wd2=mat('#472b1b','wood',var=.3);ir=mat('#31403e','metal',rough=.42,var=.3,scale=4);ru=mat('#6a4a34','metal',rough=.6,var=.4,scale=6);br=mat('#cda24c','metal',rough=.25,var=.12);dk=mat('#22282a','metal',rough=.45)
    X=4.4;Y=2.3;dx0,dx1=.85,3.75;wall(Y,-X,X,0,4.6,wl,holes=[(dx0,0,dx1,2.7),(-3.6,1.6,-2.5,3.7)])
    for s in(-1,1):box(s*X,-1,0,.2,8,4.6,wl,0)
    box(0,-1,4.6,9,8,.1,mat('#7f705a','wall'),0);planks(-4.6,4.6,-5.6,2.3,('#6a4a32','#5e402a','#74523a'),.18,4,rough=.22);box(0,Y-.012,0,2*X,.025,.18,wd2,.004) if False else None
    # หน้าต่างโค้งแคบซ้าย
    frame(-3.05,Y,1.6,1.1,2.1,wd2,.08,2,4,.16);city(y=20,x0=-22,x1=2,base=-3,hmin=4,hmax=8,seed=7,lit=.1 if day else .3,color='#8f94b8' if day else '#141d3a')
    # ห้องวิทยานิพนธ์หลังกระจก
    cx=(dx0+dx1)/2;ww=dx1-dx0;box(cx,Y+2.0,0,ww+1.4,.1,3,mat('#7a6a50','wall'),0);box(cx,Y+1,2.9,ww+1.4,2.2,.08,mat('#8a7a60','wall'),0)
    box(cx,Y+1,-.02,ww+1.2,2,.03,mat('#7a3436','fabric',var=.15),0)
    for x0 in(dx0+.02,dx0+1.02,dx0+2.02):
        rx=x0+.46;box(rx,Y+1.85,0,.95,.04,2.55,wd2,0)
        for s in(-1,1):box(rx+s*.47,Y+1.68,0,.05,.36,2.55,wd2,.006)
        for j in range(7):
            z=.05+j*.36;box(rx,Y+1.68,z-.02,.94,.36,.03,wd,.004);x=rx-.44;c=('#7a1f26','#20345e','#24573f','#2a2a30')[(j+int(x0*3))%4]
            while x<rx+.40:
                if r.random()<.05:x+=.05;continue
                w=r.uniform(.036,.058);box(x+w/2,Y+1.62,z+.012,w*.94,.22,.29,mat(c,'fabric',var=.1,scale=10),.004);box(x+w/2,Y+1.507,z+.20,w*.6,.004,.05,mat('#d8b45a','metal',rough=.3,var=0),0);box(x+w/2,Y+1.507,z+.05,w*.6,.004,.012,mat('#d8b45a','metal',rough=.3,var=0),0);x+=w+.002
    box(cx+.2,Y+.75,.7,1.2,.6,.05,wd,.012);
    for a in(-.52,.52):
        for b in(-.24,.24):box(cx+.2+a,Y+.75+b,0,.05,.05,.7,wd2,.006)
    banker(cx+.5,Y+.8,.75,.8 if day else 1.4);pile(cx-.12,Y+.75,.75,4,.3,.23,.045,['#7a1f26','#20345e','#24573f'],5,.02,8)
    # กรอบประตูกระจก บานหนึ่งเปิดเข้าใน
    frame(cx,Y,0,ww,2.7,wd2,.1,1,1,.18);n=3
    for i in range(n):
        x=dx0+ww/n*(i+.5)
        if i!=1:
            for s in(-1,1):box(x+s*(ww/n/2-.04),Y+.02,0,.08,.07,2.68,wd,.008)
            for z in(0,1.02,2.6):box(x,Y+.02,z,ww/n,.07,.1 if z else .22,wd,.008)
            box(x,Y+.02,.2,ww/n-.1,.008,2.4,mat('#a8d8d0','glass'),0)
    k=grp()
    for s in(0,ww/n-.04):box(s+.02,0,0,.08,.05,2.6,wd,.008)
    for z in(0,1.02,2.5):box(ww/n/2,0,z,ww/n,.05,.1 if z else .22,wd,.008)
    ball(ww/n-.08,-.05,1.0,.035,br);endgrp(k,(dx0+ww/n,Y+.05,0),62)
    # บันไดวน: เสากลาง ขั้นบันไดแผ่นเหล็กฉลุ ราวคดเกลียว ซี่ลูกกรง
    sx,sy=-1.15,.35;R=1.12;st=17;tw=math.radians(27);h0=.215;A0=math.radians(-118)
    cyl(sx,sy,0,.075,4.7,ir,seg=24);cyl(sx,sy,0,.2,.05,ir,seg=32,bev=.01)
    for i in range(0,5):ring(sx,sy,.55+i*.95,.085,.014,br,(0,0,0))
    H=[]
    for i in range(st):
        a=A0+i*tw;z=(i+1)*h0;b0,b1=a-tw*.50,a+tw*.54;vs=[]
        for q,zz in((0,z),(1,z-.03)):
            for ang,rr in((b0,.08),(b0,R),((b0+b1)/2,R*1.015),(b1,R),(b1,.08)):vs.append((sx+math.cos(ang)*rr,sy+math.sin(ang)*rr,zz))
        mesh(vs,[(0,1,2,3,4),(9,8,7,6,5),(0,5,6,1),(1,6,7,2),(2,7,8,3),(3,8,9,4),(4,9,5,0)],ru if i%5==3 else ir)
        for k_ in range(3):
            rr=.35+k_*.27;tube([(sx+math.cos(b0)*rr,sy+math.sin(b0)*rr,z+.003),(sx+math.cos(b1)*rr,sy+math.sin(b1)*rr,z+.003)],.008,br if k_==2 else dk)
        px_,py=sx+math.cos(a)*(R-.03),sy+math.sin(a)*(R-.03);tube([(px_,py,z-.05),(px_,py,z+.86)],.013,ir);ball(px_,py,z+.42,.026,br)
        a_=a+tw/2;tube([(sx+math.cos(a_)*(R-.03),sy+math.sin(a_)*(R-.03),z+h0/2),(sx+math.cos(a_)*(R-.03),sy+math.sin(a_)*(R-.03),z+.86+h0/2)],.009,ir)
    HR=[(sx+math.cos(A0+t*tw)*(R-.03),sy+math.sin(A0+t*tw)*(R-.03),(t+1)*h0+.87) for t in np.linspace(-.6,st-1,140)] if 'np' in globals() else [(sx+math.cos(A0+t/8*tw)*(R-.03),sy+math.sin(A0+t/8*tw)*(R-.03),(t/8+1)*h0+.87) for t in range(-5,(st-1)*8)]
    tube(HR,.026,wd);tube([(x,y,z-.06) for x,y,z in HR],.010,br)
    # โคมห้อยแกว่ง ทำเงาซี่บันไดเคลื่อนบนผนัง
    lx,ly,lz=hanging(.42,-.25,4.6,1.45,58 if not day else 16,'#ffc078',.075*math.sin(a2),'#7a2f2a',.055,14)[0:3]
    # ชั้นหนังสือเตี้ย พรม ต้นไม้ เก้าอี้พักอ่าน
    rack(-3.35,1.95,0,1.7,1.35,3,wd2,seed=12,d=.4);pile(-3.7,1.95,1.36,4,.3,.24,.045,seed=5);mug(-3.1,1.9,1.37,'#d8d0bc',.045);plant(-2.75,1.95,1.36,.65,4)
    cyl(.25,-1.65,.002,1.15,.012,mat('#6a2a30','fabric',var=.2,scale=8),seg=60);ring(.25,-1.65,.012,1.02,.014,mat('#d8b06a','fabric',var=0),(0,0,0));ring(.25,-1.65,.012,.6,.010,mat('#d8b06a','fabric',var=0),(0,0,0))
    ax,ay=3.45,.4;lt=mat('#6a3a26','gloss',rough=.45,var=.2);k=grp();box(0,0,.16,.72,.7,.26,lt,.07);box(0,.32,.3,.74,.18,.75,lt,.08)
    for s in(-1,1):box(s*.38,-.02,.16,.16,.72,.46,lt,.06)
    endgrp(k,(ax,ay,0),-28);trolley(-3.35,-.65,0,82,9)
    if day:lamp(-3.05,Y-.2,2.7,60,'#ffc49a',(1.0,2.0),'AREA',look=(-1,-1.4,.4));lamp(.5,-5,3.3,85,'#c8d6ff',3,'AREA',look=(0,1,1.4));lamp(cx,Y+.9,2.8,26,'#ffd8a8',(2.4,.8),'AREA',look=(cx,Y+1.2,0))
    else:lamp(-3.05,Y-.2,2.7,26,'#6f90f8',(1.0,2.0),'AREA',look=(-1.4,-1.4,.6));lamp(cx,Y+.9,2.8,38,'#ffcf90',(2.4,.8),'AREA',look=(cx,Y+1.3,.4));lamp(-3.6,-4.2,3.2,24,'#5f7ce0',1.8,'AREA',look=(-1.6,1,1))
LAMPS=[('hang',(.42,-.25,3.1)),('room',(2.3,3.2,1.6)),('win',(-3.05,2.3,2.7)),('stair',(-1.15,.35,2.2)),('banker',(2.8,3.05,1.0))]
if __name__=='__main__':run2('u_spiral',build,(20,0,600,300),LAMPS,thr=6,feather=8)
