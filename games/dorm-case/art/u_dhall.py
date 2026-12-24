# ศาลากลางบ้าน: วันนี้ (น้ำขังพื้น โต๊ะจ่ายเงินไม้บวม) และคืนปิดประตูน้ำ ปี 2548 (คนต่อแถว ชายแก่ถือปากกา ผู้หญิงกอดปึกกระดาษ) มุมเดียวกัน
from u_s24lib import *
CAM=(.0,-5.0,1.62);LOOK=(.05,1.6,1.12)
def hall(ph,now):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#0b1434','#3c4478',1.0) if now else ('#0a1230','#3a3a68',1.0),exposure=1.6 if now else 1.35,seed=461+now);r=random.Random(17)
    c=('#5e5042','#524638','#6a5a4a') if now else ('#8a6442','#7a5638','#96704c');W=[mat(q,'wood',rough=.8 if now else .5,var=.45 if now else .28,scale=5) for q in c];mud=mat('#5e4e3a','concrete',var=.5,scale=3,rough=.85);al=mat('#48562e','fabric',var=.5,scale=8)
    # พื้นปูนขัด เสาแปดต้น ราวรอบ หลังคาจั่วเห็นโครง
    box(0,1.5,-.12,9,9.6,.12,mat('#6a6258' if now else '#8a7c6a','concrete',rough=.35 if now else .5,var=.35,scale=2),0)
    if now:nwater(2,.13,ph,60,60,'#12325a')
    else:terrain(-22,22,-8,40,.5,lambda x,y:-.14+.06*fbm(x,y,.5,3)+max(0,y-18)*.12,mudm('#6a5644',.5,2.2,.25))
    P=[(q*3.1,y) for q in(-1,1) for y in(-1.4,1.1,3.6)]
    for x,y in P:
        box(x,y,0,.20,.20,3.0,W[1],.02)
        if now:box(x,y,0,.225,.225,.75+.1*math.sin(x+y),mud,.04);[box(x+r.uniform(-.09,.09),y-.115,.5+.2*i,.03,.012,.35,al,.004) for i in range(3)]
        [tube([(x,y,2.35),(x-math.copysign(.55,x),y,2.92)],.040,W[2])]
    for y in(-1.4,1.1,3.6):box(0,y,2.95,6.7,.14,.16,W[1],.01);[tube([(q*3.5,y,2.98),(0,y,4.3)],.055,W[2]) for q in(-1,1)];box(0,y,2.95,.12,.12,1.3,W[2],.01)
    for q in(-1,1):box(q*3.1,1.1,2.95,.14,5.4,.14,W[1],.01)
    for i in range(20):
        for q in(-1,1):
            if now and r.random()<.22:continue
            y0=-2.6+i*.36;mesh([(q*3.9,y0,2.84),(q*3.9,y0+.35,2.84),(0,y0+.35,4.42),(0,y0,4.42)],[(0,1,2,3)],W[(i+q)%3])
    # ราวกันตกด้านหลังและข้าง
    for zz in(.42,.86):
        box(0,3.6,zz,6.2,.05,.07,W[2],.006)
        for q in(-1,1):box(q*3.1,1.1,zz,.05,5.0,.07,W[2],.006)
    for i in range(24):(not now or r.random()>.25) and box(-3.0+i*.26,3.6,.42,.035,.035,.46,W[0],.004)
    # กระดานประกาศ
    k=grp();[box(q*.62,0,0,.07,.07,1.95,W[1],.01) for q in(-1,1)];box(0,-.02,.95,1.3,.04,.90,mat('#3a4a3c' if not now else '#4a4a3c','fabric',var=.4),.004)
    for i in range(1 if now else 5):paper(-.40+(i%3)*.36,-.048,1.18+.30*(i//3) if not now else 1.35,.24,.30,'#f0e8d4' if not now else '#a89c80',5,r.uniform(-4,4),seed=i,pin='#c8503a')
    e=endgrp(k,(-2.15,3.1,0),10);
    if now:e.rotation_euler[1]=math.radians(7)
    # โต๊ะยาวตัวเดียวกัน
    T=.74;tz=(-2 if now else 0);k=grp();[box(0,-.30+i*.15,T,2.5,.142,.05,W[(i+1)%3],.008,rot=(0,(r.uniform(-.8,.8) if now else 0),0)) for i in range(5)];[box(a*1.12,b*.27,0,.085,.085,T,W[1],.01) for a in(-1,1) for b in(-1,1)];box(0,-.33,T-.12,2.3,.03,.12,W[2],.006);endgrp(k,(.15,1.05,0),0)
    if now:
        # รอยเลขบนโต๊ะไม่อ่านออก เป็นแค่รอยขีด ม้านั่งล้ม แจกันแตก
        [box(-.75+i*.17+r.uniform(-.02,.02),1.0+r.uniform(-.18,.18),.793,r.uniform(.05,.10),.006,.001,mat('#2c241c','wall',var=0),0,rot=(0,0,r.uniform(-12,12))) for i in range(11)]
        k=grp();box(0,0,.38,1.8,.28,.05,W[0],.01);[box(q*.75,0,0,.06,.24,.38,W[1],.01) for q in(-1,1)];e=endgrp(k,(-1.35,-.7,.12),24);e.rotation_euler[0]=math.radians(70);k=grp();box(0,0,.38,1.8,.28,.05,W[0],.01);[box(q*.75,0,0,.06,.24,.38,W[1],.01) for q in(-1,1)];endgrp(k,(1.7,-.2,0),-14)
        fm=mat('#4a6aa0','emit',emit=.10);[tube([(x+R*(1+.08*math.sin(a2+i))*math.cos(q*math.tau/36),y+R*.6*math.sin(q*math.tau/36),.155) for q in range(37)],.0035,fm) for i,(x,y,R) in enumerate(((1.27,.78,.16),(-.97,.78,.16),(3.1,-1.4,.24),(-3.1,1.1,.26),(.3,-1.7,.3),(.3,-1.7,.5)))]
        [box(x+.03*math.sin(a2+i),y,.13,.5,.11,.03,W[i%3],.006,rot=(0,0,q)) for i,(x,y,q) in enumerate(((.3,-1.7,20),(-2.2,-2.0,-30),(2.4,-2.1,50),(-.6,2.4,10)))];[ball(x,y+.02*math.sin(a2+x),.15,.03,mat('#5a7a3a','fabric'),(1.6,1,.3)) for x,y in((-.9,-1.4),(-.75,-1.3),(1.1,-2.0),(1.9,-1.2))]
        for i,(x,y,rz,z) in enumerate(((-8.5,11,60,-1.0),(8.2,10,-56,-1.0),(-1.6,17,6,-1.1),(4.6,20,-12,-1.2))):sunk(x,y,rz,i*7+1,z)
        hills(False);stars(120,110,12,56,90,19);ball(7,95,26,2.0,mat('#eef3ff','emit',emit=5));[mist_card(-6+i*5+.4*math.sin(a2+i),7+i*3,.7,13,1.1,'#8fa4d8',.36,.6,seed=i) for i in range(3)]
        person(1.95,1.85,.0,148,.98,'#7a6a48','#5a4c36','#14100f',face=1,arm=1);sw=.12*math.sin(a2);ball(1.62,1.45,1.22,.03,mat('#fff6e0','emit',emit=20));lamp(1.55,1.30,1.30,120,'#fff0d0',.05,'SPOT',look=(.05+sw,1.0,.78),spot=62);lamp(-.8,-4.2,2.1,430,'#fff0d0',.08,'SPOT',look=(.05,1.0,.8),spot=36);lamp(.1,.6,1.5,16,'#ffd8a0',.2)
        lamp(6,10,10,1.5,'#9ab4f4',0,'SUN',look=(0,2,0));lamp(0,-6,4,70,'#6a80d8',3,'AREA',look=(0,2,1));return
    # ---- ปี 2548 ----
    for i in range(6):bulbs((-3.0,-1.2+i*.96,2.80),(3.0,-1.2+i*.96,2.80),5,ph,i,0,'#ffc060',.18,4) if i in(0,3,5) else None
    tr=[mat(q,'fabric',emit=.1) for q in('#d8504a','#f0e4c4','#4a6ab0')];[mesh([(-3.0+i*.30,3.52,2.72),(-2.76+i*.30,3.52,2.72),(-2.88+i*.30,3.52+.01*math.sin(a2+i),2.52)],[(0,1,2)],tr[i%3]) for i in range(20)]
    # กระดาษว่างเป็นปึก ปากกา ตลับหมึก แก้วน้ำ
    pp=mat('#fbf6e8','fabric',var=.03);[box(.0+r.uniform(-.006,.006),.98+r.uniform(-.006,.006),.79+.006*i,.30,.40,.005,pp,.001,rot=(0,0,r.uniform(-3,3))) for i in range(7)];[box(.75,1.05,.79+.012*i,.30,.40,.011,pp,.002,rot=(0,0,r.uniform(-2,2))) for i in range(6)];cyl(-.42,.95,.79,.055,.03,mat('#2a3a6a','gloss'),seg=24);mug(1.18,1.18,.79,'#c8d8d0',.045)
    # ชายแก่ก้มเซ็น ผู้หญิงปลายโต๊ะหันหน้าหนี กอดปึกกระดาษ กำไลที่ข้อมือ
    b=.012*math.sin(a2);person(-.10,1.78,b*.4,172,.94,'#d8d0bc','#4a4438','#c8c4ba',face=1,arm=1)
    person(1.62,1.50,0,-128+2*math.sin(a2),.93,'#c86a7a','#3a2a4a','#17110f',True,arm=2);ring(1.70,1.05,1.13,.045,.010,mat('#e8b84a','metal',rough=.15),rot=(70,20,0));box(1.86,1.24,1.02,.22,.05,.30,pp,.01,rot=(0,0,52))
    # แถวคน มองหลังคนข้างหน้า
    S=('#4a6a8a','#a8803a','#5a7a5a','#8a5a4a','#6a5a86','#b86a5a','#7a8a5a','#3f5a6a','#8a8478','#a85a3a')
    for i in range(9):
        t=i/8;x=-1.05-1.35*t+.10*(i%2);y=1.55-.62*i if i<4 else -.31+.0*i;
        if i<4:person(-1.15-.42*i,1.70+.10*i,.008*math.sin(a2+i),-80,.92+.03*(i%3),S[i],'#2a2a34' if i%2 else '#4a4238','#17110f' if i%3 else '#8a8680',i%2==1)
        else:person(-2.55+.16*(i%2),1.15-.62*(i-4),.008*math.sin(a2+i),-4+6*(i%2),.92+.03*(i%3),S[i],'#2a2a34' if i%2 else '#4a4238','#17110f' if i%3 else '#8a8680',i%2==1)
    for i,(x,y,rz) in enumerate(((2.45,2.7,150),(2.0,3.1,165),(-.9,3.0,185),(.7,3.05,176))):person(x,y,0,rz,.92,S[(i*3+1)%10],'#2a2a34','#17110f' if i%2 else '#a8a49a',i==1,face=1)
    # แสงมาจากทางคนถือ (ซ้ายมือของกล้อง) สั่นนิด ๆ
    fl=1+.10*math.sin(a2*2)+.05*math.sin(a2*3);lamp(-.55,-3.1,1.55,250*fl,'#ffb868',.10);lamp(.1,1.0,2.6,40,'#ffca88',.4)
    for i,(x,y,rz) in enumerate(((-9,11,60),(9,10.5,-56),(-2,16,6),(5.2,19,-12))):sthouse(x,y,rz,0,1,seed=i*7+1)
    hills(False);stars(120,110,12,56,90,19);lamp(6,10,10,1.0,'#9ab4f4',0,'SUN',look=(0,2,0));lamp(0,-6,4,40,'#6a80d8',3,'AREA',look=(0,2,1))
if __name__=='__main__':run2('u_dhall',lambda ph=0,day=False:hall(ph,1),(0,0,640,384),[('torch',(1.62,1.45,1.22)),('moon',(7,95,26)),('w',(0,-1.6,.13)),('table',(0,1,.8))],thr=6,feather=4)
