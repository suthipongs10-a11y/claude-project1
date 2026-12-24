# ห้องชุมสายเก่าชั้นใต้ดิน: ตู้รีเลย์เหล็กสูงเท่าประตู ไฟเขียวดวงเล็กกะพริบ แผงขั้วต่อผูกด้ายสี สายพันกันเป็นก้อน สมุดทะเบียน น้ำซึม
from u_s26lib import *
CAM=(-.1,-3.5,1.55);LOOK=(.05,1.2,1.18)
def rack_(x,y,rz,ph,seed):
    k=grp();r=random.Random(seed);a2=math.tau*ph;f=mat('#4a5a58','metal',rough=.5,var=.35);d=mat('#1c2022','metal',rough=.6,var=.2);c=mat('#b8935a','metal',rough=.35,var=.2)
    [box(q*.44,0,0,.06,.42,2.35,f,.006) for q in(-1,1)];box(0,0,2.33,.94,.44,.07,f,.006);box(0,0,0,.94,.44,.12,f,.006);box(0,.18,.1,.86,.03,2.25,d,0)
    for j in range(9):
        z=.20+j*.235;box(0,-.02,z,.84,.34,.015,f,0)
        for i in range(14):
            if i%2:continue
            X=-.355+i*.059;box(X,-.06,z+.018,.098,.12,.105,mat('#2a3032','metal',rough=.55,var=.25),.005);cyl(X-.018,-.125,z+.030,.017,.075,c,seg=14);cyl(X-.018,-.125,z+.105,.021,.008,mat('#d8d4c8','gloss'),seg=14);[tube([(X+.014+t*.010,-.125,z+.028),(X+.014+t*.010,-.140,z+.112)],.0022,mat('#d8c890','metal',rough=.25)) for t in range(3)]
        for i in range(7):
            on=(r.random()<.55);b=max(0,math.sin(a2*(1+i%2)+r.uniform(0,6)));e=(1.2+8*b) if on else 0;ball(-.33+i*.11,-.20,z+.185,.0125,mat('#5affa0' if on else '#24382e','emit' if on else 'gloss',emit=round(e,1)))
    lamp(0,-.35,1.3,3,'#6affb0',.3);return endgrp(k,(x,y,0),rz)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#05080c','#0a1014',.3),exposure=1.6,seed=602);r=random.Random(3)
    wl=mat('#5a6058','concrete',var=.35,scale=2);wd=mat('#6a4a30','wood',rough=.45,var=.3);st=mat('#7a8480','metal',rough=.5,var=.3);dk=mat('#17181c','gloss',rough=.4)
    box(0,-.6,-.06,7,7,.06,mat('#3c403c','concrete',rough=.35,var=.35),0);box(0,2.7,0,7,.1,3,wl,0);[box(q*3.2,-.6,0,.1,7,3,wl,0) for q in(-1,1)];box(0,-.6,2.9,7,7,.08,mat('#444a46','concrete',var=.3),0);pool(.9,-.4,.9,.42,water_mat('#0a1418',.03,.05,2,ph),2,.006);pool(-1.6,-1.1,.5,.25,water_mat('#0a1418',.03,.05,2,ph),5,.006)
    # แถวตู้รีเลย์ซ้าย ท่อเดินสายบนเพดาน
    [rack_(-2.35+i*1.0,2.2,0,ph,10+i) for i in range(3)];rack_(-2.88,.65,62,ph,20)
    [tube([(-3.2,1.5-.16*i,2.72-.04*i),(3.2,1.5-.16*i,2.70-.05*i)],.045,mat(('#6a706a','#8a5a34','#4a5a62')[i],'metal',rough=.5,var=.3)) for i in range(3)];[box(-2.7+i*.9,1.35,2.62,.05,.55,.03,st,0) for i in range(7)]
    # แผงขั้วต่อกับสายผูกด้ายสี ขวา
    k=grp();box(0,0,.45,1.75,.06,1.85,wd,.01)
    for j in range(10):
        box(0,-.05,.58+j*.17,1.6,.05,.055,mat('#d8d0b8','gloss',rough=.5,var=.1),.004)
        for i in range(24):
            x=-.77+i*.067;ball(x,-.082,.61+j*.17,.009,mat('#c8a050','metal',rough=.25));
            if r.random()<.72:c=r.choice(['#8a8478','#2c4a6a','#6a2a24','#a89a70','#3a3a3e','#4a6a4a']);t=r.uniform(.05,.12);tube([(x,-.088,.61+j*.17),(x+r.uniform(-.02,.02),-.12-t*.3,.61+j*.17-t*.5),(x+r.uniform(-.05,.05),-.09,.61+j*.17-t-.02)],.0045,mat(c,'gloss',rough=.5))
            if r.random()<.22:c=r.choice(TH3);[tube([(x-.012,-.098,.592+j*.17-u*.008),(x+.012,-.098,.592+j*.17-u*.008)],.0035,mat(c,'fabric')) for u in range(3)]
    endgrp(k,(1.55,2.60,0),0)
    # ก้อนสายพันกันห้อยจากเพดานลงมาหน้าตู้
    q=random.Random(8)
    for i in range(26):
        cx,cy=.62,1.55;P=[(cx+q.uniform(-.25,.25),cy+q.uniform(-.1,.1),2.75)];a=q.uniform(0,6);R=q.uniform(.12,.34);w=q.uniform(.8,1.6);zc=1.35+q.uniform(-.2,.25)
        P+=[(cx+R*math.cos(a+t*.55*w)+.012*math.sin(a2+i),cy+R*.5*math.sin(a+t*.9*w),zc+R*.9*math.sin(a+t*.55*w+i)) for t in range(18)];e=q.choice([(1.2+q.uniform(-.4,.7),2.5,q.uniform(.7,2.1)),(-.2+q.uniform(-.7,.3),1.95,q.uniform(.5,2)),(cx+q.uniform(-.3,.3),1.4,.03)]);P+=[((P[-1][0]+e[0])/2,(P[-1][1]+e[1])/2,min(P[-1][2],e[2])-q.uniform(.12,.40)),e];S=[]
        for t in range(len(P)-1):
            p0=P[max(0,t-1)];p1=P[t];p2=P[t+1];p3=P[min(len(P)-1,t+2)]
            for u in(0,.25,.5,.75):S.append(tuple(.5*((2*p1[n])+(-p0[n]+p2[n])*u+(2*p0[n]-5*p1[n]+4*p2[n]-p3[n])*u*u+(-p0[n]+3*p1[n]-3*p2[n]+p3[n])*u**3) for n in range(3)))
        tube(S+[P[-1]],q.uniform(.006,.011),mat(q.choice(['#d8d0c0','#2a2c30','#6a2a24','#2c5a8a','#c8a050','#3a6a4a','#8a8478']),'gloss',rough=.45,var=.06))
    # โต๊ะไม้ สมุดทะเบียนเปิด โคมหนีบ คีม ม้วนด้ายสี
    box(1.72,1.10,.72,1.25,.62,.045,wd,.012);[box(1.72+a*.56,1.10+b*.25,0,.06,.06,.72,wd,.006) for a in(-1,1) for b in(-1,1)]
    k=grp();[box(q_*.17,0,0,.33,.46,.035,mat('#e8dcb8','fabric',var=.08),.006,rot=(0,q_*4,0)) for q_ in(-1,1)];[box(q_*.17,.17-.035*i,.040,.26*(.6+.4*((i*7)%5)/5),.005,.001,mat('#2a3a6a','wall',var=0),0) for q_ in(-1,1) for i in range(10)];box(0,0,-.012,.72,.50,.012,mat('#4a2420','fabric'),.006);endgrp(k,(1.58,1.02,.78),8)
    [cyl(2.08+i*.075-.15*(i//3),1.22-.11*(i//3),.765,.028,.07,mat(TH3[i],'fabric',var=.12),seg=18) for i in range(6)];[tube([(2.02+q_*.02,.90,.775),(2.05,.96,.780),(2.08-q_*.03,1.04,.775)],.007,mat('#c8402e' if q_>0 else '#a83424','gloss')) for q_ in(-1,1)]
    tube([(1.18,1.30,.765),(1.18,1.32,1.15),(1.30,1.20,1.30)],.010,st);cyl(1.34,1.15,1.20,.085,.11,mat('#2a6a50','metal',rough=.35),r2=.035,seg=26,rot=(24,14,0));ball(1.36,1.12,1.19,.032,mat('#ffe0a0','emit',emit=26));lamp(1.42,1.02,1.12,22,'#ffdc9a',.08);stool(1.35,.30,'#5a6a72',.46,.16)
    hanging(-.75,.55,2.88,.55,62+3*math.sin(a2*3),'#ffd49a',.05*math.sin(a2),'#4a5a58',.05,24);lamp(-1.2,-2.4,2.2,22,'#6a90c0',1.5,'AREA',look=(0,1.6,1));lamp(2.5,-1.0,2.4,12,'#7ad0b0',.8,'AREA',look=(1,1.8,1))
    [ball(.9+.02*q_,-.4,2.8-2.75*((ph+q_/2)%1),.012,mat('#a8d0e0','emit',emit=1.2),(1,1,1.8)) for q_ in range(2)];motes(ph,30,-2.4,2.2,-.6,1.8,.4,2.5)
LAMPS=[('lamp',(-.75,.55,2.3)),('desk',(1.36,1.1,1.19)),('rackA',(-2.35,2,1.3)),('rackB',(-1.35,2,1.3)),('rackC',(-.35,2,1.3)),('pool',(.9,-.4,0)),('knot',(.62,1.5,1.4))]
if __name__=='__main__':run2('u_wroom',build,(0,0,640,384),LAMPS,thr=6,feather=4)
