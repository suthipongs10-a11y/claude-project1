# ปากอุโมงค์หินใต้เขากลางคืน: หัวรถจักรโผล่จากความมืด ไฟหน้าส่องราง ไอหมอกไหลออกจากปากอุโมงค์ เถาวัลย์แกว่ง ค้างคาว หิ่งห้อย หยดน้ำ
from u_s30lib import *
CAM=(-2.9,-7.4,1.95);LOOK=(.35,5.0,2.05)
R=2.15;ZC=2.25
def inside(x,z,p=0):return abs(x)<R+p and (z<ZC or x*x+(z-ZC)**2<(R+p)**2)
def bat(x,y,z,f,s=1.0,rz=0):
    m=mat('#0a0a12','fabric',var=0);k=grp();a=.9*math.sin(f);w=[(0,0,0),(.16,.05,.10*a),(.34,.0,.20*a),(.27,-.08,.12*a),(.16,-.05,.08*a),(.06,-.09,0)]
    for q in(-1,1):mesh([(q*p[0],p[1],p[2]) for p in w],[tuple(range(6))],m)
    ball(0,0,0,.035,m,(1,1.7,1));return endgrp(k,(x,y,z),rz,s)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#070d20','#24305c',.8),exposure=1.35,seed=961);r=random.Random(8);W=5.0
    st=[mat(c,'concrete',rough=.85,var=.45,scale=4) for c in('#6a6a66','#5e605e','#767068','#565c58')];mo=mat('#3a5a3a','fabric',rough=.9,var=.4,scale=6);bk=mat('#5a4238','concrete',rough=.9,var=.5,scale=3)
    # กำแพงหินรอบปากอุโมงค์ เรียงก้อนสลับแนว เว้นช่องโค้ง
    z=-.6;j=0
    while z<5.7:
        h=r.uniform(.34,.44);x=-W-(j%2)*.35
        while x<W+.2:
            w=r.uniform(.55,.95);cx=x+w/2
            if not inside(cx,z+h/2,.12):box(cx,5.2+r.uniform(-.035,.035),z,w-.025,.7,h-.022,r.choice(st),.03)
            x+=w
        z+=h;j+=1
    n=19
    for i in range(n):# วงหินโค้ง
        a=math.pi*(i+.5)/n;k=grp();box(0,0,R-.02,.36+.0*i,.86,.52 if i!=n//2 else .66,st[(i*3)%4],.03);e=endgrp(k,(0,5.02,ZC));e.rotation_euler[1]=math.pi/2-a
    [box(q*(R+.24),5.02,-.6+i*.46,.50,.86,.44,st[(i+q)%4],.03) for q in(-1,1) for i in range(6)];box(0,5.0,5.68,2*W+.4,1.0,.26,st[2],.04)
    # ในอุโมงค์: ผนังอิฐโค้งลึกเข้าไป
    m=16;V=[]
    P=[(-R,-.7)]+[(-R*math.cos(math.pi*i/m),ZC+R*math.sin(math.pi*i/m)) for i in range(m+1)]+[(R,-.7)]
    for x,zz in P:V+=[(x,5.3,zz),(x,44,zz)]
    mesh(V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(P)-1)],bk,True);[tube([(R*.985*math.cos(math.pi*i/14),y,ZC+R*.985*math.sin(math.pi*i/14)) for i in range(15)],.05,st[1]) for y in(6.4,8.2,10.4,13)]
    # เนินเขา ลาดขึ้นเหนือกำแพง ต้นไม้ เฟิร์น เถาวัลย์
    hl=mat('#1c2c26','fabric',rough=.95,var=.45,scale=1.2);terrain(-22,22,5.6,34,1.1,lambda x,y:5.7+(y-5.6)*.52+.7*fbm(x,y,.25,3)-.012*x*x,hl)
    for q in(-1,1):terrain(*((q*5.0,q*22) if q>0 else (q*22,q*5.0)),2.2,8,.7,lambda x,y:-.6+max(0,(abs(x)-4.2))*.62+max(0,y-3.0)*1.15+.5*fbm(x,y,.4,5),hl)
    C=('#1c3a2a','#28492f','#142a20');T=[bush(1.1+.25*i,1.0+.2*i,760,.15,i+3,C,6,.5) for i in range(3)];S=bush(.55,.45,420,.10,9,('#2c5236','#386442','#1e3c28'),5,.05)
    for i in range(26):x=r.uniform(-9,9);y=r.uniform(6.3,13);inst(T[i%3],x,y,5.5+(y-5.6)*.52-.012*x*x,r.uniform(.8,1.7),i*50)
    [inst(S,x,5.35,5.78,r.uniform(.8,1.5),i*70) for i,x in enumerate((-4.4,-3.5,-2.3,-1.2,.2,1.3,2.5,3.6,4.6))];[inst(S,x,y,z_,s_,i*80) for i,(x,y,z_,s_) in enumerate(((-4.6,3.9,-.5,1.7),(-3.5,4.45,-.6,1.1),(3.6,4.4,-.6,1.2),(4.7,3.7,-.4,1.9),(5.6,2.4,.2,2.0),(-5.6,2.4,.1,2.1),(-3.0,3.2,-.6,.8)))]
    lf=mat('#2f5a38','fabric',var=.35)
    for i,x in enumerate((-3.9,-2.75,-1.55,-.5,.85,1.9,2.8,4.1)):
        L=(1.1,2.0,.75,.55,.6,.95,2.2,1.3)[i];sw=.07*math.sin(a2+i*.9);pt=[(x+sw*(t/8)**2*L+.05*math.sin(t*1.7+i),4.60-.02*t,5.75-L*t/8) for t in range(9)];tube(pt,.012,lf);[box(p[0]+.05*(-1)**t,p[1]-.03,p[2],.10,.012,.09,lf,.0,rot=(20,35*(-1)**t,0)) for t,p in enumerate(pt) if t]
    # ราง หิน ทางออกมาหากล้อง
    ballast(-2.3,2.3,-7,5.2,-.62,3,620);track(0,-8,30,-.55,mat('#c8d0d8','metal',rough=.14,var=.12),None,.60,0)
    grass(1500,(-6,-1.9),(-6,4.6),lambda x,y:-.62,('#1c3428','#26422f','#142a20'),h=(.10,.34),phase=ph,amp=.05);grass(1100,(1.9,6),(-5,4.6),lambda x,y:-.62,('#1c3428','#26422f','#142a20'),h=(.10,.34),seed=4,phase=ph,amp=.05)
    # หัวรถจักรโผล่ครึ่งตัว
    b=.012*math.sin(a2*2);k=grp();gn=mat('#3c6a58','gloss',rough=.32,var=.2,scale=2);crm=mat('#e0d2a6','gloss',rough=.35,var=.12);dk=mat('#14171a','metal',rough=.5,var=.2);ch=mat('#c0c6c8','metal',rough=.2,var=.15)
    box(0,3.0,.42,2.5,6,1.45,gn,.10);box(0,3.0,1.35,2.54,6.02,.24,crm,.04);box(0,3.35,1.85,2.42,5.4,1.15,gn,.12);n=10;V=[]
    for i in range(n+1):a=math.pi*i/n;V+=[(1.24*math.cos(a),.55,2.98+.36*math.sin(a)),(1.24*math.cos(a),6,2.98+.36*math.sin(a))]
    mesh(V+[(0,.55,2.98)],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)]+[(2*i,2*i+2,2*n+2) for i in range(n)],gn,True)
    for q in(-1,1):
        box(q*.58,.625,2.05,.88,.05,.70,dk,.05);box(q*.58,.595,2.10,.78,.03,.60,mat('#ffb868','emit',emit=.42+.03*math.sin(a2+q)),.03);a=math.radians(20+14*math.sin(a2));tube([(q*.58,.56,2.66),(q*.58+.5*math.sin(a),.555,2.66-.5*math.cos(a))],.010,dk)
        cyl(q*.88,-.04,.82,.115,.08,ch,rot=(90,0,0),seg=28,bev=.01);cyl(q*.88,-.10,.82,.085,.03,mat('#ff4030','emit',emit=.9),rot=(90,0,0),seg=26);cyl(q*.78,-.32,.40,.17,.34,dk,rot=(90,0,0),seg=28);cyl(q*.78,-.40,.40,.21,.06,ch,rot=(90,0,0),seg=28,bev=.012);tube([(q*1.16,-.05,.55),(q*1.16,-.08,1.7)],.018,ch);[box(q*1.02,-.10,-.12+i*.24,.34,.20,.03,ch,.004) for i in range(3)]
    [box(0,-.03,.90+i*.075,.72,.03,.035,dk,.004) for i in range(5)];box(0,-.06,.28,2.4,.12,.34,mat('#a8302a','gloss',rough=.35,var=.2),.03);[box(-.95+i*.38,-.13,.30,.10,.01,.30,crm,.0,rot=(0,28,0)) for i in range(6)];mesh([(-1.1,-.05,.28),(1.1,-.05,.28),(.55,-.55,-.18),(-.55,-.55,-.18)],[(0,1,2,3)],dk)
    for z_,rd,e in((2.86,.17,2.4),):cyl(0,.50,z_,rd*1.2,.16,ch,rot=(90,0,0),seg=36,bev=.012);cyl(0,.41,z_,rd,.02,mat('#fff2cc','emit',emit=e*(.96+.04*math.sin(a2*3))),rot=(90,0,0),seg=36)
    cyl(0,.0,1.52,.13,.10,ch,rot=(90,0,0),seg=32,bev=.012);cyl(0,-.06,1.52,.10,.02,mat('#fff2cc','emit',emit=2.0),rot=(90,0,0),seg=32);[(cyl(q*.62,.70,.02,.42,.12,dk,rot=(0,90,0),seg=30)) for q in(-1,1)];endgrp(k,(0,3.4,-.30+b),0)
    lamp(0,3.05,1.25,2100,'#ffeec4',.12,'SPOT',look=(-.6,-6,-.6),spot=58);lamp(0,3.2,2.45,1500,'#ffeec4',.14,'SPOT',look=(-.3,-5,-.2),spot=66);lamp(0,6.5,3.6,130,'#ffc888',.4);lamp(0,2.3,.9,40,'#ffe0b0',.5)
    # หมอกไหลออกจากปากอุโมงค์ ลำแสง ฝุ่น
    for i in range(8):t=(ph+i/8)%1;mist_card((-1)**i*.9*t,5.6-8*t,.2+.10*i%.5,2.8+3.6*t,1.1+1.1*t,'#c8d0ec',.13*math.sin(math.pi*t)+.005,.6,seed=i,scale=.42)
    [mist_card(0,2.4-i*1.6,.75-.15*i,2.0+1.0*i,1.5,'#ffeccc',.045,.9,seed=i+11,scale=.5) for i in range(4)]
    for i in range(30):t=(r.random()+ph)%1;y=3.0-8.5*t;ball(r.uniform(-1.4,1.4)*(1+t),y,r.uniform(-.3,2.4)+.15*math.sin(a2+i),.011,mat('#fff4d4','emit',emit=2.4*math.sin(math.pi*t)+.01))
    for i in range(3):t=(ph+i/3)%1;ball(-1.3+i*1.35,4.62,4.3-4.9*t*t,.020,mat('#c8dcf8','emit',emit=1.2),(1,1,1.7))
    for i in range(5):u=a2+i*1.26;bat(2.4*math.cos(u)+(-.6),1.8+1.7*math.sin(u),5.0+.35*math.sin(u*2+i)+.18*i,a2*4+i*2,1.35,math.degrees(u))
    for i in range(12):f=max(0,math.sin(a2+i*2.39));f>.12 and ball(r.choice((-1,1))*r.uniform(2.6,5.2),r.uniform(-2.5,3.6),r.uniform(-.2,1.5),.017,mat('#d8ff7a','emit',emit=5*f))
    stars(60,95,26,70,80,11);lamp(-8,-7,10,1300,'#8a9cf0',4,'AREA',look=(0,5,2.5));lamp(6,-3,8,260,'#7a90e8',3,'AREA',look=(2,5,3))
LAMPS=[('hl',(0,3.8,2.56)),('hl2',(0,3.3,1.22)),('tl',(-.88,3.3,.52)),('tr',(.88,3.3,.52)),('mouth',(0,5,2.2))]
if __name__=='__main__':run2('u_ttun',build,(0,0,640,384),LAMPS,thr=6,feather=4)
