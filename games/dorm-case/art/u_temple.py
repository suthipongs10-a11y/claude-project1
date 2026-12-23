# ศาลาวัดเช้าวันส่งอาจารย์ใหญ่: แถวโต๊ะคลุมผ้าขาวสิบสองที่ ดอกไม้ เก้าอี้คลุมผ้า เสาศาลา เมรุไกลหลังแนวไม้ ควันธูป ใบไม้ร่วง
from blib import *
from u_s13lib import *
from u_anat import shroud
CAM=(-.2,-7.2,2.25);LOOK=(.1,3,1.5)
def spire(x,y,z,s,day):# เมรุ: ฐานขาว ชั้นหลังคาซ้อน ยอดทอง (ออกแบบเอง ไม่ใช่วัดจริง)
    wh=mat('#e8e2d2','wall',var=.12,scale=1) if day else mat('#c8c4cc','wall',var=.12,scale=1);rf=mat('#a8502e' if day else '#8a4838','tile',rough=.4,var=.2,scale=3);gd=mat('#d8a838' if day else '#a8803c','metal',rough=.3,var=.15);gr=mat('#3c6a58' if day else '#2a4450','tile',rough=.4,var=.2)
    a0=grp()
    for w,h,zz in((5.4,.5,0),(4.6,.4,.5)):box(0,0,zz,w,w*.8,h,wh,.03)
    box(0,0,.9,2.6,2.2,2.3,wh,.03);box(0,-1.12,.95,.8,.06,1.7,mat('#3a2a28','wood',var=.2),.01)
    for sx in(-1,1):
        for dx in(1.5,2.0):cyl(sx*dx,-1.1,.9,.13,2.2,wh,seg=16);cyl(sx*dx,-1.1,3.05,.17,.1,gd,seg=16)
    def roof(w,h,zz,m,ov=1.0):# จั่วหน้า
        d=w*.62;mesh([(-w/2,-d,zz),(w/2,-d,zz),(0,-d*.9,zz+h),(-w/2,d,zz),(w/2,d,zz),(0,d*.9,zz+h)],[(0,1,2),(4,3,5),(0,2,5,3),(1,4,5,2),(0,3,4,1)],m)
        for s in(-1,1):tube([(s*w*.54,-d*1.02,zz-.06),(s*w*.28,-d,zz+h*.52),(0,-d*.93,zz+h+.03)],.045,gd);tube([(s*w*.54,-d*1.02,zz-.06),(s*w*.6,-d*1.02,zz+.06),(s*w*.58,-d*1.02,zz+.24)],.035,gd)
        tube([(0,-d*.93,zz+h),(-.03,-d*1.0,zz+h+.24),(.04,-d*.96,zz+h+.46)],.03,gd)
    roof(4.9,1.15,3.15,rf);roof(3.7,1.15,3.75,gr);roof(2.6,1.15,4.35,rf)
    zz=5.2
    for i in range(7):w=1.2*(1-i*.125);box(0,0,zz,w,w,.2,wh if i%2 else gd,.02);zz+=.24
    cyl(0,0,zz,.2,2.3,gd,r2=.01,seg=16)
    for i in range(5):ring(0,0,zz+.2+i*.3,.19-i*.03,.025,gd,rot=(0,0,0))
    endgrp(a0,(x,y,z),0,s)
def chair(x,y,rz,m,sash):
    a0=grp()
    box(0,0,0,.46,.46,.47,m,.045);box(0,-.21,.4,.46,.07,.56,m,.04)
    for i in range(5):box(-.18+i*.09,-.243,.02,.018,.012,.42,m,.006)
    box(0,-.215,.62,.475,.085,.1,sash,.015);ball(0,-.265,.67,.05,sash,(1.5,.5,1));cloth(0,-.27,.66,.12,.32,sash,0,.0,1,1)
    endgrp(a0,(x,y,.0),rz)
def spray(x,y,z,s,seed):# แจกันดอกไม้ขาวเหลือง
    r=random.Random(seed);cyl(x,y,z,.05*s,.16*s,mat('#c8a040','metal',rough=.25),r2=.075*s,seg=16);leaves(x,y,z+.27*s,.15*s,.13*s,90,.05*s,('#3a6a40','#4c8048','#2f5638'),seed)
    for i in range(20):a=r.uniform(0,6.28);d=r.uniform(.02,.16)*s;ball(x+math.cos(a)*d,y+math.sin(a)*d*.8,z+.27*s+r.uniform(-.05,.14)*s,.024*s,mat(r.choice(['#f8f6ec','#f8f6ec','#f0c848','#f4e6c8']),'fabric',var=0,emit=.12),(1,1,.7))
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=27.5,sky=('#74aee4','#f2e6cc',1.05),exposure=.0,seed=61)
    else:scene(cam=CAM,look=LOOK,lens=27.5,sky=('#3a4a8c','#e8a088',.95),exposure=.4,seed=61)
    r=random.Random(3)
    wh=mat('#f0ede4','wall',var=.08,scale=2);red=mat('#8e2f2a','gloss',rough=.4,var=.2);gd=mat('#d8a840','metal',rough=.25,var=.12);cl=mat('#f3f3ee','fabric',rough=.88,var=.03,scale=7);sash=mat('#d8c890','fabric',rough=.7,var=.06);wd=mat('#6a4028','wood',rough=.35,var=.3)
    gc=('#4f7f42','#648f4c','#3d6a38') if day else ('#4a6450','#587456','#3a5148')
    # พื้นศาลาเงา ขอบยกพื้น
    tiles(-6.6,6.6,-7.6,4.6,.62,('#b8a890','#c4b49a','#ad9d86'),'#7c7060',rough=.09,seed=6)
    box(0,4.75,-.35,13.6,.4,.42,mat('#c8beac','concrete',var=.2),.03);box(0,5.15,-.35,4,.5,.24,mat('#b8ae9c','concrete',var=.2),.03)
    # เสา คาน ชายคา
    for x in(-5.0,-1.95,1.95,5.0):
        for y in(4.2,-1.4):
            if y<0 and abs(x)<3:continue
            if y<0:x_=x*.93
            else:x_=x
            box(x_,y,0,.36,.36,4.3,wh,.03)
            for z,h,m,k in((0,.5,red,.44),(.5,.06,gd,.47),(3.35,.06,gd,.43),(3.42,.34,red,.4),(3.78,.06,gd,.45),(2.9,.035,gd,.4)):box(x_,y,z,k,k,h,m,.012)
    box(0,4.2,3.84,14,.3,.42,red,.015)
    for z in(3.84,4.2):box(0,4.03,z,14,.05,.05,gd,.006)
    for i in range(34):# ลายกระจังทองห้อยใต้คาน
        x=-6.4+i*.388;mesh([(x-.15,4.02,3.84),(x+.15,4.02,3.84),(x+.07,4.02,3.7),(x,4.02,3.56),(x-.07,4.02,3.7)],[(0,1,2,3,4)],gd)
    for x in(-5.0,-1.95,1.95,5.0):
        for s in(-1,1):mesh([(x+s*.18,4.18,3.84),(x+s*.95,4.18,3.84),(x+s*.6,4.18,3.7),(x+s*.36,4.18,3.46),(x+s*.18,4.18,3.05)],[(0,1,2,3,4)],gd)
    box(0,.5,4.3,14,12,.12,mat('#7a4a32','wood',var=.25),0)
    for i in range(9):box(-6+i*1.5,.5,4.16,.12,11,.14,red,.01)
    # ผ้าขาวจับจีบระหว่างเสา ไหวลม
    for k,(x0,x1) in enumerate(((-5,-1.95),(-1.95,1.95),(1.95,5))):
        n=30;vs=[];
        for j in range(6):
            for i in range(n+1):
                u=i/n;s=math.sin(math.pi*u);vs.append((x0+.15+(x1-x0-.3)*u,3.98-.05*math.sin(j*1.3+u*18)-.07*(j/5)*math.sin(a2+u*4+k),3.52-j*.055-s*(.32+.05*j)+.018*(j/5)*math.sin(a2*1+u*7+k)))
        mesh(vs,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(5) for i in range(n)],cl,True)
    for k,x in enumerate((-4.72,-2.23,-1.67,1.67,2.23,4.72)):cloth(x,3.97,3.5,.3,2.35,cl,ph+k*.17,.06,2,k)
    # สิบสองที่: สองแถว แถวละหก
    k=0
    for y,zs in((2.75,1.0),(1.35,1.0)):
        for i in range(6):
            x=(-4.05+i*1.62) if y>2 else (-4.05+i*1.62)
            for dx in(-.3,.3):
                for dy in(-.38,.38):tube([(x+dx,y+dy,.6),(x+dx,y+dy,0)],.02,wd)
            box(x,y,.58,.72,.98,.05,wd,.01);shroud(x,y,.63,cl,k*3+1,.38,.5,.42)
            spray(x,y-.72,.0+.62,.62,k+5);cyl(x,y-.72,0,.024,.6,gd,seg=10);cyl(x,y-.72,0,.12,.03,gd,seg=20);cyl(x,y-.72,.6,.1,.02,gd,seg=20);k+=1
    # แถวเก้าอี้คลุมผ้าหันเข้าหาพิธี เว้นทางเดินกลาง
    for j,y in enumerate((-.55,-1.65,-2.85)):
        for i in range(4+(j<2)):
            for s in(-1,1):
                x=s*(1.02+i*.66+j*.0)
                if abs(x)>4.0 and y>-1.9 and y<-1.0:continue
                chair(x+r.uniform(-.02,.02),y+r.uniform(-.03,.03),r.uniform(-3,3),cl,sash)
    # พรมทางเดิน
    box(0,-1.6,.002,1.15,8.8,.012,mat('#8a2f2c','fabric',var=.2,scale=8),0)
    for s in(-1,1):box(s*.52,-1.6,.013,.05,8.8,.004,gd,0)
    # โต๊ะธูปเทียนกลางแถวหน้า กระถางธูปสามขา ควัน
    box(0,.28,0,.95,.5,.56,mat('#9a3a2c','gloss',rough=.3,var=.15),.02);box(0,.28,.56,1.05,.6,.05,gd,.012)
    for i in range(3):box(-.3+i*.3,.02,.12,.22,.012,.3,gd,.03)
    cyl(0,.28,.61,.1,.15,gd,r2=.15,seg=28,bev=.012);cyl(0,.28,.75,.135,.012,mat('#cfc6b4','concrete',var=.2),seg=24)
    for i in range(7):a=i*.9;x,y=math.cos(a)*.07,.28+math.sin(a)*.07;tube([(x,y,.75),(x*1.5,y,1.05)],.0045,mat('#b8582c','wood',var=0));ball(x*1.5,y,1.055,.009,mat('#ff7a30','emit',emit=5))
    for s in(-1,1):
        spray(s*.38,.28,.61,.8,40+s);fl=1+.1*math.sin(a2*2+s);cyl(s*.21,.2,.61,.02,.2,mat('#f0d060','gloss',emit=.1),seg=12);ball(s*.21,.2,.835,.016,mat('#ffc860','emit',emit=9),(1,1,2.0*fl))
        if not day:lamp(s*.21,.1,.88,2.6*fl,'#ffb050',.04)
    for i in range(7):# ควันธูปเป็นสาย
        q=(ph+i/7)%1;mist_card(.02+.13*math.sin(q*6+a2*0+i*.3)*q,.25,1.1+q*1.7,.1+.45*q,.55,'#e8ecf4' if day else '#c8b8c8',.34*(1-q)*min(1,q*6),.8 if day else .5,i,2.2)
    # สนาม ทางเดิน แนวไม้ เมรุไกล
    box(0,28,-.42,90,46,.08,mat('#6f8f4c' if day else '#2e3f3c','fabric',var=.35,scale=.7),0);box(0,16,-.35,2.6,22,.03,mat('#b8ab92' if day else '#5c5868','concrete',var=.25),0)
    grass(1500,(-13,13),(5.6,16),lambda x,y:-.34,gc,h=(.08,.24),seed=2,keep=lambda x,y:abs(x)>1.4,blades=7)
    spire(0,31,-.4,1.25,day)
    P=[pine(6,1.4,i,gc,n=700) for i in range(0)];L_=[bush(1.9,1.7,1700,.16,20+i,gc,9,trunk=2.4) for i in range(3)];B=[bush(1.0,.7,700,.1,i,gc) for i in range(2)]
    for i in range(46):
        x=r.uniform(-30,30);y=r.uniform(24,42)
        if abs(x)<5.5 and y<37:continue
        inst(L_[i%3],x,y,-.5,r.uniform(1.0,1.6),r.uniform(0,6))
    for x,y,s in((-9.5,13,1.35),(9.2,14,1.4),(-13,18,1.5),(13.5,18,1.4),(-6.6,20,1.1),(6.8,21,1.1)):inst(L_[int(abs(x))%3],x,y,-.4,s,x)
    for i in range(16):s=-1 if i%2 else 1;inst(B[i%2],s*1.9,7.2+i*1.1,-.3,.45,i)
    # ใบไม้ร่วงข้ามศาลา
    lc=[mat(c,'fabric',var=0,emit=.05) for c in('#c8a040','#a8b048','#c87838')]
    for i in range(26):
        q=(ph+r.random())%1;x=r.uniform(-6,6)+.5*math.sin(a2+i)*.6;y=r.uniform(4.9,10);z=4.2-4.4*q;t=a2+i*1.7;d=.075;u=Vector((math.cos(t),.3,math.sin(t)))*d;v=Vector((-math.sin(t),.5,math.cos(t)))*d*.5;p=Vector((x,y,z));mesh([p-u,p-v,p+u,p+v],[(0,1,2,3)],lc[i%3])
    for i in range(30):x,y=r.uniform(-6,6),r.uniform(-4,4.4);a=r.uniform(0,6);d=.05;mesh([(x-math.cos(a)*d,y-math.sin(a)*d,.012),(x+math.sin(a)*d*.5,y-math.cos(a)*d*.5,.016),(x+math.cos(a)*d,y+math.sin(a)*d,.012),(x-math.sin(a)*d*.5,y+math.cos(a)*d*.5,.016)],[(0,1,2,3)],lc[i%3])
    # โคมแขวนใต้คาน
    for x in(-3.5,3.5):
        sw=.05*math.sin(a2+x);bx=x+sw;tube([(x,2.2,4.2),(bx,2.2,3.55)],.008,gd);cyl(bx,2.2,3.2,.17,.32,mat('#ffe2b0','emit',emit=.5 if day else 2.4),r2=.17,seg=8)
        for z in(3.17,3.5):cyl(bx,2.2,z,.21,.045,gd,seg=8)
        cloth(bx,2.2,3.17,.1,.3,red,ph,.03,1,2)
        if not day:lamp(bx,2.0,3.05,38,'#ffb865',.15)
    if day:
        lamp(-9,18,12,4.6,'#ffe6bc',0,'SUN',look=(0,3,0));lamp(0,-6.5,3.8,170,'#fff4e2',5,'AREA',look=(0,1,.8));lamp(0,6.5,3.2,120,'#fff0d8',(9,2),'AREA',look=(0,1.5,.8))
    else:
        lamp(9,30,5,2.0,'#ff9a68',0,'SUN',look=(0,3,1));lamp(-12,8,9,1.1,'#a8b4f0',0,'SUN',look=(0,24,0));lamp(0,-6.5,3.6,70,'#a8a8d8',5,'AREA',look=(0,1,.8));lamp(0,6.8,3.4,95,'#ffb088',(9,2),'AREA',look=(0,1.5,.8));lamp(0,.8,3.9,45,'#ffcf98',(6,.6),'AREA',look=(0,1.6,.5))
LAMPS=[('incense',(0,.28,1.05)),('lanL',(-3.5,2.2,3.36)),('lanR',(3.5,2.2,3.36)),('spire',(0,31,9)),('candle',(-.21,.2,.84))]
if __name__=='__main__':run2('u_temple',build,(40,20,560,300),LAMPS,thr=7,feather=10)
