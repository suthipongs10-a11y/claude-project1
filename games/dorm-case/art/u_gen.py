# ห้องเครื่องปั่นไฟใต้หอ มองจากทางเดินผ่านประตูเหล็กบานคู่: เครื่องยนต์ดีเซล ตู้ฟิวส์ พัดลมระบายอากาศ สายไฟ หลอดเปลือยแกว่ง บานขวาแง้มมีกลอนอยู่ด้านนอก
from blib import *
from u_s13lib import *
CAM=(-.1,-4.5,1.92);LOOK=(-.3,.2,1.04)
DY=-1.15;HX=.95;LW=1.32;ANG=52
BULB=(-.6,.15,2.95,.78)
FANP=(.05,2.14,2.0)
def gauge(x,y,z,r,a):
    cyl(x,y,z,r*1.18,.03,mat('#b8bec2','metal',rough=.25),rot=(90,0,0),seg=24);cyl(x,y-.018,z,r,.008,mat('#e8e4d4','wall',var=0),rot=(90,0,0),seg=24)
    k=mat('#1a1614','wall',var=0)
    for i in range(7):
        t=-2.1+i*.7;ball(x+math.sin(t)*r*.75,y-.025,z+math.cos(t)*r*.75,r*.07,k)
    tube([(x,y-.028,z),(x+math.sin(a)*r*.7,y-.028,z+math.cos(a)*r*.7)],r*.06,mat('#b83a2e','gloss'))
def vent(ph,day):
    x,y,z=FANP;fr=mat('#59625e','metal',rough=.5,var=.35)
    for dz in(-.42,.36):box(x,y-.12,z+dz,.86,.2,.06,fr,.008)
    for dx in(-.4,.4):box(x+dx,y-.12,z-.42,.06,.2,.84,fr,.008)
    bl=mat('#8a9290','metal',rough=.4,var=.25,scale=6)
    for k in range(4):
        a=ph*math.pi/2+k*math.pi/2+.3;vs=[(x,y-.06,z)]
        for i in range(8):
            t=a+(i/7-.5)*.95;rr=.34*(1-.15*abs(i/7-.5)*2);vs.append((x+math.cos(t)*rr,y-.06-.06*(i/7-.5),z+math.sin(t)*rr))
        mesh(vs,[(0,i,i+1) for i in range(1,8)],bl)
    cyl(x,y-.09,z,.07,.08,fr,rot=(90,0,0),seg=20,bev=.015)
    wm=mat('#3a4240','metal',rough=.4)
    for R in(.13,.25,.37):ring(x,y-.21,z,R,.006,wm)
    for i in range(4):a=i*math.pi/4;tube([(x-math.cos(a)*.38,y-.215,z-math.sin(a)*.38),(x+math.cos(a)*.38,y-.215,z+math.sin(a)*.38)],.005,wm)
    box(x,y+.22,z-.6,1.3,.04,1.2,mat('#dcecf4' if day else '#3a5490','emit',emit=1.6 if day else .9),0)
def genset():
    st=mat('#2c3034','metal',rough=.45,var=.35);grn=mat('#4e7a60','metal',rough=.45,var=.4,scale=4);grn2=mat('#38604c','metal',rough=.5,var=.4,scale=6);al=mat('#aab0b4','metal',rough=.35,var=.3,scale=8);bk=mat('#17181a','gloss',rough=.5,var=.2);yl=mat('#c89c30','gloss',rough=.45,var=.35,scale=5);rust=mat('#6a4632','metal',rough=.65,var=.55,scale=9)
    # แท่นคอนกรีต โครงเหล็ก ถังน้ำมันใต้เครื่อง
    box(0,0,0,2.45,.95,.12,mat('#77736a','concrete',var=.45,scale=3),.02)
    for y in(-.36,.36):box(0,y,.3,2.3,.09,.1,yl,.012)
    for x in(-1.08,1.08):
        for y in(-.36,.36):box(x,y,.12,.1,.1,.19,yl,.008)
    box(.1,0,.12,1.5,.6,.2,st,.05);cyl(.62,-.31,.22,.035,.03,al,rot=(90,0,0),seg=14)
    # เครื่องยนต์
    box(.02,0,.4,.9,.46,.4,grn,.05);box(.02,0,.8,.84,.32,.13,grn2,.035)
    for i in range(4):
        x=-.3+i*.21;box(x,0,.93,.17,.3,.09,grn,.03);cyl(x,0,1.02,.025,.04,al,seg=10)
        tube([(x,-.12,.9),(x,-.3,.93),(x+.05,-.3,1.14),(x+.1,-.14,1.16)],.014,al)
        tube([(x,.14,.82),(x,.3,.86),(x,.3,1.1)],.035,rust)
    tube([(-.4,.3,1.1),(.5,.3,1.1),(.72,.3,1.18),(.72,.5,1.5),(.72,.7,2.25),(.72,1.3,2.55)],.075,mat('#8a8478','fabric',var=.45,scale=14))
    for z in(1.35,1.75,2.15):ring(.72,.3+(z-1.18)*.37,z,.08,.012,al,rot=(20,0,0))
    cyl(.12,-.25,.56,.09,.1,bk,rot=(90,0,0),seg=24,bev=.015);cyl(-.18,-.25,.52,.06,.24,mat('#d8d4c8','gloss',var=.2),seg=18,bev=.012);cyl(.34,-.25,.5,.055,.2,mat('#2a5a8a','gloss',var=.2),seg=18,bev=.012)
    cyl(-.02,-.02,1.0,.13,.22,bk,rot=(0,90,0),seg=24,bev=.04);tube([(-.14,-.02,1.0),(-.5,-.05,1.05),(-.66,-.05,.95)],.05,bk)
    # หม้อน้ำ พัดลมหน้าเครื่อง สายพาน
    box(-.85,0,.4,.3,.66,.82,st,.035)
    for i in range(16):box(-.85,-.335,.47+i*.042,.22,.008,.016,al,0)
    cyl(-.85,.0,1.22,.055,.06,al,seg=16,bev=.01)
    for x,z,R in((-.55,.56,.13),(-.55,.84,.07)):cyl(x,-.27,z,R,.05,al,rot=(90,0,0),seg=28,bev=.008);cyl(x,-.3,z,R*.3,.04,st,rot=(90,0,0),seg=12)
    tube([(-.68,-.29,.56),(-.62,-.29,.86),(-.55,-.29,.915),(-.48,-.29,.86),(-.42,-.29,.56),(-.55,-.29,.425),(-.68,-.29,.56)],.016,bk)
    tube([(-.7,-.12,1.14),(-.5,-.14,1.06),(-.34,-.18,.88)],.042,bk)
    # ไดปั่นไฟ
    cyl(.82,0,.66,.29,.56,yl,rot=(0,90,0),seg=36,bev=.04)
    for q in range(6):cyl(.62+q*.07,0,.66,.305,.014,st,rot=(0,90,0),seg=36)
    cyl(.5,0,.66,.2,.1,st,rot=(0,90,0),seg=24);box(.82,0,.36,.4,.4,.1,st,.015)
    # ตู้ควบคุมบนไดปั่นไฟ หน้าปัดเข็ม
    box(.9,-.08,.98,.52,.32,.4,mat('#b0b4ac','metal',rough=.5,var=.3),.025)
    gauge(.76,-.255,1.25,.065,-1.0);gauge(.93,-.255,1.25,.065,.2);gauge(1.08,-.255,1.27,.045,.9)
    for i,c in enumerate(('#3ad870','#d8a830','#7a2a22')):ball(.74+i*.075,-.25,1.08,.018,mat(c,'emit',emit=2.0 if i==0 else .3))
    cyl(1.05,-.255,1.08,.035,.03,mat('#b83a2e','gloss'),rot=(90,0,0),seg=16,bev=.008)
    # แบตเตอรี่และสายใหญ่
    box(-.55,-.56,.0,.42,.24,.26,bk,.02)
    for x,c in((-.68,'#b8382c'),(-.42,'#1c1d20')):cyl(x,-.56,.26,.022,.05,al,seg=10);tube([(x,-.56,.3),(x+.05,-.5,.46),(x+.25,-.34,.42),(x+.35,-.2,.55)],.018,mat(c,'gloss',rough=.4))
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=31,sky=('#7ab0e0','#e4eee8',1.0),exposure=.15,seed=31)
    else:scene(cam=CAM,look=LOOK,lens=31,sky=('#0a0e1c','#161c34',.3),exposure=.62,seed=31)
    r=random.Random(14)
    wl=mat('#8a887c','concrete',var=.45,scale=1.2);low=mat('#5e6a58','concrete',var=.5,scale=2);out=mat('#8c8474','wall',var=.3,scale=1.5);fl=mat('#615e58','concrete',var=.55,scale=1.6,rough=.55)
    # ห้องด้านใน
    wall(2.2,-4,2.6,0,3.2,wl,holes=[(FANP[0]-.42,FANP[2]-.42,FANP[0]+.42,FANP[2]+.42)]);box(0,2.19,0,8,.02,.7,low,0)
    box(-3.35,.5,0,.2,3.4,3.2,wl,0);box(2.3,.5,0,.2,3.4,3.2,wl,0)
    box(0,.3,-.1,9,7.6,.1,fl,0);box(0,.6,3.0,7,3.4,.2,mat('#6a6860','concrete',var=.4),0)
    for x in(-2.2,1.1):box(x,.6,2.82,.22,3.3,.2,wl,0)
    for i in range(45):
        x=r.uniform(-3.2,2.2);z=r.uniform(.9,2.9);h=r.uniform(.15,.8)
        mesh([(x-.03,2.185-i*.0001,z),(x+.03,2.185-i*.0001,z),(x+r.uniform(-.02,.02),2.185-i*.0001,z-h)],[(0,1,2)],mat(r.choice(['#6a6656','#787060','#5c5c50']),'concrete',var=.3,scale=5))
    # คราบน้ำมันและแอ่งเงาบนพื้น
    oil=mat('#14120e','gloss',rough=.08,var=0)
    for x,y,rr,q in((-.3,-.45,.24,1),(-1.5,-.35,.17,2),(.05,-.7,.09,3),(-.95,-.8,.06,4)):
        mesh([(x,y,.005)]+[(x+math.cos(i*math.tau/28)*rr*(1+.5*fbm(math.cos(i*math.tau/28),math.sin(i*math.tau/28),1.6,q))*1.3,y+math.sin(i*math.tau/28)*rr*(1+.5*fbm(math.cos(i*math.tau/28),math.sin(i*math.tau/28),1.6,q+5))*.7,.005) for i in range(28)],[(0,i+1,(i+1)%28+1) for i in range(28)],oil)
    for i in range(140):box(r.uniform(-2.6,1.6),r.uniform(-.9,1.9),0,r.uniform(.01,.045),r.uniform(.008,.03),.006,mat(r.choice(['#8a857a','#35322c','#a89880']),'concrete',var=0),0)
    a0=grp();genset();endgrp(a0,(-1.02,.72,0),7,.98)
    vent(ph,day)
    # ตู้ฟิวส์ ฝาเปิด
    fx=-2.55;gm=mat('#8a9094','metal',rough=.5,var=.35)
    box(fx,2.13,1.15,.7,.14,.92,gm,.015);box(fx,2.052,1.2,.6,.02,.82,mat('#2a2e30','metal'),0);box(fx-.42,1.9,1.15,.04,.5,.92,gm,.012,rot=(0,0,-22))
    for i in range(4):
        for j in range(3):
            x=fx-.18+j*.18;z=1.3+i*.18;box(x,2.03,z,.12,.04,.12,mat('#e0d8c4','gloss',var=.25),.012);box(x,2.0,z+(.055 if (i+j)%4 else .02),.03,.04,.04,mat('#22242a','gloss'),.006)
    for k,c in enumerate(('#b8382c','#1c1d20','#2a4a8a','#c8a830','#1c1d20')):
        x=fx-.24+k*.12;tube([(x,2.12,2.07),(x-.02,2.14,2.35+k*.04),(x+.1+k*.05,2.15,2.62)],.014,mat(c,'gloss',rough=.4))
    box(-1.65,2.17,1.55,.24,.1,.34,gm,.012);tube([(-1.65,2.1,1.72),(-1.55,2.02,1.9)],.016,mat('#b83a2e','gloss'))
    # รางเดินสายและสายห้อย
    box(-.9,2.14,2.62,3.6,.1,.07,gm,.008)
    for k in range(5):tube(sag((-2.5+k*.1,2.08,2.66),(-.6+k*.22,2.08-k*.01,2.66),.12+k*.05,18),.014,mat(['#1c1d20','#2a2c30','#4a3028','#1c1d20','#383a40'][k],'gloss',rough=.45))
    for k,c in enumerate(('#17181a','#6a2a22')):tube([(-1.62+k*.06,2.1,1.55),(-1.5+k*.05,2.0,.6),(-1.0+k*.1,1.5,.05),(-.35+k*.1,1.05,.3),(-.15,.85,.9)],.028,mat(c,'gloss',rough=.45))
    pm=mat('#7a4a2e','metal',rough=.55,var=.45,scale=6)
    tube([(.65,2.14,0),(.65,2.14,2.9),(.65,.4,2.9)],.05,pm);tube([(.82,2.14,0),(.82,2.14,2.75),(2.2,2.14,2.75)],.038,mat('#47655a','metal',rough=.5,var=.4))
    # ถังน้ำมัน แกลลอน กรวย ถังดับเพลิงด้านใน
    cyl(-2.9,1.3,0,.29,.86,mat('#355a78','metal',rough=.45,var=.45,scale=5),seg=32,bev=.02)
    for z in(.28,.58,.85):ring(-2.9,1.3,z,.293,.015,mat('#2a4660','metal'),rot=(0,0,0))
    for i,(x,y,c) in enumerate(((-2.35,.2,'#b8382c'),(-2.62,-.25,'#c89c30'))):
        box(x,y,0,.24,.18,.36,mat(c,'gloss',rough=.4,var=.25),.05,rot=(0,0,14*i-6));cyl(x-.05,y,.36,.03,.06,mat('#22242a','gloss'),seg=10);ring(x+.04,y,.385,.05,.016,mat(c,'gloss'))
    cyl(.3,1.9,.0,.11,.45,mat('#b8342a','gloss',rough=.3),seg=20,bev=.04);cyl(.3,1.9,.45,.03,.08,mat('#22242a','metal'),seg=10);tube([(.3,1.9,.5),(.42,1.85,.42),(.4,1.82,.2)],.013,mat('#17181a','gloss'))
    # หลอดไฟเปลือยแกว่ง
    sw=.11*math.sin(a2)
    if day:
        hanging(BULB[0],BULB[1],BULB[2],BULB[3],14,'#e8d0a0',sw,None,.05,8)
        lamp(FANP[0],2.0,FANP[2],45,'#f0f4ff',(.8,.8),'AREA',look=(-1,-1,.3))
        lamp(.4,-3.6,2.6,70,'#eef2ff',2.5,'AREA',look=(-.5,.5,.6));lamp(-1.2,-.9,2.75,38,'#fff2dc',1.0,'AREA',look=(-1,.8,.3))
    else:
        hanging(BULB[0],BULB[1],BULB[2],BULB[3],62,'#ffae50',sw,None,.06,30)
        lamp(FANP[0],2.05,FANP[2],14,'#6f90e8',(.8,.8),'AREA',look=(-.6,-.5,.3))
        lamp(.6,-3.4,2.6,16,'#6f86c8',2.0,'AREA',look=(0,-.8,.8));lamp(-3.0,-.6,2.2,9,'#7890d0',1.0,'AREA',look=(-1,1,.8));lamp(-.3,-.95,2.1,16,'#ffc890',1.2,'AREA',look=(-1.3,.8,.5))
        lamp(-.9,-2.7,2.7,24,'#a8c0f0',.7,'AREA',look=(.55,-1.7,1.0));lamp(2.0,-1.7,2.75,9,'#ffd8a0',.15);lamp(-2.3,-2.2,2.4,7,'#7890d0',1.0,'AREA',look=(-2.3,-1.2,1))
    # ผนังทางเดินด้านหน้า กรอบประตู
    x0,x1=HX-2.55,HX
    wall(DY,-4.5,4.0,0,3.6,out,holes=[(x0,0,x1,2.3)],t=.18)
    box((-4.5+x0)/2,DY-.012,0,x0+4.5,.02,.85,low,0);box((x1+4)/2,DY-.012,0,4-x1,.02,.85,low,0)
    fm=mat('#4a4f4c','metal',rough=.45,var=.35)
    for x in(x0-.035,x1+.035):box(x,DY+.04,0,.08,.24,2.34,fm,.01)
    box((x0+x1)/2,DY+.04,2.3,x1-x0+.15,.24,.08,fm,.01);box((x0+x1)/2,DY+.04,0,x1-x0,.26,.03,fm,.006)
    door=mat('#5c6e66','metal',rough=.48,var=.4,scale=3);dk=mat('#3a423e','metal',rough=.5,var=.3);bright=mat('#c4c8c8','metal',rough=.25,var=.2,scale=10)
    def leaf(outer_latch):
        box(-LW/2,0,.03,LW,.06,2.24,door,.012)
        for z,h in((.16,.62),(1.38,.74)):box(-LW/2,-.034,z,LW-.24,.012,h,door,.008);box(-LW/2,-.042,z+.05,LW-.34,.006,h-.1,dk,0)
        for z in(.25,1.15,2.0):cyl(-.015,-.045,z,.025,.14,dk,seg=12)
        for i in range(60):ball(-LW+.04+r.random()*(LW-.08),-.031,r.uniform(.06,.5),r.uniform(.006,.022),mat('#7a4a30','metal',rough=.7,var=.3),(1,.2,1))
    # บานขวาแง้มออกมาหาทางเดิน กลอนเหล็กอยู่ด้านนอก
    a0=grp();leaf(True)
    lx=-LW+.22;box(lx,-.05,1.04,.34,.022,.14,dk,.006)
    cyl(lx-.04,-.085,1.11,.022,.42,bright,rot=(0,90,0),seg=16,bev=.006)
    for dx in(-.14,.05):box(lx+dx,-.08,1.075,.05,.06,.07,fm,.012)
    tube([(lx-.02,-.085,1.11),(lx-.02,-.1,1.05),(lx-.02,-.1,.99)],.016,bright);ball(lx-.02,-.1,.98,.028,bright)
    for dx in(-.15,.14):
        for z in(1.055,1.165):ball(lx+dx,-.064,z,.01,bright)
    ring(lx+.2,-.08,1.34,.035,.008,bright,rot=(90,0,0));box(lx+.2,-.047,1.29,.09,.02,.1,dk,.006)
    box(-LW+.14,-.06,.78,.035,.06,.18,bright,.012)
    endgrp(a0,(HX,DY-.05,0),ANG)
    # บานซ้ายเปิดพับออกไปจนสุด
    a0=grp();box(LW/2,0,.03,LW,.06,2.24,door,.012);box(LW/2,-.034,.16,LW-.24,.012,.62,door,.008);box(LW/2,-.034,1.38,LW-.24,.012,.74,door,.008);box(.2,-.06,1.1,.14,.02,.06,dk,.006);ring(.26,-.07,1.13,.035,.008,bright,rot=(90,0,0))
    endgrp(a0,(x0,DY-.05,0),-152)
    # ของในทางเดิน: ท่อ ถังดับเพลิง โคมผนัง
    for z in(2.62,2.76):tube([(-4.5,DY-.07,z),(4,DY-.07,z)],.035,pm if z<2.7 else fm)
    tube([(1.62,DY-.05,2.62),(1.62,DY-.05,1.55),(1.5,DY-.05,1.42)],.018,mat('#22262b','metal'))
    box(1.45,DY-.06,1.2,.22,.1,.28,gm,.015)
    for i,c in enumerate(('#3ad870','#b83a2e')):ball(1.41+i*.08,DY-.12,1.4,.017,mat(c,'emit',emit=2.2 if i==0 else .4))
    cyl(1.5,DY-.18,0,.11,.46,mat('#b8342a','gloss',rough=.3),seg=20,bev=.04);cyl(1.5,DY-.18,.46,.03,.08,mat('#22242a','metal'),seg=10);tube([(1.5,DY-.18,.52),(1.63,DY-.24,.45),(1.62,DY-.26,.2)],.013,mat('#17181a','gloss'))
    cyl(1.45,DY-.09,2.05,.09,.05,fm,rot=(90,0,0),seg=24);ball(1.45,DY-.13,2.05,.06,mat('#ffd9a0','emit',emit=.3 if day else 7),(1,.8,1.15))
    for dz in(-.045,.045):ring(1.45,DY-.15,2.05+dz,.066,.006,fm,rot=(0,0,0))
    tube([(1.385,DY-.12,2.05),(1.45,DY-.2,2.13),(1.515,DY-.12,2.05),(1.45,DY-.2,1.97),(1.385,DY-.12,2.05)],.006,fm)
    for i in range(10):box(-4+i*.62,-2.3,.002,.008,2.2,.002,mat('#3a3834','concrete',var=0),0)
LAMPS=[('bulb',(BULB[0],BULB[1],BULB[2]-BULB[3])),('vent',FANP),('panel',(.02,.55,1.1)),('latch',(.4,-1.9,1.1)),('gauge',(-.1,.5,1.25))]
B=(40,0,420,300)
if __name__=='__main__':run2('u_gen',build,B,LAMPS,thr=7,feather=10)
