# ครัวงานเลี้ยงใต้ผ้าใบ: หม้อแกงใบใหญ่ไอพุ่ง กะละมังหกใบ แก้วรอล้าง เหยือกน้ำแดงติดเบอร์ หลอดไฟแขวน ฝนหยดชายผ้าใบ
from u_s25lib import *
CAM=(.1,-3.9,1.85);LOOK=(0,1.2,.92)
def bigpot(x,y,z,R,h,ph,seed,c='#b45a24',lid=0):
    k=grp();al=mat('#b8bec2','metal',rough=.32,var=.2);cyl(0,0,0,R,h,al,seg=44,bev=.012);ring(0,0,h,R,.014,al,rot=(0,0,0));[tube([(q*R,-.08,h*.72),(q*(R+.07),-.06,h*.74),(q*(R+.07),.06,h*.74),(q*R,.08,h*.72)],.012,al) for q in(-1,1)]
    if lid:cyl(0,0,h,R*1.02,.02,al,seg=44);ball(0,0,h+.02,R*.96,al,(1,1,.16));cyl(0,0,h+.06,.03,.05,mat('#2a2420','gloss'),seg=16)
    else:cyl(0,0,h-.10,R*.97,.03,mat(c,'gloss',rough=.15,var=.35,scale=7),seg=44);r=random.Random(seed);[ball(r.uniform(-.7,.7)*R,r.uniform(-.7,.7)*R,h-.072+.006*math.sin(math.tau*(ph*2+i*.17)),r.uniform(.02,.05),mat(r.choice(['#d88a3a','#5a8a3a','#c83a2a','#e8c88a']),'fabric',var=.2),(1,1,.5)) for i in range(26)];tube([(R*.3,-R*.3,h-.08),(R*.75,-R*.75,h+.24),(R*.9,-R*.9,h+.36)],.013,al)
    endgrp(k,(x,y,z))
def steam(x,y,z,ph,n=4,s=1.0,seed=0):
    for i in range(n):
        q=(ph+i/n)%1;mist_card(x+.12*s*math.sin(math.tau*(q+i*.3)+seed),y,z+q*.75*s,(.26+.5*q)*s,(.36+.34*q)*s,'#e8dcd0',.20*math.sin(math.pi*q),.6,seed=seed+i,scale=1.1)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#0b1230','#3f3a6c',.9),exposure=1.5,seed=513);r=random.Random(3)
    wet(-9,9,-6,12,ph,((-1.3,-1.1,.6,.22),(1.5,-1.0,.6,.22),(.2,-2.2,.7,.25)),seed=3,asp='#504c48',rough=.2);shoprow(8.4,ph,-12,12,12,.35)
    al=mat('#a8b0b4','metal',rough=.35,var=.2);wd=mat('#7a5636','wood',rough=.55,var=.35);st=mat('#8a9298','metal',rough=.4)
    # ผ้าใบคลุมสีฟ้าขาว พองตามลม
    N=12
    for i in range(N):
        x0=-3.3+i*6.6/N;x1=x0+6.6/N;s0,s1=[.05*math.sin(a2+x*1.3) for x in(x0,x1)];rows=[(-1.5,2.62),(.2,2.98),(2.6,2.75)];vs=[(x,y,z+(s if j!=1 else 0)-.10*math.sin((x+3.3)*2.9)**2) for j,(y,z) in enumerate(rows) for x,s in((x0,s0),(x1,s1))];mesh(vs,[(0,1,3,2),(2,3,5,4)],mat('#3a78a8' if i%2 else '#d8dcd8','fabric',var=.18,scale=3))
        mesh([(x0,-1.5,2.62+s0-.10*math.sin((x0+3.3)*2.9)**2),(x1,-1.5,2.62+s1-.10*math.sin((x1+3.3)*2.9)**2),(x1,-1.53,2.44+s1),((x0+x1)/2,-1.53,2.38+s0),(x0,-1.53,2.44+s0)],[(0,1,2,3,4)],mat('#3a78a8' if i%2 else '#d8dcd8','fabric',var=.18,scale=3))
    [tube([(q*3.2,y,0),(q*3.2,y,2.7)],.035,st) for q in(-1,1) for y in(-1.4,2.5)]
    # เตาแก๊สสองหัว หม้อแกง หม้อข้าว
    for i,(x,R,h,c,l) in enumerate(((-2.35,.38,.46,'#b45a24',0),(-1.35,.34,.40,'#6a8a3a',0))):
        [tube([(x+math.cos(q*2.09+.4)*R*.8,1.35+math.sin(q*2.09+.4)*R*.8,0),(x+math.cos(q*2.09+.4)*R*.7,1.35+math.sin(q*2.09+.4)*R*.7,.52)],.02,mat('#2a2c30','metal')) for q in range(3)];ring(x,1.35,.52,R*.8,.02,mat('#2a2c30','metal'),rot=(0,0,0));bigpot(x,1.35,.54,R,h,ph,i+2,c,l);steam(x,1.2,1.05,ph,4,1.0,i*3)
        [ball(x+R*.55*math.cos(q*.52),1.35+R*.55*math.sin(q*.52),.49,.022,mat('#5a9aff','emit',emit=round(7+2*math.sin(a2*2+q),1)),(1,1,1.8)) for q in range(12)];lamp(x,1.05,.40,5+math.sin(a2*2+i),'#6aa0ff',.1)
    # โต๊ะยาว เหยือกน้ำแดงเบอร์หนึ่งถึงหก แก้วเรียงแถว
    box(1.35,1.35,.74,3.0,.75,.04,wd,.01);[box(1.35+a*1.42,1.35+b*.3,0,.06,.06,.74,wd,.006) for a in(-1,1) for b in(-1,1)]
    for i in range(6):jug(.15+i*.46,1.50,.78,str(i+1),(.75,.5,.28,.6,.85,.4)[i],1.05,-6+i*3)
    for i in range(15):
        for j in range(2):glassr(-.02+i*.195,1.20-j*.13,.78,r.choice([0,0,.15,.3,.1]))
    # กะละมังหกใบบนม้านั่งเตี้ย แก้วซ้อน ฟองสบู่ ฟองน้ำ
    box(.1,-.15,.36,3.9,.70,.05,wd,.01);[box(.1+a*1.85,-.15+b*.28,0,.07,.07,.36,wd,.006) for a in(-1,0,1) for b in(-1,1)]
    for i in range(6):
        x=-1.52+i*.65;c=mat(('#c8483a','#3a78a8','#4f9a6a','#e0b040','#8a5a9a','#d87a9a')[i],'gloss',rough=.35,var=.12);cyl(x,-.15,.41,.21,.17,c,r2=.29,seg=36);ring(x,-.15,.58,.29,.012,c,rot=(0,0,0));cyl(x,-.15,.545,.262,.006,mat('#c8dce4','gloss',rough=.06,var=.1),seg=36)
        q=random.Random(i+5)
        [glassr(x+q.uniform(-.17,.17),-.15+q.uniform(-.15,.15),.50+.02*(j%3),0) for j in range(7)] if i<4 else [ball(x+q.uniform(-.2,.2),-.15+q.uniform(-.18,.18),.56+.01*math.sin(a2+j),q.uniform(.02,.05),mat('#f4faff','gloss',rough=.1,var=.03),(1,1,.7)) for j in range(26)]
    box(1.05,-.42,.42,.12,.08,.04,mat('#e8d04a','fabric',var=.3,scale=30),.012);ball(-2.15,-.1,.10,.10,mat('#58a86a','gloss'),(1,.7,1.4))
    # แก้วที่ล้างแล้วคว่ำเรียง ผ้าเช็ดจานตาก
    k=grp();box(0,0,.70,1.1,.55,.03,al,.008);[cyl(a*.5,b*.22,0,.018,.70,al,seg=10) for a in(-1,1) for b in(-1,1)];[(cyl(-.45+i*.10,-.18+j*.12,.73+l*.045,.036,.11,mat('#dfe8ee','glass'),r2=.028,seg=16)) for i in range(10) for j in range(4) for l in range(2 if (i+j)%3 else 1)];endgrp(k,(2.55,.05,0),-22)
    tube(sag((-3.15,.6,2.15),(-3.15,2.4,2.15),.1,10),.006,wd);[cloth(-3.12,.8+i*.45,2.10,.34,.44,mat(('#d8c8a0','#a8c8d0','#d8a8a0')[i],'fabric',var=.15),ph,.03,2,i) for i in range(3)]
    # คนครัว โคมแขวน งานอยู่ข้างหลัง
    person(-.55,2.15,0,185,.94,'#a8403a','#3a3230','#17110f',face=1,arm=1);person(2.9,2.2,0,200,.92,'#5a8a7a','#2a2a34','#b8b4aa',face=1,arm=2);person(-4.4,3.4,0,120,.96,'#3f6a8a','#24282e','#17110f')
    for x,k_ in((-1.8,0),(0,1),(1.8,2)):hanging(x,.35,2.80,.55,46,'#ffd098',.05*math.sin(a2+k_),'#c8c4b8',.05,24)
    bulbs((-6,5.4,3.9),(6,5.4,3.9),15,ph,2,8,s=.6);[rtable(x,5.6,i+31,ph,4) for i,x in enumerate((-3.6,.4,4.2))];stage25(7.2,8.4,ph,-24,.8,.8)
    # ฝนนอกชายคา หยดจากชายผ้าใบ
    wrain(ph,-4,4,-1.75,0,2.5,40,5);bigrain(ph,40,6,3,8,5,8,.25);[ball(-3.2+i*.42,-1.53,2.38-((ph*(1+i%2)+i*.31)%1)*2.35,.006,mat('#d8e8ff','emit',emit=.7),(1,1,2.6)) for i in range(16)]
    lamp(-2,-4.6,3.2,34,'#7a90e0',2,'AREA',look=(0,1,.6))
LAMPS=[('l1',(-1.8,.35,2.2)),('l2',(0,.35,2.2)),('l3',(1.8,.35,2.2)),('pot1',(-2.35,1.35,1.05)),('pot2',(-1.35,1.35,1.0)),('fire',(-2.35,1.0,.45))]
if __name__=='__main__':run2('u_pkitchen',build,(0,0,640,384),LAMPS,thr=6,feather=4)
